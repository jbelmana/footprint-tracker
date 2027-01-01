import { useState } from "react";
import { Button, Muted, Problem, Title } from "../components/Small.tsx";
import { type ChecklistItem, getChecklist, submitTicked, tick } from "../lib/api.ts";
import { useLoad } from "../lib/useLoad.ts";

/** The steps only a person can do. Ticking a box here edits checklist.md. */
export function Checklist(props: { personIds: string[]; onSubmitted: () => Promise<void> }) {
  const { data: items, error, reload, setData } = useLoad(getChecklist);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string>();
  const [problem, setProblem] = useState<string>();

  async function save(write: () => Promise<void>) {
    setBusy(true);
    setMessage(undefined);
    setProblem(undefined);
    try {
      await write();
    } catch (failure) {
      setProblem((failure as Error).message);
      await reload();
    }
    setBusy(false);
  }

  const submit = (person: string) =>
    save(async () => {
      const { submitted, missing } = await submitTicked(person);
      const done = submitted.length ? `Marked as sent: ${submitted.join(", ")}.` : "Nothing new.";
      setMessage(missing.length ? `${done} Not in the tracker: ${missing.join(", ")}.` : done);
      await props.onSubmitted();
    });

  if (error) return <Problem>{error}</Problem>;
  if (!items) return <Muted>Loading.</Muted>;
  if (items.length === 0) return <Muted>There is no checklist.md in the vault.</Muted>;

  const sections = Map.groupBy(items, (item) => item.section);
  return (
    <div className="space-y-6">
      {problem && <Problem>{problem}</Problem>}
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="grow text-zinc-300">
          {items.filter((item) => item.checked).length} of {items.length} done
        </span>
        {props.personIds.map((person) => (
          <Button key={person} disabled={busy} onClick={() => submit(person)}>
            mark ticked sites as sent for {person}
          </Button>
        ))}
      </div>
      {message && <p className="text-sm text-emerald-300">{message}</p>}
      {[...sections].map(([section, group]) => (
        <section key={section}>
          <Title>{section}</Title>
          {group.map((item) => (
            <Item
              key={item.line}
              item={item}
              disabled={busy}
              onTick={() => save(async () => setData(await tick(item)))}
            />
          ))}
        </section>
      ))}
    </div>
  );
}

function Item(props: { item: ChecklistItem; disabled: boolean; onTick: () => void }) {
  const { text, checked } = props.item;
  return (
    <label className="flex items-start gap-3 py-1.5 text-sm">
      <input
        type="checkbox"
        className="mt-1 accent-emerald-500"
        checked={checked}
        disabled={props.disabled}
        onChange={props.onTick}
      />
      <span className={checked ? "text-zinc-400 line-through" : ""}>{text}</span>
    </label>
  );
}
