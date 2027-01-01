// The small pieces every screen uses.
import type { ReactNode } from "react";
import type { Row } from "../lib/api.ts";

export const Muted = ({ children }: { children: ReactNode }) => (
  <p className="text-sm text-zinc-400">{children}</p>
);

export const Problem = ({ children }: { children: ReactNode }) => (
  <p role="alert" className="rounded bg-red-500/15 px-3 py-2 text-sm text-red-300">
    {children}
  </p>
);

export const Title = ({ children }: { children: ReactNode }) => (
  <h2 className="mb-2 text-sm font-semibold text-zinc-200">{children}</h2>
);

export function Button(props: {
  onClick: () => void;
  disabled?: boolean;
  label?: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={props.onClick}
      disabled={props.disabled}
      aria-label={props.label}
      className="whitespace-nowrap rounded border border-zinc-700 px-2 py-1 text-xs text-zinc-200 hover:border-zinc-500 hover:bg-zinc-800 disabled:opacity-40"
    >
      {props.children}
    </button>
  );
}

/** The site's name, linked to the listing when we have its address. */
export function Site({ row }: { row: Row }) {
  if (!row.url) return <>{row.site}</>;
  return (
    <a href={row.url} target="_blank" rel="noreferrer" className="text-sky-400 hover:underline">
      {row.site}
    </a>
  );
}
