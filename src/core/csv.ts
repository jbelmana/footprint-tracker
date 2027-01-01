// A small CSV reader and writer. Cells with a comma, a quote or a line break are quoted,
// so a note or a link comes back exactly as it was typed. A quote anywhere else is an error,
// because guessing what it meant would change the text.
import { DamagedFile } from "./vault.ts";

const STRAY_QUOTE = "tracker.csv has a quote in the middle of a cell, fix it by hand";

export function formatCsv(rows: readonly (readonly string[])[]): string {
  return rows.map((cells) => cells.map(quote).join(",") + "\n").join("");
}

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let cells: string[] = [];
  let cell = "";
  let quoted = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char !== '"') cell += char;
      else if (text[i + 1] === '"') cell += text[i++];
      else {
        quoted = false;
        if (!/[,\r\n]/.test(text[i + 1] ?? ",")) throw new DamagedFile(STRAY_QUOTE);
      }
    } else if (char === '"') {
      if (cell !== "") throw new DamagedFile(STRAY_QUOTE);
      quoted = true;
    } else if (char === ",") {
      cells.push(cell);
      cell = "";
    } else if (char === "\n" || (char === "\r" && text[i + 1] !== "\n")) {
      rows.push([...cells, cell]);
      cells = [];
      cell = "";
    } else if (char !== "\r") {
      cell += char;
    }
  }
  if (quoted) throw new DamagedFile("tracker.csv ends inside a quoted cell");
  if (cell !== "" || cells.length > 0) rows.push([...cells, cell]);
  return rows.filter((row) => row.length > 1 || row[0] !== "");
}

function quote(cell: string): string {
  return /[",\r\n]/.test(cell) ? `"${cell.replaceAll('"', '""')}"` : cell;
}
