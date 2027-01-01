import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const SERVER = "http://127.0.0.1:4317";

// In development the page comes from Vite on 4318 and the data from the Bun server on
// 4317. The server refuses requests from any other origin, so the proxy sends its own.
const proxy = { target: SERVER, changeOrigin: true, headers: { origin: SERVER } };

export default defineConfig({
  root: "src/ui",
  plugins: [react()],
  server: { port: 4318, proxy: { "/api": proxy, "/evidence": proxy } },
  build: { outDir: "../../dist", emptyOutDir: true },
});
