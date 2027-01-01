# Footprint

People-search sites list your home address, your phone number and your relatives for anyone who types in your name. Most of them will take a listing down if you ask. Many put it back a few months later.

Footprint keeps track of that work for you and your family. It knows 39 sites and registries, builds the search links for each person, records what you sent and when, and tells you when to look again. Everything stays in files on your own computer.

![The tracker screen, filled with invented people](docs/tracker.png)

I built it for my own family. This is a cleaned-up version of that private project, with invented people. Built with Claude Code.

## Try it

You need [Bun](https://bun.sh).

```
bun install
bun run demo
```

Then open http://127.0.0.1:4317. The demo uses invented people in a temporary folder and deletes it when you stop it.

## Use it for real

```
git config core.hooksPath hooks
mkdir -p vault/people
cp example/people/person-01.json vault/people/
```

Fill in `vault/people/person-01.json`, then:

```
bun run cli seed person-01     # one row for every known site
bun run cli links person-01    # search and opt-out links to click through
bun run start                  # the same tracker as a page
```

`bun run cli` on its own lists the other commands.

Footprint never opens a site or fills in a form. Many opt-out forms have a captcha or call your phone, and some sites don't allow automated visits. A person does that part.

## How a listing gets to "clear"

```
found → submitted → confirmed → clear
             ↑           ↓
             └─ relisted ┘
```

A removal only counts once you have looked again twice, each time on or after the date it was due, and the listing was still gone. Looking early is saved but doesn't count. If the listing comes back, the count starts again.

These rules are in [lifecycle.ts](src/core/lifecycle.ts). It reads no files and no clock. The page, the server and the command line all import it, so a rule can't be different in one of them.

## Keeping the data private

The `vault` folder holds names, addresses and phone numbers, so most of the care went here.

- **Other websites.** Any site you visit can send requests to `127.0.0.1`. The private version checked only the `Host` header. While preparing this one I sent it a post with another site's `Origin`, and it changed the tracker. [guard.ts](src/server/guard.ts) now checks the host, the origin and the content type, and [server.test.ts](tests/server.test.ts) repeats that attack.
- **Git.** The vault is ignored. A [pre-commit check](scripts/check-personal.ts) also looks for phone numbers, street addresses, personal emails and any detail of the people in your vault. It catches the common shapes and will miss unusual ones.
- **Two writers.** The page and the command line can be open together. Each click on the page sends the status it was showing, and the server refuses if the row has changed since. Two writes in the same few milliseconds could still lose one, because there is no file lock.
- **Damaged files.** Files are written to one side and swapped in. If `tracker.csv` has a row the program can't read, it stops and leaves the file alone.

The files are not encrypted. Anyone who can use your computer account can read them.

## Layout

| Folder | What is in it |
| --- | --- |
| `src/core` | The rules and the files. No web code. |
| `src/server` | The local server. |
| `src/ui` | The page, in React. |
| `src/cli.ts` | The command line. |
| `data/brokers.json` | The sites, with their links. |

To check it: `bun run test` and `bun run typecheck`.

The links in `data/brokers.json` are from June and July 2026. These sites change their pages often, so expect some to be out of date. Three never loaded for me and say so in their notes.

## Licence

MIT
