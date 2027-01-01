import { lockVault, openVault } from "../core/vault.ts";
import { createApp } from "./app.ts";

const PORT = 4317;
const vault = openVault();
lockVault(vault);

// 127.0.0.1 and not 0.0.0.0, so nothing else on the network can reach it.
Bun.serve({ hostname: "127.0.0.1", port: PORT, fetch: createApp(vault, PORT).fetch });
console.log(`http://127.0.0.1:${PORT}, reading ${vault.root}`);
