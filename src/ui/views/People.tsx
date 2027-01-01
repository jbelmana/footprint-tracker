import type { ReactNode } from "react";
import { Muted, Title } from "../components/Small.tsx";
import type { Person } from "../lib/api.ts";

export function People({ people }: { people: Person[] }) {
  if (people.length === 0) {
    return (
      <Muted>
        Nobody to show. Copy example/people/person-01.json into vault/people. If a file is already
        there, the terminal says which one can't be read.
      </Muted>
    );
  }
  return (
    <div className="space-y-8">
      {people.map((person) => (
        <section key={person.id}>
          <Title>
            {Object.values(person.legal_name).join(" ")} ({person.id}, {person.role})
          </Title>
          <dl className="grid grid-cols-[6rem_1fr] gap-y-1 text-sm">
            <Field name="addresses">
              {person.addresses.map((address) => (
                <p key={address.line}>
                  {address.line}, {address.city}, {address.state} {address.zip}{" "}
                  <span className="text-zinc-400">
                    {address.from} to {address.to ?? "now"}
                  </span>
                </p>
              ))}
            </Field>
            <Field name="emails">{person.emails.join(", ")}</Field>
            <Field name="phones">{person.phones.join(", ")}</Field>
            <Field name="usernames">{person.usernames.join(", ")}</Field>
            <Field name="relatives">{person.relatives.join(", ")}</Field>
            <Field name="notes">{person.notes}</Field>
          </dl>
        </section>
      ))}
    </div>
  );
}

const Field = ({ name, children }: { name: string; children: ReactNode }) => (
  <>
    <dt className="text-zinc-400">{name}</dt>
    <dd className="min-w-0 break-words">{children || "–"}</dd>
  </>
);
