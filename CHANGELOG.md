# Changelog

All notable changes to sensemaking are documented here.

## [0.28.6] - 2026-12-29

### Fixed

- Importing the ES module build from node -e, node -p or a script piped to Node no longer resolves files and dependencies from the current directory (or crashes); it now behaves as it does from a script file.

## [0.28.5] - 2026-12-28

### Fixed

- With the DuckDB store, a bulk insert that failed on a conflicting row could leave its
  rows buffered and later abort an unrelated transaction on the same connection with
  "Current transaction is aborted". The failed rows are now discarded when the insert fails.

## [0.28.2] - 2026-11-18

### Fixed

- Downloaded embedding model files are checked against the hash and size Hugging Face
  publishes for the pinned revision before they are saved. A mismatch fails with
  `EMBED_MODEL` and that file is not saved. The first download of a model revision makes
  one more request, to Hugging Face's file list for that revision; if it cannot be read,
  the download fails with `EMBED_MODEL` instead of saving unchecked files. Files downloaded
  before this version are not re-checked; delete the model's snapshot folder to download
  and check them again.

## [0.28.1] - 2026-10-12

### Changed

- Agent skills are no longer bundled in the npm package. Install them separately
  from Git with `npx skills add kmalakoff/sensemaking`; the CLI, library and schema
  remain included in npm installs.

## [0.28.0] - 2026-10-11

### Changed

- CLI operational failures now exit with code 4 and usage errors with code 6. Success
  remains 0. Update scripts that previously expected error codes 1 or 2.
- DuckDB and Turso are optional peer dependencies. When a binding is missing, first use
  installs a version in the declared tested range. An installed version outside that range
  is reported rather than rejected solely for its version.
- Indexes record the native engine version that built them. Existing indexes without this
  identity, or built with a different engine version, rebuild on the next build-enabled open.
  No-build access reports `INDEX_NOT_READY` until the index is rebuilt. Source notes and
  configuration are preserved.

### Added

- Fresh index creation checks the native engine's search behavior before building. An
  incompatible engine fails with `STORE_CAPABILITY_MISSING` and an actionable diagnostic.

## [0.27.0] - 2026-10-03

### Added

- `search --explain` and the library's `explain: true` option show each returned note's
  ranking contributions from words, links, and vectors. Ordinary search output is unchanged.
- `peek --section-count-limit` and `--link-count-limit` independently control the number of
  section descriptions and entries in each link group. The library exposes the same controls
  through `PeekOptions.sectionCountLimit` and `linkCountLimit`. Both default to 20; totals
  still describe the full scoped lists.

## [0.26.0] - 2026-10-01

### Added

- The root API now exports `findPath` with `PathOptions` and `relatedNotes` with
  `RelatedOptions` and `RelatedResult`. Path endpoints and the related-note seed resolve across
  the indexed tree; path intermediates and related candidates obey the requested scope. Related
  queries return five results by default, matching the CLI.
- `search`, `open`, and `build` accept an optional `AbortSignal`. Cancellation is cooperative for
  native SQL and CPU work, waits for transaction and cleanup completion, and covers embedding
  requests, response bodies, and retry delays. Caller-aborted watchers skip the final freshness
  pass, while process-signal shutdown still runs it.

### Changed

- **TypeScript signature change:** `search()` returns `Promise<SearchResult[]>` instead of
  `Promise<Row[]>`. `Peek.sections` and `TreeMap.fields`, `hubs`, and `recent` now use their
  exported structured types. Runtime fields are unchanged, but callers that annotated these
  values as `Row[]` must use the new types or inference.
- High-level search, related, path, map, and peek queries now read one committed index generation.
  They reject an incompatible retained handle with `INDEX_NOT_READY` instead of combining rows
  from different generations. Semantic provider work remains outside the read transaction.
- Cache schemas advance from 21 to 22 for SQLite, 5 to 6 for DuckDB, and 9 to 10 for Turso.
  Existing disposable indexes rebuild on the next build-enabled open; `--no-build` and
  `{ build: false }` report that a rebuild is required. Source notes and configuration are unchanged.
- Parser batches balance source bytes across workers, Turso cosine scoring avoids repeated norm
  calculations, and narrow semantic scopes avoid scanning unrelated vectors where the store can
  filter them.

### Fixed

- Builds and watchers reuse embeddings for unchanged chunks after timestamp-only or unrelated
  metadata changes. Changed chunks and embedding configuration changes still invalidate vectors.
- DuckDB avoids rebuilding its full-text index when a reparse changes only timestamps or
  metadata outside the indexed title, summary, and body. Real text changes still refresh the index.
- DuckDB reparses update only changed frontmatter values, avoiding wide writes for timestamp-only
  changes while preserving native value types and feature-owned columns.
- Turso finalizes native prepared statements after each execution, including failed queries and
  interrupted result iteration, while reusable Sense statements continue to work.
  Continuous query loops also allow cleanup to run between executions, avoiding accumulated
  native-result memory.
  Large index builds also avoid oversized native INSERT statements while preserving transaction
  atomicity.
- Index builds publish feature schema, rows, feature identity, and readiness as one generation.
  Failed or competing builds no longer expose partial feature tables, and delayed embedding
  results cannot attach to replaced chunks.
- Changing an embedding service's effective endpoint now invalidates vectors, just like changing
  its provider or model, without storing endpoint credentials in the index identity.
- Scoped peek rejects an explicitly excluded path before basename fallback and filters resolved
  neighbors before applying output limits. Shared link and fused-search ties use bytewise path
  order for stable results.

## [0.25.0] - 2026-09-19

### Added

- `sense build` and library `build(config)` prepare the index explicitly. Their `force`
  option recreates only the configuration's derived index, preserving notes and configuration.
- Config `build: false`, query `--no-build`, and library `open(config, { build: false })`
  support querying an existing index after a manual build or alongside watch. Missing or
  incompatible capabilities produce an actionable error instead of silently rebuilding.

### Changed

- Library `open(config)` now prepares all configured capabilities, including document vectors.
  This can download a model or call an embedding provider during open. CLI queries prepare
  only what their requested operation needs; explicit build and watch prepare everything configured.
- Configurations migrate to version 6 with query-time building enabled by default.
  No-build queries and status inspect older configurations without rewriting them.
- Search snippets and delayed document embedding use stored source text from the indexed
  generation, rather than newer live files. Existing disposable indexes rebuild on the next
  build-enabled open. `sense status` reports readiness without building an index.

### Fixed

- Overlapping high-level queries on one store handle serialize instead of colliding over
  temporary query tables. Raw SQL, explicit transactions and handle closure remain caller-owned.
- Watch subscribes before its initial build and completes a catch-up pass before reporting ready,
  covering edits made during startup. Periodic reconciliation still recovers missed native events.
- Simultaneous configuration migrations use separate staging files and no longer race over
  one temporary filename.
- Reused parser workers honor changed configuration and feature selection, and queued parsing
  waits for earlier work to finish even when a task fails.

## [0.24.7] - 2026-09-17

### Changed

- DuckDB writes embedding batches faster using its native appender, while preserving
  existing vectors, search results, and cache compatibility.

## [0.24.6] - 2026-09-15

### Fixed

- DuckDB accepts and installs the validated `@duckdb/node-api@1.5.5-r.5` binding while
  retaining the deterministic BM25 contract checks.

## [0.24.5] - 2026-09-11

### Fixed

- DuckDB search now keeps lexical ordering stable for equal authored documents by ordering native
  BM25 subscore accumulation. The adapter is validated only for DuckDB v1.5.5's FTS macro shape;
  other native versions fail closed until reviewed.
- External-root configurations keep lock-wait metadata beside their own caches, without
  writing state into the shared Markdown tree.
- Watchers claim ownership atomically per configuration, keep their heartbeat alive during
  long reconciliations, and cannot clear a replacement watcher's claim. Shutdown failures
  now reject cleanly instead of escaping the watcher lifecycle.
- SQLite accepts its documented grouped, caret and NEAR search syntax. Quoted unspaced-script
  searches retain substring matching outside positional expressions; positional expressions
  use the original text's native token positions rather than segmented sidecar positions.
- Programmatic search rejects invalid result and snippet limits consistently before querying.

## [0.24.4] - 2026-09-10

### Fixed

- Turso reconciles changed and deleted notes faster by batching content deletions while
  preserving search results, transaction behavior, and the existing index-rebuild policy.

## [0.24.1] - 2026-09-09

### Added

- **Configurations can live outside the indexed Markdown tree.** Set top-level `root` to the
  tree path (relative to `sense.config.json` or absolute). Globs, stored paths, search hydration,
  and `sense watch` use that root, while `.sense` cache state remains beside the configuration.
  This lets separate consumers keep independent presets, saved queries, and caches for one vault.

## [0.24.0] - 2026-09-06

### Added

- **`has()` and `basename()` now work on `turso`.** Both are rewritten into portable SQL rather than
  registered as engine functions, so a saved query or a `sense sql` call using them runs on all three
  stores. `segment()` still cannot run on `turso` and now fails with a named error telling you to
  rephrase or switch store, instead of whatever the engine happened to say.

### Fixed

- Search spends less time generating snippets for long notes containing many words unrelated to
  the query. Returned passages, line ranges and caller budgets are unchanged.
- **Search results no longer mark fragments inside other words, on any store.** A search for `the`
  marked the `the` inside `them`, `they` and `there`, and those false matches also pulled the shown
  passage to the wrong part of the note. Marking now follows whole words, still matching stemmed
  forms so `running` marks `runs`, and still matching substrings in scripts written without word
  spaces, where that is the documented behaviour.
- **Lexical matching is equivalent across stores for accents, stemming and phrases.** Search folds
  accents and matches common English inflections consistently on `sqlite`, `duckdb` and `turso`.
  Quoted phrases treat punctuation and whitespace as separators, so `customer-facing` and
  `customer facing` have the same semantics.

- **Optional native stores load from both module systems.** DuckDB and Turso can be opened from
  both ESM and CommonJS builds without a module-resolution failure.

- **Search on a `duckdb` tree no longer rebuilds the whole index on every command.** The
  index was rebuilt from scratch on each invocation whether or not anything had changed, because the
  "is it stale" answer lived in memory and every command is a fresh process. It now persists with the
  cache. On a 6,566-note tree `sense search` falls from about 620 ms to 275 ms and `sense words` from
  543 ms to 214 ms; the gap grows with tree size. Existing caches rebuild once on their first search
  after upgrading, then stop.

### Changed

- **`CAPABILITY_NAMES`/`Capability` narrows to `['vectors', 'segment']`.** `'phrases'`, `'lexical'`
  and `'snippets'` are gone: all three stores declared `'phrases'` and `'lexical'`, so neither ever
  gated anything, and the FTS5-syntax divergence they gestured at is already enforced with a named
  error at the query site. `'snippets'` described an sqlite-only output difference nothing branched
  on. `'sql-functions'` is renamed to `'segment'`: `has()`/`basename()` now resolve on every store
  (turso via SQL rewrite), so the only remaining difference is `segment()`, which turso still cannot
  run. A consumer calling `store.capabilities.has('phrases' | 'lexical' | 'snippets')` must delete
  the call; one calling it with `'sql-functions'` must switch to `'segment'`.
- **The `hit` field on a search row is now `snippets`, and it is always a list.** It was one string
  or null; it is now a list of passages, `[]` when a row matched by link or meaning rather than by
  words. The field is a snippet, a short passage cut around your query, and the old name did not say
  so. A consumer reading `row.hit` reads `row.snippets` and takes the first entry.
- **Two flags bound what a search row costs you.** `--snippet-char-limit` caps each passage at 80
  characters by default, counted on what is actually returned including the `«»` marks.
  `--snippet-count-limit` asks for more than one passage per note, defaulting to 1, so a note that
  mentions your term in three places can show all three. Both work on `search` and on saved
  searches. Passages are cut at word boundaries in every language, including those written without
  word spaces.
- **Every store returns the same passages for the same lexical match.** `sqlite` used SQLite's own
  snippet function below 16 KB and the shared one above it; all three now share one implementation,
  so the text you see no longer depends on which store the tree uses.
- **Semantic scores are true cosine similarities.** Zero vectors score `0`; public scores are
  rounded to three decimals for display, while ranking uses the unrounded cosine and exact ties use
  bytewise path order. When chunks tie within a note, the earliest chunk wins.
- **`map` ties are deterministic.** Equal hub ranks and equal recent modification times now break
  by path, so repeated runs return a stable order.
- **Turso caches rebuild once after the lexical schema change.** The Turso cache schema advances
  from version 5 to 8 to store derived search fields. Existing caches re-index on first use after
  upgrading; source notes are unchanged.

## [0.23.1] - 2026-09-06

### Fixed

- **The turso cache no longer grows without bound.** Every rewritten note left space behind in the
  full-text index that nothing reclaimed, so a tree reconciled over and over kept growing: twelve
  passes over 260 notes took a cache from 27 MB to 77 MB, and a long `sense watch` on an actively
  edited tree had no ceiling at all. The cache now compacts itself once it passes 1.5x its compact
  size, so it stays bounded. A cold build never pays for it, and the compaction happens as the store
  closes, not while a command is waiting. sqlite and duckdb were never affected.

### Changed

- **turso indexes and updates faster.** Inserts are now written as one statement per batch instead
  of one per row. On a 6,566-note tree a cold index build falls from 1,412 ms to 1,141 ms, and
  re-indexing after ten edited files from 123 ms to 76 ms; on 26,264 notes, 5,017 ms to 4,254 ms and
  652 ms to 443 ms. sqlite and duckdb are unchanged.
- The store comparison in the README and the `sense-setup` skill no longer says turso's concurrent
  access is something no command uses. turso is still the slowest of the three at building an index,
  which is the part of that guidance that matters when picking a store.

## [0.23.0] - 2026-09-05

### Changed

- **Upgrading rebuilds the index.** Cache schema versions bump on all three stores (sqlite 19 to 20,
  duckdb 3 to 4, turso 4 to 5), so an existing tree re-reads and re-indexes on its first query after
  the upgrade, and a tree with embeddings re-embeds as it does. Nothing is lost and no configuration
  changes. On a few thousand notes that is seconds; on a large tree it is one cold build.
- The markdown parser is now `markdown-it` instead of micromark with mdast, eleven dependencies
  replaced by three. Parsing the 6,566-note hub corpus falls from 4,147 ms to 811 ms, and parsing is
  the largest single cost in a cold build.
- Extracted text is identical on 16,771 of the 16,785 notes across the three benchmark corpora. The
  14 that differ each hold a link whose label is its own address, such as
  `[approvaltests.com](https://approvaltests.com)`, and that label now stays in the index instead of
  being dropped; one of those notes read "in many different languages: . Python" once indexed.
  Search results shift slightly for the notes whose text was restored. Text extracted from a file
  with CRLF line endings normalizes them, which no benchmark corpus exercises.

## [0.22.2] - 2026-09-04

### Changed

- turso cold builds are faster. Bulk writes now reuse one prepared statement per batch instead of
  `db.batch()`, which re-prepared and finalized every statement it was given. On the 6,566-note hub
  corpus turso's bulk-write total fell from 1,666 ms to 783 ms and a cold build from 3,485 ms to
  2,682 ms. sqlite and duckdb are unchanged.
- Cold builds resolve link destinations while storing them, instead of writing every row with a
  NULL `dst` and updating the whole table afterward. On the 6,566-note hub corpus this removes the
  `feature:links:after` stage almost entirely on all three stores.
- The store comparison in the README and the setup skill now says which engine indexes fastest:
  sqlite builds a cold index fastest and turso slowest, and turso's advantages (concurrent writers,
  non-blocking I/O, encryption) are ones a one-shot command does not use.

### Fixed

- turso leaked a prepared statement per bulk write. `db.batch()` finalized the statements it made,
  the code that replaced it did not, and a connection held open across many writes grew by about
  6 KB each. A `sense watch` session was never exposed, since it closes its store every cycle.
- turso left its write-ahead log behind on close, so a tree reconciled over and over grew one
  without bound: 20 rebuild cycles over the 6,566-note hub corpus grew the cache directory from
  27 MB to 36 MB, almost all of it WAL, where sqlite's grew by 1.7 MB and left none. Closing now
  checkpoints it away, which costs 0.1 ms after a cold build and 1.3 ms after five reparse cycles.

## [0.22.1] - 2026-09-04

### Changed

- duckdb cold builds are faster. Every bulk insert now goes through the engine's appender, not
  only the frontmatter rows: link, section and tag tables, preset membership and the text index.
  On the 6,566-note hub corpus a cold build went from 4,051 ms to 2,539 ms, with the link and
  section writes falling from about 650 ms each to about 55. sqlite and turso are unchanged.

## [0.22.0] - 2026-09-04

### Added

- `open()` reports where a cold index build spent its time. The result carries per-stage wall time
  for the work a build does: listing files, parsing them, writing frontmatter, building the text
  index, applying presets, and each feature's own hooks. Stage names describe work rather than the
  code doing it, and the set is a function of config alone, so a cold build and an incremental one
  report the same keys. The span names are diagnostic and are versioned by `STAGES_VERSION`, which
  is `s1`; treat a change in that marker as a change in the vocabulary. A build with no timers
  reports nothing rather than zeros.

### Known limitations

- `sense search` with a boolean `OR` still works only on sqlite. duckdb and turso refuse it, naming
  the gap. This is unchanged in this release and is recorded here because benchmarking found it: a
  query a user would expect to work everywhere works on one store of three.

### Fixed

- `sense watch` runs on duckdb and turso. It used to refuse both, because it held the store open
  for its whole run and those engines give the cache file to one process at a time, so every other
  command on the tree failed while a watcher ran. The watcher now opens, reconciles and closes on
  each change and holds nothing in between, at about 7 ms per change. A command that finds the file
  held waits for as long as that tree's longest recorded rebuild, not a fixed five seconds, and then
  says which process has it.

### Changed

- Commands start faster. Three `Intl.Segmenter` objects were built when their module loaded, one
  for graphemes and two for sentences and words, so every command that reached the chunking code
  paid for all three even when it used none of them. Each is now built on first use and kept.
  Whole-invocation compile time on the built package went from 28.9 ms to 21.5 ms over three
  repeats.

## [0.21.1] - 2026-09-03

### Changed

- Markdown parsing loads its parser on first use rather than when the module loads, so a command
  that never parses a file does not pay for the parser at all.
- Building a duckdb index writes frontmatter rows through the engine's bulk appender instead of
  binding each value as a parameter. Cost had scaled with the number of columns, since every
  parameter was bound individually. Type fidelity is unchanged.

## [0.21.0] - 2026-09-02

### Removed

- `content.tokenize` is gone, and a config that still sets it fails to load with a message naming the removal rather than being migrated silently. It passed a raw SQLite FTS5 tokenizer string straight into the DDL, so it did something on sqlite and nothing at all on duckdb or turso: it never worked as a portable setting. Every outcome it selected is now automatic on all three stores, so removing the `content` block is the whole fix, and doing so rebuilds the index under the current tokenizer.

### Fixed

- Two `sense` commands running at the same moment on one tree could fail. On duckdb and turso, all but one failed at open with the engine's own lock error, warm trees as well as cold, because both hold the cache file for a connection's whole life rather than for a transaction; a command now waits for the holder to finish, up to five seconds, and past that says which store serves concurrent commands instead of repeating the engine's message. On sqlite the failure was cold-build only and had a different cause: two processes each classified the same file as new from a read taken before the write lock, and the second then collided with the first's row. That classification is now rechecked once the lock is held.
- `has()`, `basename()` and `segment()` on a turso tree reported the engine's `no such function`, which reads as a typo in valid sense SQL. They now name the gap and the stores that have it, and for `has()` hand over the equivalent plain SQL, since turso can express it. A function sense never supplies still gets the engine's message.

### Changed

- A config change now invalidates what it affects instead of clearing the whole cache. Editing a preset glob, swapping the embed model, changing `chunkTokens`, or toggling a feature (tags, sections, links, rank) each narrow to the rows they touch, so a preset edit no longer re-embeds a tree that did not change. The rebuild notice names which segment moved.
- Link resolution re-resolves only what a change could have affected, unless the build is cold. The previous rule handed a fifth of the tree changing to the slower whole-table pass, which cost more than the incremental path at every churn level short of a rebuild. Output is unchanged.

## [0.20.0] - 2026-08-30

### Changed

- The exported `Store` shape changes, with no shim: `reconcile()` is no longer on `Store`, which now answers queries only. Bringing the index current is internal to the package, with no public replacement. Reconcile happens in `open()`, so a CLI invocation is always current because each one opens fresh; a library consumer holding a store from `open()` is not, and calls `open(cfg)` again to get a current one. There is no in-place refresh for a store already held. The internal path also got faster for the watcher: `sense watch` reuses one parse worker pool across its whole lifetime instead of creating and destroying a pool on every tick and paying 85-100 ms of pool startup each time.
- A change to the embedding model that only moves its resolved identity no longer clears the duckdb or turso cache and re-embeds every chunk; the new identity is adopted in meta in place. The behaviour was previously sqlite-only.
- When a config change forces a rebuild, all three stores name which config segment moved, instead of reporting a generic rebuild reason.

### Fixed

- Hidden comment text no longer leaks into the index. A `%%...%%` comment split by a blank line, and an inline `<!-- -->` comment opened in one paragraph and closed in a later one, were indexed with their markers while Obsidian hides them. Text extraction now resolves sibling blocks in one pass with code held out of it, so a `%%` inside a fenced block stays literal. Cache schema versions bump on all three stores (sqlite 18 to 19, duckdb 2 to 3, turso 3 to 4), so an existing tree rebuilds on its first query after the upgrade, and an embed tree re-embeds as it does.

## [0.19.2] - 2026-08-30

### Added

- `CAPABILITY_NAMES` joins the exported `Capability` type, so a consumer can enumerate the capabilities a store may declare instead of hard-coding them. It gains a sixth member, `sql-functions`, naming whether an engine can register `has`/`basename`/`segment` as SQL functions at all, which turso's client cannot. The gap itself is unchanged and was already declared in 0.19.0; it is now a named capability rather than a hand-written store list, and no store's behaviour changes.

### Fixed

- `sense map` on a duckdb tree with many frontmatter fields was slow out of proportion to the tree. The field-type scan issued one query carrying a `string_agg(DISTINCT variant_typeof(...))` aggregate per column, and duckdb degrades superlinearly in the number of such aggregates in a single projection rather than in the column count: at 301 columns that query cost 1148 ms, against 10 ms for `COUNT` over the same columns. The scan now runs in chunks of 16 aggregates, taking those 301 columns to 81 ms and the whole command from 1773 ms to 116 ms. A 31-column tree improves too, 17 ms to 11 ms. sqlite and turso were never affected: `GROUP_CONCAT` over 300 columns runs in 7 ms.

## [0.19.1] - 2026-08-30

### Fixed

- A turso tree took 945 seconds to index the 6,566-note benchmark corpus and could not finish a 13k one at all. Turso maintains its full-text index on every inserted row, doing work proportional to what is already indexed, so a cold build was quadratic in note count. A bulk build now writes the rows first and builds the index once afterwards, inside the same transaction: the same corpus indexes in 3.3 seconds and the index on disk drops from 61.5 MB to 27 MB. Incremental edits are unchanged, keeping the index in place below a measured threshold of 250 changed files, above which rebuilding is cheaper than maintaining.
- Two `sense` commands starting at the same moment on a tree with no index yet could fail with `database is locked` or `duplicate column name`. The busy timeout was applied after the WAL conversion it needed to cover, and both schema setup and the frontmatter column discovery read the column list before the write transaction they then altered inside. Commands on an existing index were unaffected.

## [0.19.0] - 2026-08-30

### Added

- `turso` joins `sqlite` and `duckdb` as a `store` option. The first command that opens a turso tree installs `@tursodatabase/database` on its own. Lexical search is Tantivy rather than FTS5, with an ngram-tokenized sidecar index serving Chinese, Japanese, Thai, Khmer, Lao, and Burmese; a quoted hyphenated phrase (`"customer-facing"`) matches the same notes it does on sqlite, where duckdb diverges. Vectors are native `F32_BLOB` columns. Two gaps are declared, not silent: `has`/`basename`/`segment` are not available (the client cannot register SQL functions), and `sense watch` errors at start, as it does on duckdb.

### Changed

- `sense status` reports the embedding model's language fit as one of five states rather than one line: declared in `embed.languages`, declared by the model card, none declared by the card, unresolved because the card could not be read, or absent for a local-path model, which has no card by design. In JSON, `languages` keeps its shape and a `languagesState` field names which of those applies.
- A file that changed is parsed once per index pass rather than twice. Reconcile already parsed it to work out its chunk boundaries, and the embedding step then re-read and re-parsed the same file to recover the chunk text; it now takes that text from reconcile directly. Vectors are byte-identical. The second parse still happens when the two steps run in different commands (`sense map` today, `sense search` tomorrow, or indexing done by a background `sense watch`), and only for the files that actually changed.
- The heading outline for the `sections` table is built from the parse that already ran, instead of walking every line a second time with a separate fence tracker. The table is byte-identical, including for indented fences, where the two fence rules could have disagreed.

### Fixed

- A model card that could not be read failed silently, leaving the language-fit check off with nothing said. It now prints one line naming the consequence and the fix, and still retries on the next run. The check is what makes a default English model safe on a tree in another language, so its failure being quiet was the problem.

## [0.18.4] - 2026-08-30

### Fixed

- Under duckdb, a search combining a bare word with a quoted phrase or an unspaced-script (CJK) run bound its query parameters one position out of step, so `telescope 北京` returned no rows and `apple "fruit salad"` returned notes without "apple". Each half of such a query was already correct on its own.

## [0.18.3] - 2026-08-30

### Changed

- `sense status` prints engine settings as a per-store block rather than a hard-coded sqlite line; in JSON, `busyTimeoutMs` is replaced by an `engine` object keyed by whatever that store reports. On sqlite the same `busy_timeout` value still appears, now as `engine.busy_timeout`.
- `sense.config.json` is written stage-then-swap, so an interrupted `sense init` or config migration leaves the existing file intact instead of truncated.

### Fixed

- `sense map` reported `VARIANT` as the observed type of every frontmatter field under duckdb, since duckdb boxes those columns; it now reports the same `integer`/`real`/`text` vocabulary sqlite does. On both stores a multi-type field's types now print in a stable sorted order.

## [0.18.2] - 2026-08-29

### Changed

- Cold builds parse in parallel on trees of 200 files or more, across a worker pool sized to the machine (capped at 8). On the 6,566-file benchmark corpus a cold crawl goes from 7102 ms to 2504 ms, and the in-process index build from 5985 ms to 2351 ms. Smaller trees are unchanged: below 200 files the serial path still runs, because the pool costs more than it saves there. A bulk sync crosses the same threshold, so re-indexing 500 changed files drops from 1094 ms to 648 ms. Output is unchanged: document order, warnings, frontmatter column order and search ranking are byte-identical to the serial path, and both retrieval-quality corpora score identically on bm25.

### Fixed

- `sense watch` could exit while a reconcile was still running, so the last set of changes went unreported. Shutdown now waits for an in-flight reconcile before closing the store.

## [0.18.1] - 2026-08-29

### Fixed

- `sense watch` on a duckdb tree appeared to work and held the cache file lock against every other command for its lifetime; it now errors at start, naming the fix (`store` to `sqlite`).
- `status` reported the SQLite cache schema version on duckdb trees; it now reports the version the cache was built with.
- The SQL column-quoting hint (punctuated frontmatter keys) now fires on duckdb trees, whose binder error names the fragment differently.

## [0.18.0] - 2026-08-29

### Added

- `store` config key: `sqlite` (default, zero-dependency, Node's built-in SQLite) or `duckdb` (experimental). Each store keeps its own cache file (`.sense/cache.db`, `.sense/cache.duckdb`); switching stores is a rebuild, not a migration.
- DuckDB store: the same commands, tables, and `has`/`basename`/`segment` functions. The first command that opens a duckdb tree installs `@duckdb/node-api` on its own (a one-time native download, ~110 MB). Under duckdb, FTS5 operator forms (`foo*`, `AND`/`OR`/`NOT`, `NEAR`, `^`, `title:foo`) are a named error (STORE_CAPABILITY_MISSING) that says how to rephrase or set `store` to `sqlite`; bare words and quoted phrases work on both.
- DuckDB lexical search: BM25 ranking through the fts extension, with `contains()` substring matching for unspaced scripts.
- DuckDB vector search: native `array_cosine_similarity` over `FLOAT[dims]`.

### Changed

- `status` reports the store, both cache locations, and the derived values that depend on it.
- JSON output is bigint-safe on both stores.

### Fixed

- `map`, `search`, and `path` returned empty under the duckdb store (json_each scope).
- Scores and similarities printed with full float precision under duckdb (REAL is a 4-byte float there; the temp table is now DOUBLE).

## [0.17.1] - 2026-08-28

### Fixed

- Language distribution is lazy-loaded, off every command's module graph.

## [0.17.0] - 2026-08-28

### Added

- mdast-based markdown chunking: bounded paragraph-group chunks with sentence/word CJK splitting; `embed.chunkTokens` lowers the cap for small-context models.
- `benchmark/oracle.mjs`: Obsidian metadataCache parity gate for tags, links, and block extents.
- Benchmark restructure: per-sitting reports with queryable frontmatter, methodology changelog, numbers-of-record table (history recovered to 0.3.0).

### Changed

- The words layer reads from AST extraction; remove-markdown is gone.
- GFM extensions updated, tokenizer usage streamlined, language classification improved.

## [0.16.0] - 2026-08-27

### Added

- Embedding overhaul: `static`/`openai`/`cohere` providers with live-endpoint suites, per-preset weighted `signals`, language-fit errors (EMBED_MODEL_MISMATCH), and the Hugging Face model cache in `~/.sense/models`.
- `Intl.Segmenter` grapheme handling for unspaced scripts.
- Footnote text is indexed.

## [0.15.4] - 2026-08-23

### Changed

- Dependency updates.

## [0.15.3] - 2026-08-23

### Changed

- Unified region masking: HTML blocks swallow links, unclosed comments die at block end, one-line type-1 blocks close.

## [0.15.2] - 2026-08-23

### Changed

- URI schemes are external link destinations; wikilink inner parsing is shared; comment-in-block behavior is pinned.

## [0.15.1] - 2026-08-23

### Changed

- Match Obsidian's link graph: region masking, frontmatter links, markdown linkpath semantics, tiebreaks; parity gate for links.

## [0.15.0] - 2026-08-23

### Changed

- CommonMark fence and HTML-block semantics in tag extraction.
- Obsidian parity gate added to the release process.

## [0.14.0] - 2026-08-23

### Fixed

- Tag false positives from wikilinks and HTML spans.
- Wikilinks parse to the first `]]`.

### Changed

- Punctuated column names get a quoted-form hint on error.

## [0.13.2] - 2026-08-23

### Fixed

- Per-row edge semantics restored in linkEdges.

## [0.13.1] - 2026-08-22

### Fixed

- sense-bases translations: `isEmpty()`'s four empty shapes, `isType` via json_each's `type` column, chained-formula CTE guidance.

## [0.13.0] - 2026-08-22

### Added

- `tags` table, link embed flag, `_ctime` column, `basename()` SQL function, and the sense-bases skill.

## [0.12.2] - 2026-08-22

### Changed

- FTS5 punctuation errors explain the fix.
