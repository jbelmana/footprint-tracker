// Calls to the local server. The types come from src/core, so they can't drift from it.
import type { ChecklistItem } from "../../core/checklist.ts";
import type { Evidence } from "../../core/documents.ts";
import type { RecheckResult, Row, Status } from "../../core/lifecycle.ts";
import type { Person } from "../../core/people.ts";

export type { ChecklistItem, Evidence, Person, RecheckResult, Row, Status };

export const getPeople = () => read<Person[]>("/people");
export const getRows = () => read<Row[]>("/tracker");
export const getChecklist = () => read<ChecklistItem[]>("/checklist");
export const getReports = () => read<string[]>("/reports");
export const getEvidence = () => read<Evidence[]>("/evidence");
export const getReport = async (file: string) =>
  (await send(`/reports/${encodeURIComponent(file)}`)).text();

export const evidenceUrl = (file: string) => `/evidence/${encodeURIComponent(file)}`;

/** Each write says what the page last showed. The server refuses if that is out of date. */
export const moveRow = (row: Row, status: Status) =>
  write<Row>(rowPath(row), { status, seen: row.status });
export const recheckRow = (row: Row, result: RecheckResult) =>
  write<Row>(`${rowPath(row)}/recheck`, { result, seen: row.clean_rechecks });
export const tick = (item: ChecklistItem) =>
  write<ChecklistItem[]>(`/checklist/${item.line}`, { text: item.text, checked: !item.checked });
export const submitTicked = (person: string) =>
  write<{ submitted: string[]; missing: string[] }>(`/people/${person}/submit-ticked`, {});

const rowPath = (row: Row) =>
  `/tracker/${encodeURIComponent(row.person_id)}/${encodeURIComponent(row.site)}`;

async function read<T>(path: string): Promise<T> {
  return (await send(path)).json() as Promise<T>;
}

async function write<T>(path: string, body: object): Promise<T> {
  const headers = { "content-type": "application/json" };
  const response = await send(path, { method: "POST", headers, body: JSON.stringify(body) });
  return response.json() as Promise<T>;
}

async function send(path: string, options?: RequestInit): Promise<Response> {
  const response = await fetch(`/api${path}`, options);
  if (response.ok) return response;
  const body = (await response.json().catch(() => ({}))) as { error?: string };
  throw new Error(body.error ?? `the server answered ${response.status}`);
}
