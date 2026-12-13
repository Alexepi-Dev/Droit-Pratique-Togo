import { describe, it, expect, beforeEach, vi } from "vitest";

// On importe le handler Vercel (fonction serverless).
import handler from "../../api/chat";

type MockRes = {
  statusCode: number;
  headers: Record<string, string>;
  body: any;
  status: (code: number) => MockRes;
  setHeader: (name: string, value: string) => MockRes;
  json: (body: any) => void;
  end: (body?: string) => void;
};

function makeRes(): MockRes {
  const res: MockRes = {
    statusCode: 0,
    headers: {},
    body: undefined,
    status(code: number) { res.statusCode = code; return res; },
    setHeader(name: string, value: string) { res.headers[name.toLowerCase()] = value; return res; },
    json(body: any) { res.body = body; },
    end(body?: string) { res.body = body; },
  };
  return res;
}

function makeReq(overrides: any = {}) {
  return {
    method: "POST",
    headers: { origin: "https://principal.example.com", "content-type": "application/json", "x-forwarded-for": "1.2.3.4", ...(overrides.headers || {}) },
    body: overrides.body ?? { messages: [{ role: "user", content: "Bonjour" }] },
    socket: { remoteAddress: "1.2.3.4" },
    ...overrides,
  };
}

describe("proxy /api/chat", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    process.env.ALLOWED_ORIGINS = "https://principal.example.com";
    process.env.LLM_API_KEY = "TEST_SERVER_KEY";
    process.env.LLM_BASE_URL = "https://fake-llm.example/v1";
    process.env.LLM_MODEL = "test-model";
  });

  it("refuse une origine non autorisée (403)", async () => {
    const req = makeReq({ headers: { origin: "https://evil.example.com" } });
    const res = makeRes();
    await handler(req as any, res as any);
    expect(res.statusCode).toBe(403);
  });

  it("répond 503 si la clé serveur est absente", async () => {
    delete process.env.LLM_API_KEY;
    const req = makeReq();
    const res = makeRes();
    await handler(req as any, res as any);
    expect(res.statusCode).toBe(503);
    expect(JSON.stringify(res.body)).not.toContain("TEST_SERVER_KEY");
  });

  it("refuse un rôle de message invalide (400)", async () => {
    const req = makeReq({ body: { messages: [{ role: "developer", content: "x" }] } });
    const res = makeRes();
    await handler(req as any, res as any);
    expect(res.statusCode).toBe(400);
  });

  it("refuse une requête trop volumineuse (413)", async () => {
    const big = "a".repeat(70_000);
    const req = makeReq({ body: { messages: [{ role: "user", content: big }] } });
    const res = makeRes();
    await handler(req as any, res as any);
    expect(res.statusCode).toBe(413);
  });

  it("impose le modèle serveur et ajoute la clé côté serveur uniquement", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ choices: [{ message: { role: "assistant", content: "ok" } }] }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const req = makeReq({ body: { model: "model-du-navigateur", messages: [{ role: "user", content: "Salut" }], temperature: 1, max_tokens: 9999 } });
    const res = makeRes();
    await handler(req as any, res as any);

    expect(res.statusCode).toBe(200);
    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, options] = fetchMock.mock.calls[0] as any;
    expect(url).toBe("https://fake-llm.example/v1/chat/completions");
    expect(options.headers.Authorization).toBe("Bearer TEST_SERVER_KEY");
    const sent = JSON.parse(options.body);
    expect(sent.model).toBe("test-model"); // imposé serveur
    expect(sent.max_tokens).toBeLessThanOrEqual(1024);
    expect(sent.temperature).toBeLessThanOrEqual(0.4);
  });

  it("applique une limite de débit (429)", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ choices: [{ message: { role: "assistant", content: "ok" } }] }),
    });
    vi.stubGlobal("fetch", fetchMock);

    let lastStatus = 200;
    for (let i = 0; i < 25; i++) {
      const req = makeReq({ headers: { origin: "https://principal.example.com", "x-forwarded-for": "9.9.9.9" } });
      const res = makeRes();
      await handler(req as any, res as any);
      lastStatus = res.statusCode;
    }
    expect(lastStatus).toBe(429);
  });
});
