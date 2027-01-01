import { useState } from "react";
import { Muted, Problem } from "./components/Small.tsx";
import { getPeople, getRows } from "./lib/api.ts";
import { useLoad } from "./lib/useLoad.ts";
import { Checklist } from "./views/Checklist.tsx";
import { Due } from "./views/Due.tsx";
import { Files } from "./views/Files.tsx";
import { Overview } from "./views/Overview.tsx";
import { People } from "./views/People.tsx";
import { Tracker } from "./views/Tracker.tsx";

const TABS = ["overview", "tracker", "due", "checklist", "people", "files"] as const;
type Tab = (typeof TABS)[number];

export function App() {
  const [tab, setTab] = useState<Tab>("overview");
  const people = useLoad(getPeople);
  const rows = useLoad(getRows);
  const error = people.error ?? rows.error;

  function screen() {
    if (!people.data || !rows.data) return error ? null : <Muted>Loading.</Muted>;
    switch (tab) {
      case "overview":
        return <Overview rows={rows.data} />;
      case "tracker":
        return <Tracker rows={rows.data} onChange={rows.reload} />;
      case "due":
        return <Due rows={rows.data} />;
      case "checklist":
        return <Checklist personIds={people.data.map((p) => p.id)} onSubmitted={rows.reload} />;
      case "people":
        return <People people={people.data} />;
      case "files":
        return <Files />;
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-xl font-semibold">Footprint</h1>
        <nav className="flex flex-wrap gap-1">
          {TABS.map((name) => (
            <button
              key={name}
              type="button"
              aria-current={tab === name ? "page" : undefined}
              onClick={() => setTab(name)}
              className={`rounded px-3 py-1.5 text-sm capitalize ${tab === name ? "bg-zinc-800" : "text-zinc-400 hover:text-zinc-100"}`}
            >
              {name}
            </button>
          ))}
        </nav>
      </header>
      <main className="space-y-4">
        {error && <Problem>Can't load the data: {error}</Problem>}
        {screen()}
      </main>
    </div>
  );
}
