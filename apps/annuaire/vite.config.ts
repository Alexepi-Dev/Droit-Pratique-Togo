import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";

export default defineConfig(({ command }) => ({
  base: command === "build" ? process.env.VITE_BASE_PATH || "/" : "/",
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
  server: {
    port: 5174,
    cors: true,
    headers: { "Access-Control-Allow-Origin": "*" }
  },
  preview: {
    port: 4174,
    cors: true,
    headers: { "Access-Control-Allow-Origin": "*" }
  }
}));
