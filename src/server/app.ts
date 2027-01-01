// The HTTP side. It checks the input, calls src/core and turns errors into status codes.
import { type Context, Hono } from "hono";
import { serveStatic } from "hono/bun";
import { secureHeaders } from "hono/secure-headers";
import { listBrokers, searchUrl } from "../core/brokers.ts";
import { listItems, setChecked, tickedSites } from "../core/checklist.ts";
import { listEvidence, listReports, readEvidence, readReport } from "../core/documents.ts";
import { DamagedFile, InvalidChange, NotFound, Stale } from "../core/errors.ts";
import { type RecheckResult, STATUSES, type Status } from "../core/lifecycle.ts";
import { findPerson, listPeople } from "../core/people.ts";
import { listRows, recheckRow, submitFound, updateRow } from "../core/tracker.ts";
import { PAGE_DIR, type Vault } from "../core/vault.ts";
import { onlyThisApp } from "./guard.ts";

export function createApp(vault: Vault, port: number): Hono {
  const app = new Hono();
  app.use(onlyThisApp(port));
  app.use(
    secureHeaders({
      contentSecurityPolicy: {
        defaultSrc: ["'self'"],
        imgSrc: ["'self'", "data:"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        frameAncestors: ["'none'"],
        formAction: ["'none'"],
        baseUri: ["'none'"],
      },
      strictTransportSecurity: false, // this is plain http on purpose
    }),
  );
  app.onError((error, context) => {
    if (error instanceof Stale) return context.json({ error: error.message }, 409);
    if (error instanceof NotFound) return context.json({ error: error.message }, 404);
    if (error instanceof InvalidChange) return context.json({ error: error.message }, 400);
    if (error instanceof DamagedFile) return context.json({ error: error.message }, 500);
    console.error(error);
    return context.json({ error: "something broke, see the terminal" }, 500);
  });

  app.get("/api/people", (context) => context.json(listPeople(vault)));
  app.get("/api/people/:person/links", (context) => {
    const person = findPerson(vault, context.req.param("person"));
    if (!person) throw new NotFound("no such person");
    return context.json(
      listBrokers().map((broker) => ({ ...broker, search_url: searchUrl(broker, person) })),
    );
  });

  app.get("/api/tracker", (context) => context.json(listRows(vault)));
  app.post("/api/tracker/:person/:site", async (context) => {
    const { person, site } = context.req.param();
    const body = await readBody(context);
    const change = {
      status: optional(body, "status", isStatus),
      url: optional(body, "url", isText),
      notes: optional(body, "notes", isText),
    };
    return context.json(updateRow(vault, person, site, change, optional(body, "seen", isStatus)));
  });
  app.post("/api/tracker/:person/:site/recheck", async (context) => {
    const { person, site } = context.req.param();
    const body = await readBody(context);
    const result = required(body, "result", isRecheckResult);
    return context.json(recheckRow(vault, person, site, result, optional(body, "seen", isCount)));
  });

  app.get("/api/checklist", (context) => context.json(listItems(vault)));
  app.post("/api/checklist/:line", async (context) => {
    const body = await readBody(context);
    const line = Number(context.req.param("line"));
    setChecked(vault, line, required(body, "text", isText), required(body, "checked", isFlag));
    return context.json(listItems(vault));
  });
  app.post("/api/people/:person/submit-ticked", (context) =>
    context.json(submitFound(vault, context.req.param("person"), tickedSites(vault))),
  );

  app.get("/api/reports", (context) => context.json(listReports(vault)));
  app.get("/api/reports/:file", (context) => {
    const text = readReport(vault, context.req.param("file"));
    return text === undefined ? context.notFound() : context.text(text);
  });
  app.get("/api/evidence", (context) => context.json(listEvidence(vault)));
  app.get("/evidence/:file", (context) => {
    const path = readEvidence(vault, context.req.param("file"));
    return path ? new Response(Bun.file(path)) : context.notFound();
  });

  app.use("/*", serveStatic({ root: PAGE_DIR }));
  return app;
}

type Body = Record<string, unknown>;

async function readBody(context: Context): Promise<Body> {
  const body: unknown = await context.req.json().catch(() => undefined);
  if (typeof body !== "object" || body === null) throw new InvalidChange("send a JSON object");
  return body as Body;
}

function optional<T>(body: Body, key: string, check: (value: unknown) => value is T) {
  return body[key] === undefined ? undefined : required(body, key, check);
}

function required<T>(body: Body, key: string, check: (value: unknown) => value is T): T {
  const value = body[key];
  if (!check(value)) throw new InvalidChange(`"${key}" is missing or not allowed`);
  return value;
}

const isText = (value: unknown) => typeof value === "string";
const isFlag = (value: unknown) => typeof value === "boolean";
const isCount = (value: unknown): value is number => Number.isInteger(value);
const isStatus = (value: unknown): value is Status => STATUSES.some((status) => status === value);
const isRecheckResult = (value: unknown): value is RecheckResult =>
  value === "clean" || value === "relisted";
