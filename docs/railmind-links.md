# Links from RailMind Agent OS

RailMind Agent OS (the platform shell) can open one Mutabasir evidence object. This page describes what Mutabasir does with such a link. The decision behind it is in [`contracts/PROPOSAL_RAILMIND_EVIDENCE_LINKS.md`](./contracts/PROPOSAL_RAILMIND_EVIDENCE_LINKS.md) (option B). `EvidenceObject` did not change.

## The link

```
https://<mutabasir host>/evidence/<evidence_id>?rm_entity=<platform id>&rm_ref=<platform ref>&rm_lang=ar
```

| Parameter | Meaning |
|---|---|
| `evidence_id` (path) | The contract id, `ev_<ulid>`. Checked against the contract pattern. |
| `rm_entity` | The platform entity id. Shown to the reader, never used for a lookup. |
| `rm_ref` | The platform reference, when the link carries one. Shown only. |
| `rm_lang` | `ar` or `en`. Sets the interface language and is kept as the reader's choice. |

Ids other than the evidence id are checked against `^[A-Za-z0-9._:-]{1,128}$`. An invalid value is ignored, as if absent.

## What Mutabasir does

1. `/evidence/<id>` requires sign-in, like `/projects` (`src/proxy.ts`). The requested link, query included, survives sign-in.
2. It looks for the evidence in this browser's project pipelines. Evidence lives in browser storage until the pipeline moves to Supabase, so a link opened on another device finds nothing, and the page says so.
3. One match: it replaces itself with `/projects/<project id>?focus=<evidence id>&rm_...`. Back returns to the page before the link.
4. No match, more than one match, or an invalid id: it says which, shows the ids, and offers the project list. With several matches it lists them and does not choose.
5. On the project page, `focus` opens the extraction tab, outlines the fact that carries the evidence, labels it "Linked from RailMind", scrolls to it and gives it keyboard focus. A note above the tabs says the page was opened from RailMind, or that no fact matches.
6. Nothing is written, extracted or approved by a link.

## Back to RailMind

Set `NEXT_PUBLIC_RAILMIND_URL` to the RailMind host. It must be https, or http on localhost, and must not carry credentials; any other value hides the link. Next.js embeds the value at build time, so set it before `next build`.

## Code

- `src/lib/railmind/link.ts`: parsing, project link, return URL check.
- `src/lib/store/pipeline-store.ts`: `findProjectsHoldingEvidence`.
- `src/app/(app)/evidence/[evidence_id]/`: the resolver route.
- `src/app/(app)/projects/[id]/`: focus on the project page.
- `src/components/facts/fact-item.tsx`: the highlight.
- `src/components/railmind/railmind-language.tsx`: `rm_lang`.
- `src/lib/auth/safe-next.ts`: the sign-in return path.
- Tests: `src/lib/railmind/link.test.ts`, `src/lib/auth/safe-next.test.ts`, `src/lib/auth/proxy.test.ts`.

## Limits

- Until evidence is stored in Supabase, a link works only in the browser that holds the evidence.
- A new extraction mints new evidence ids (contract rule 5), so older links then find nothing. This is correct behaviour.
- Mutabasir does not publish events to RailMind. The platform reads evidence through its adapter.
