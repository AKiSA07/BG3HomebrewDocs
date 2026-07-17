# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Project purpose

Translate the English documentation for a Baldur's Gate 3 homebrew mod collection into Chinese, and
power an agent that answers players' gameplay questions and gives build/strategy advice grounded in
that documentation. Translation must stay consistent with the mod's existing in-game Chinese
localization, so the existing localization is treated as the source of truth for terminology.

## Repository layout

- `doc_en/` — English source documentation to be translated (the deliverable input). Currently empty.
- `translate-reference/` — Reference parallel corpus: the mod's own in-game text in
  `English/` and `Chinese/`, used to extract terminology and to keep translations consistent with
  what players actually see in-game. **Reference only — do not treat as docs to translate.**
- `.workspace/` — Scratch space for scripts, extracted dictionaries, and intermediate products.
  Anything that is not final documentation goes here, not in the repo root.

## translate-reference format (LSLib localization)

Each mod module has a matched pair `English/<Module>.xml` and `Chinese/<Module>.xml` (26 modules,
e.g. `Spells Reworked.xml`, `Classes Reworked (Wizard).xml`, `Wild Magic Reworked.xml`). The `.loca`
files are the compiled binary form (`LOCAD` header) — ignore them; always work from the `.xml`.

XML structure:

```xml
<content contentuid="h9ab25d15g...d7157cfd" version="2">Until no longer enraged, you may cast ...</content>
```

- **`contentuid` is the join key.** The English string and its Chinese translation share the same
  `contentuid` across the two files. To build a parallel EN→CN pair, match on `contentuid`, never on
  position (ordering and blank lines differ between the files).
- Strings contain BG3 inline markup that **must be preserved verbatim** in any translation or
  dictionary extraction:
  - `<LSTag Type="Spell" Tooltip="Target_...">Flamebreak</LSTag>` — only the inner display text is
    translated; `Type`/`Tooltip` attributes are stable IDs and must not change.
  - Markup is XML-escaped in the file (`&lt;LSTag ...&gt;`).
  - Numeric placeholders like `[1]`, `[2]` are runtime substitutions — keep them as-is and in
    meaningful order.

## Terminology dictionary

The intended workflow is to extract a term dictionary from `translate-reference` (EN term → canonical
CN term, with source module/`contentuid`), then query it from TypeScript during translation so doc
translations reuse the exact in-game wording (spell names, class features, status effects, etc.).
The `LSTag` inner texts and `<content>` strings are the primary source of these term pairs.

## Terminology tool (built — `.workspace/`)

The term-dictionary extractor + TypeScript retrieval tool is built and verified (milestone 1).

- Build/run from `.workspace/`: `npm install`, then `npm run extract` (regenerate dictionary),
  `npm run search -- --text <term> [--mode exact|contains] [--type Spell|Status|...] [--json]`,
  `npm run typecheck`.
- Extraction pipeline: `src/parse/{xml,lstag}.ts` → `src/extract/{pair,terms,normalize,aggregate}.ts`.
  Retrieval: `src/search/{dictionary,query}.ts`, public API re-exported from `src/index.ts`
  (`loadDictionary`, `searchTerms`, `lookupExact`, `findByType`, `getPreferredTranslation`).
- Output in `.workspace/data/`: `term-dictionary.json` (~22MB: 4636 entries / 5681 senses /
  5930 variants / 225 conflicts), `extraction-report.json`, `conflicts.json`.
- **Data model is sense-based**: a `TermEntry` (keyed by `normalizedEn`) holds `senses[]`; each
  `TermSense` is keyed by `(normalizedEn, sourceKind, type, tooltip)` and carries its own
  `translations[]` + `preferredCn`. Same English text under different `Type`/`Tooltip` stays a
  separate sense — consumers should read at sense level and honor `flags` (conflict / untranslated /
  placeholderMismatch). Don't collapse senses.
- When translating `doc_en`, look terms up here first and reuse the in-game `preferredCn`.

## Translations (`doc_zh/`) and tooling

- `doc_zh/<name>.zh.md` — Chinese translations of every `doc_en/<name>.en.md` (20 docs). Cross-doc
  links point to local `.zh.md` relative paths (rewritten from the original Google Docs URLs).
- Translation aids in `.workspace/`: `npm run glossary -- --doc <path>` (per-doc EN→CN term table
  injected into translation), `npm run linklocalize -- --file <path> [--in-place]` (rewrites known
  Google Doc/Sheet links to local `.zh.md` via `data/link-map.json`).
- Large table docs (Spells/Equipment) must be translated in row-chunks (single-pass hits output
  limits) — see `.llm-orchestrator/chunk-translate.sh`.

## QA tool — local RAG over `doc_zh` (`.workspace/`, milestone 3)

- `npm run qa -- build-index` builds `data/doc-index.json` (BM25 over heading-split chunks; big
  tables split into per-row-group `chunkKind:'table'`; CJK single+bigram + term-dictionary tokens).
- `npm run qa -- ask "<question>" [--no-llm] [--json] [--doc <substr>] [--top-k N] [--model high|mid|low]`.
  Retrieval expands the query EN↔CN via the term dictionary (English-term questions hit the Chinese
  docs); answers cite sources as `[来源: doc > section]` and stay grounded in retrieved chunks.
- **LLM API config is read from `.llm-orchestrator/config.toml`** (NOT `.workspace/`). `--no-llm`
  works fully offline. Code: `src/qa/*`, CLI `src/qa-cli.ts`.

Orchestration state for this work lives in `.llm-orchestrator/` (plans, per-task reports,
`07-test/milestone-*-verification.md`, `status.json`); its `config.toml` holds the LLM API config
used by the `llm-orchestrator` skill and the QA tool.
