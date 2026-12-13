import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
  server: {
    port: 5173,
    cors: true,
    headers: { "Access-Control-Allow-Origin": "*" }
  },
  preview: {
    port: 4173,
    cors: true,
    headers: { "Access-Control-Allow-Origin": "*" }
  }
});
