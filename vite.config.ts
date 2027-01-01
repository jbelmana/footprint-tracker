import react from "@vitejs/plugin-react";
import { defineConfig, type ProxyOptions } from "vite";

const SERVER = "http://127.0.0.1:4317";

const PAGE = ["http://127.0.0.1:4318", "http://localhost:4318", "http://[::1]:4318"];

// In development the page comes from Vite on 4318 and the data from the Bun server on 4317.
// The server refuses other origins, so the proxy vouches for this page, and only this page.
const proxy: ProxyOptions = {
  target: SERVER,
  changeOrigin: true,
  configure: (server) =>
    server.on("proxyReq", (outgoing, incoming) => {
      if (PAGE.includes(incoming.headers.origin ?? "")) outgoing.setHeader("origin", SERVER);
    }),
};

export default defineConfig({
  root: "src/ui",
  plugins: [react()],
  server: { port: 4318, cors: false, proxy: { "/api": proxy, "/evidence": proxy } },
  build: { outDir: "../../dist", emptyOutDir: true },
});
