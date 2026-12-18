# Proposal: opening Mutabasir evidence from RailMind links

Status: **accepted on 2026-12-18 (option B), implemented.** See [`../railmind-links.md`](../railmind-links.md). The sign-in findings in section 6 are fixed.
Date: 2026-12-18.
Related: RailMind Agent OS ADR-004 Phase D (platform shell) and Platform Contract v0.2, section 8, item 4. VERTEX and ExecFlow already read these links.

## 1. Decision required

How should a RailMind link reach one Mutabasir evidence object?

Recommendation: **option B**, a Mutabasir resolver route `/evidence/[evidence_id]`. It needs no change to `EvidenceObject`.

## 2. Problem

RailMind's decision trace shows the evidence behind a decision. For VERTEX and ExecFlow the "Open in" link reaches the record itself. For Mutabasir it opens `/projects`, the project list, because RailMind does not know which project holds the evidence. The reviewer has to search by hand, which defeats the point of "show me the source".

## 3. Facts (read from source on 2026-12-18)

1. RailMind already holds the `evidence_id` (`ev_<ulid>`) of every Mutabasir record it cites. It is the `entityId` of the `EvidenceRef`.
2. `EvidenceObject` has no project field. The schema sets `"additionalProperties": false` at the root (`docs/contracts/evidence-object.schema.json`).
3. At minting time the project is known: `DbExtractedFact.project_id` (`src/types/database.ts`), used by `mintEvidence` in `src/lib/evidence/evidence.ts`.
4. Documents, facts and evidence live in the browser, in `localStorage` under `mutabasir.pipeline.v1.<project id>` (`src/lib/store/pipeline-store.ts`). Only projects move to Supabase when it is configured (`src/lib/store/projects.ts`). Evidence is therefore readable only in the browser that produced it, until Phase 3 moves the pipeline to Supabase.
5. No code in Mutabasir, VERTEX, ExecFlow or RailMind validates evidence against the JSON Schema today. VERTEX keeps an identical copy of the schema.
6. Workspace routes are protected by an explicit prefix list in `src/proxy.ts` (`/projects`, `/new`, `/settings`). A new route outside that list is not protected.
7. `/projects/[id]` reads no query parameters today. Fact cards already display the `evidence_id` (`src/components/facts/fact-item.tsx`).

## 4. Options

### A. Add an optional `project_id` to `EvidenceObject` (contract v0.2)

RailMind would link to `/projects/<project_id>?focus=<evidence_id>`.

- For: one direct route, no lookup.
- Against:
  1. It changes the shared contract. With `additionalProperties: false`, an object carrying the new field is invalid under v0.1, so every consumer must take v0.2 before Mutabasir emits it.
  2. It sends an internal Mutabasir key to every consumer (VERTEX, ExecFlow, Pitchora, Annual Plan). The contract says consumers keep the `evidence_id` and display fields, not producer internals. The id means nothing outside Mutabasir.
  3. It does not fix the real limit: the evidence is still in one browser's storage (fact 4), so the project page opened elsewhere is empty.
  4. Contract rule 5 makes evidence immutable. A field tying evidence to a workspace layout is harder to change later than a route.

### B. Resolver route `/evidence/[evidence_id]` (recommended)

RailMind links to `/evidence/<evidence_id>?rm_entity=...&rm_ref=...&rm_lang=ar`. Mutabasir finds the project and opens it.

- For:
  1. No contract change. It uses the one id every consumer already holds.
  2. The project id stays inside Mutabasir.
  3. Any consumer can use it, not only RailMind.
  4. When Phase 3 moves evidence to Supabase, only the lookup changes: it then queries under row level security. Links already issued keep working.
- Against:
  1. Until Phase 3 it works only in the browser that holds the evidence, the same limit ExecFlow has today. The page must say so plainly.
  2. One more route to maintain and protect.

### C. Do nothing

The link stays at `/projects`. No cost, and no value for the reviewer.

## 5. Specification of option B

### Route

`/evidence/[evidence_id]`, client page inside the `(app)` group. Query parameters `rm_entity`, `rm_ref` and `rm_lang`, the same as VERTEX and ExecFlow.

### Behaviour

1. Validate `evidence_id` against the contract pattern `^ev_[0-9A-HJKMNP-TV-Za-hjkmnp-tv-z]{26}$`. Validate other ids against `^[A-Za-z0-9._:-]{1,128}$`. An invalid value is ignored, as if absent.
2. Look the id up:
   - before Phase 3: in the pipelines of this browser (`mutabasir.pipeline.v1.*`, one key per project the browser has opened);
   - after Phase 3: in Supabase, under the reader's own access rights.
3. One match: redirect to `/projects/<project id>?focus=<evidence_id>&rm_lang=...` with `replace`, so Back does not loop.
4. No match: stay on the page and say so, in Arabic and English, with the likely reasons: the evidence is in another browser, the document was extracted again (new evidence ids, per contract rule 5), or the reader has no access. Show the evidence id and a link to `/projects`.
5. More than one match should not happen. If it does, list the projects and do not choose for the reader.
6. The route reads only. It never writes, never runs extraction, and never trusts `rm_entity` or `rm_ref` for a lookup; they are shown, nothing more.

### Project page

`/projects/[id]` reads `focus`. If a fact on the page carries that `evidence_id`, its card is outlined, labelled "Linked from RailMind" / "مرتبطة من RailMind", scrolled into view and focused. A note above the facts gives the platform id, or says that no fact matches.

### Language and return link

- `rm_lang` (`ar` or `en`) sets the interface language before the first render, so text and page direction agree. VERTEX showed that a change made from an effect on first load leaves `<html dir>` behind.
- `NEXT_PUBLIC_RAILMIND_URL`: when it is https (or http on localhost) and carries no credentials, the shell shows "Back to RailMind" / "رجوع إلى RailMind". Otherwise there is no link.

### Protection

Add `/evidence` to `PROTECTED_PREFIXES` in `src/proxy.ts`. Without it the route would be open.

### RailMind side

`deepLinkFor` sends a Mutabasir `evidence_object` to `/evidence/<evidence_id>` with precision `entity`. The note says the record opens only in the browser that holds it until Mutabasir stores evidence in Supabase.

### Tests

1. Unit: id validation, lookup with zero, one and two matches, ignored invalid parameters, `rm_lang` handling, return URL check.
2. Component: the focused fact card and the two notes.
3. Proxy: `/evidence/...` redirects to sign-in when signed out.
4. Browser check in Arabic and English, desktop and mobile.

## 6. Separate finding: sign-in redirect (needs a decision too)

Found while reading `src/proxy.ts` and `src/app/(auth)/actions.ts` for this proposal. **Read from code, not tested in a browser.**

1. **Open redirect after sign-in.** `signInAction` redirects to `next` when it starts with `/`. A value such as `//attacker.example` passes that check, and browsers read it as an external address. A crafted sign-in link could send a user who has just signed in to a site of the attacker's choosing. Fix: accept `next` only when it starts with a single `/` followed by a character other than `/` or `\`, and fall back to `/projects` otherwise. Add a test for `//host`, `/\host` and `https://host`.
2. **Query lost at sign-in.** `proxy.ts` stores only the path in `next`, so `?focus=...&rm_lang=...` is dropped. VERTEX had the same defect and it is fixed there. Fix: store path and query in `next`, then apply the same check as in item 1.

Item 1 is a security fix and stands on its own; it should not wait for the RailMind work.

## 7. Risks

1. **Expectation.** Before Phase 3, a link opened on another machine finds nothing. The no-match note must say this clearly, or people will read it as missing evidence.
2. **Re-extraction.** New extraction mints new evidence ids; old links then find nothing. This follows contract rule 5 and is correct, but the note must explain it.
3. **Scope creep.** The route must stay a lookup and redirect. Any wish to show evidence content on it belongs in the project page.

## 8. Next steps after approval

1. Fix the open redirect and the lost query (section 6), with tests.
2. Build the route, the project page focus and the return link (section 5), with tests and a browser check.
3. Update RailMind's shell to link Mutabasir evidence to `/evidence/<id>`, and record the change in RailMind's Phase D note.
