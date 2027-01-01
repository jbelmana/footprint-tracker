import { beforeEach, describe, expect, test } from "bun:test";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { addRow, listRows } from "../src/core/tracker.ts";
import type { Vault } from "../src/core/vault.ts";
import { createApp } from "../src/server/app.ts";
import { emptyVault, savePerson } from "./helpers.ts";

const HOST = "127.0.0.1:4317";
const ROW = "/api/tracker/person-01/spokeo";
let vault: Vault;

beforeEach(() => {
  vault = emptyVault();
  savePerson(vault);
  addRow(vault, "person-01", "spokeo", "people-search");
});

const get = (path: string, host = HOST) =>
  createApp(vault, 4317).request(path, { headers: { host } });

const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
  createApp(vault, 4317).request(path, {
    method: "POST",
    headers: { host: HOST, "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });

describe("keeping other websites out", () => {
  const change = { status: "submitted" };

  test("a form post from another site is refused", async () => {
    const plain = { origin: "https://evil.example", "content-type": "text/plain" };
    expect((await post(ROW, change, plain)).status).toBe(403);
    expect((await post(ROW, change, { origin: "https://evil.example" })).status).toBe(403);
    expect((await post(ROW, change, { origin: "null" })).status).toBe(403);
    expect(listRows(vault)[0]?.status).toBe("found");
  });

  test("a post that isn't JSON is refused even with no origin", async () => {
    expect((await post(ROW, change, { "content-type": "text/plain" })).status).toBe(415);
  });

  test("another site's domain pointed at this machine is refused", async () => {
    expect((await get("/api/people", "evil.example:4317")).status).toBe(403);
  });

  test("the app's own page gets through, and can't be put in a frame", async () => {
    const answer = await post(ROW, change, { origin: `http://${HOST}` });
    expect(answer.status).toBe(200);
    expect(answer.headers.get("content-security-policy")).toContain("frame-ancestors 'none'");
  });
});

describe("answers to bad requests", () => {
  test("each kind of problem has its own status code", async () => {
    expect((await post(ROW, { status: "confirmed" })).status).toBe(400);
    expect((await post(ROW, { status: "gone" })).status).toBe(400);
    expect((await post(ROW, { notes: 5 })).status).toBe(400);
    expect((await post(ROW, null)).status).toBe(400);
    expect((await post("/api/tracker/person-01/nowhere", {})).status).toBe(404);
    expect((await post(ROW, { status: "submitted", seen: "clear" })).status).toBe(409);
  });
});

test("only reports and named screenshots can be read", async () => {
  writeFileSync(join(vault.reports, "june.md"), "# June");
  writeFileSync(join(vault.evidence, "2026-05-01-spokeo.png"), "image");
  writeFileSync(join(vault.evidence, "private.png"), "image");

  expect(await (await get("/api/reports/june.md")).text()).toBe("# June");
  expect((await get("/evidence/2026-05-01-spokeo.png")).status).toBe(200);
  for (const path of [
    "/evidence/private.png",
    "/evidence/..%2Fpeople%2Fperson-01.json",
    "/api/reports/..%2Fpeople%2Fperson-01.json",
  ]) {
    expect((await get(path)).status).toBe(404);
  }
});

test("search links carry the person's details, encoded", async () => {
  const links = (await (await get("/api/people/person-01/links")).json()) as {
    id: string;
    search_url: string;
  }[];
  const link = links.find(({ id }) => id === "truepeoplesearch");
  expect(link?.search_url).toContain("name=Ana%20Mar%C3%ADa%20O'Example&citystatezip=St.%20Paul");
});
