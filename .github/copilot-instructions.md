# AI instructions for Cognis external modules

These instructions define the common standard for external Cognis modules. Retain this common guidance when updating a module and keep domain-specific requirements in the final appendix.

## Session startup

Run `npm install` before exploration or development. Use `rg` rather than recursive `grep` for searches. Read every applicable `AGENTS.md` and `.github/copilot-instructions.md` before editing files.

## Template origin and ownership

Every new external module MUST start from [cognis-module-template](https://github.com/Cognis-Labs-HQ/cognis-module-template), using GitHub's template creation or a fork. Do not invent a parallel skeleton. Replace template identity, namespace, publisher, repository links, artwork and examples before publishing. Generate a new UUID once for the new product; never ship the template UUID or replace an established module UUID. Remove `template: true` from derived products. Record the template revision used in contributor guidance and review later template updates rather than blindly copying product code.

Read [Cognis external-module contracts](https://github.com/Cognis-Labs-HQ/Cognis/blob/HEAD/src/docs/modules/external/TECHNICAL.en.md) and the owning capability documentation. The template supplies the contributor skeleton; the installed host's public contracts determine runtime compatibility.

## External module contract

One repository delivers exactly one module. Keep `manifest.json`, `package.json`, `routes.json`, and `bootstrap.js` at the repository root. Preserve the module UUID permanently; IDs are readable labels, but UUIDs are lifecycle and dependency identities. Use UUIDs in `requires`. Synchronize the versions in the manifest, package, and lockfile for every code, schema, API, or contract change, retain `"type": "module"`, and keep `routes.json` as an array, including when it is empty.

Always set `ui.stringsBaseUrl` in `manifest.json` to the module-owned locale bundle base URL; this is essential so Cognis can resolve localized manifest metadata before the module UI loads. Every entrypoint, asset, screenshot, and `manifest.files` item must be a regular repository-relative file with exact filename casing and must remain inside the checkout. Declare only capabilities and routes that the module actually needs, keep protected access least-privileged, and document why each requirement exists.

After the final file change, run `npm run manifest:hashes`. The digest inventory contains only regular packaged files: exclude `manifest.json` because it cannot hash itself, `docs/changelog/` because changelogs are host-discovered release metadata, the optional root `README.md` compatibility alias because the host resolves localized README files directly, and every symbolic link, directory, socket, or other non-regular filesystem entry. Never replace those exclusions with hashes of symlink targets. Changelog SHA-256 sums must never be added to `manifest.json`. Keep publisher, repository, homepage, support, license, categories, tags, and localized README metadata accurate. Never commit generated secrets, credentials, private repository tokens, or personal data.

## Component isolation, capabilities, and flows

`bootstrap.js` is the sole host integration entrypoint and should contain orchestration rather than business logic. Treat `ctx` as the complete cross-component bus. Obtain behavior through capabilities, contribute public behavior through neutral capabilities and named flow stages, and detect optional components by capability. Use camel case inside each colon-delimited capability or flow-name segment; keep the immutable manifest ID literal as the module-owned prefix, even when it contains hyphens. Keep capability contracts use-case-neutral: callers provide feature-specific labels, icons, and action identifiers.

Never import Cognis internals, sibling components, database drivers, auth implementations, gateways, adapters, or private package implementations. Pass authentication, authorization, persistence, request, logging, and UI behavior into handlers through a `ctx`-derived context. Route handlers validate and orchestrate; the owning capability executes provider-specific work. Browser consumers use gateway-owned UI clients rather than calling another gateway's API endpoints directly.

Create meaningful orchestration as named flows with stable, ordered stage IDs. Extend a flow with removable stages instead of branching on a known component or editing its internals. A module may create a flow only when it owns that operation. Register everything through the scoped context so the host can track it.

Register owned cleanup with `ctx.registerDisposer` when using host registrations that return a disposer, including health checks and keyring-data ownership. Return a disposer from `bootstrapModule` or export `teardownModule(ctx)` for resources scoped registration cannot remove. Export `uninstallModule(ctx, { deleteContent })` when the module persists content outside its checkout; preserve content unless `deleteContent` is true. When persisting account-owned data, contribute cleanup through the host deprovision flow and applicable keyring ownership contract, preserving unrelated shared content. Test install, enable-disable-enable, and uninstall paths. No route, static directory, UI contribution, capability, flow, stage, timer, listener, socket, or runtime script may survive teardown.

## Structure and reuse

Use the following concern paths, creating optional directories only when the module provides that concern:

| Path                                                                              | Ownership                                                                    |
| --------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `bootstrap.js`                                                                    | Sole server integration and lifecycle orchestration                          |
| `api/index.js`                                                                    | API registration and ctx-derived dependency wiring                           |
| `api/routes/<domain>/index.js`                                                    | Thin domain-specific HTTP handlers                                           |
| `api/<feature>/`                                                                  | Feature-owned server implementation                                          |
| `api/reuse/`                                                                      | Server abstractions consumed by multiple features                            |
| `ui/index.js` or `ui/app/<page>/index.js`                                         | Browser mount/unmount entrypoints                                            |
| `ui/<feature>/`                                                                   | Feature-owned browser behavior                                               |
| `ui/styles/`                                                                      | All module CSS; shared primitives in `ui/styles/reuse/`                      |
| `ui/templates/`                                                                   | Reusable HTML/markup templates; `ui/index.html` may be a declared page shell |
| `ui/languages/<locale>/strings.xml`                                               | Module translations                                                          |
| `api/tests/`, `ui/tests/`, `cli/tests/`                                           | Layer-owned public-contract tests                                            |
| `tests/`                                                                          | Cross-layer lifecycle and content-graph tests only                           |
| `cli/index.js`                                                                    | Host operational command registration                                        |
| `docs/README.<locale>.md`, `docs/USAGE.<locale>.md`, `docs/TECHNICAL.<locale>.md` | Integration overview; focused contracts may use descriptive names            |
| `docs/changelog/<branch>.<locale>.md`                                             | Host-discovered release provenance                                           |
| `data/<domain>/`                                                                  | Provider datasets and schemas                                                |
| `assets/`                                                                         | Artwork, SVG icons and screenshots                                           |
| `scripts/`, `tooling/`                                                            | Local validation, generation and build tools                                 |

Keep route URLs stable when moving handler files. Use generic names inside a domain directory; do not retain forwarding-only old-path entrypoints. Do not place CSS beside browser scripts or HTTP handlers in a flat `*-routes.js` API root. Add executable structure checks to reject deviations and test imported entrypoints and stylesheet dependencies after relocation.

Npm scripts are local to the checkout, not installed global commands. Run `npm --prefix <module-checkout> test` or change into that checkout before `npm test`. Expose installed operational commands as `cognisctl modules:<module-id>:<action>`, register them only through `cli/index.js`, and call public API contracts. Do not invoke installed modules' npm scripts from the Cognis root.

Put genuinely reusable layer-local code in `reuse/`; do not create `shared`, `utils`, `helpers`, or `common` directories. Promote a reusable abstraction when adjacent work reveals duplicated, parameterizable behavior, but keep feature-specific code beside its feature. Avoid redundant filenames when the containing directory already supplies the context.

Preserve blank lines between declarations, functions and methods. Do not compress code or raise size guards to hide growth. Keep source files at or below 1000 lines. Prefer cohesive modules, early returns, and descriptive names over dense expressions. Use descriptive bindings and reject opaque shorthand and numbered placeholders using `tooling/reuse/ambiguous-name-words.json`. Conventional developer terms such as `args`, `db`, LDAP `dn`, HTTP `req`/`res`, `env`, `opts` and `params` are accepted as standalone names. Measurement units such as `ms`, `sec`, `px`, `rad` and `deg` remain abbreviated inside composites (`INVITE_EXPIRY_MS`, `widthPx`); never mechanically expand them. The `measurementUnits` glossary map records these exceptions. Composite bindings, constants, owned types and methods must expand other abbreviations, including code inherited from upstream: `db` and `this.db`, but `databaseType`, `DatabaseExecutor`, `createDatabaseExecutor` and `baseDistinguishedName`. Canonical dependency/platform names keep their external contracts. The glossary defines the complete vocabulary and meanings. Other short exceptions are unused, unexported `_`, `id`, and numeric `i`/`j`/`k` counters with matching arithmetic updates. Coordinate and dimension locals use descriptive names. Preserve public payload keys, type identities and established protocol/product names. Rename owned API declarations, exports, imports and callers consistently to one canonical name; naming-only import/export aliases fail validation. Use canonical third-party import names without mechanical expansion aliases. The syntax-tree tests scan the entire checkout, including bootstrap, scripts, tests and fixtures, without baselines or file-specific exceptions; parse failures fail validation. Comments explain non-obvious intent, constraints, or alternate control flow—not syntax or edit history. Do not add compatibility shims for obsolete contracts or tests whose only purpose is asserting that deleted legacy artifacts remain absent.

## Browser providers

A capability or navbar provider exports `mountProvider(scopedUiCtx)`. Importing its script must not start module-owned listeners or publish capabilities. Register browser capabilities, created flows and stage hooks through that scoped context; bind listeners to its `signal` and return cleanup for other resources. Cognis reconciles active provider catalogs, disposes removed providers, and invokes the same cached script's mount again on re-enable. Failure must roll back partial registrations. Obtain navbar links through `ui:navbarLinks`; do not append links to the shell yourself.

Reject single-letter method calls and callable declarations in production code, tests and mocks, including optional calls and statically known bracket keys. Preserve data fields and dynamic lookups. Keep the detector and its fixtures aligned with Cognis. Call `i18n.translate(key)` for all module UI. During the Cognis #676 rollout, normalize the released host resolver only at the module boundary, preserving its locale, receiver and missing-key errors. Test both supported host contracts when changing translation consumers.

## UI and localization

Hardcoded English user-facing strings are forbidden under all circumstances, including fallback text, errors, empty states, accessibility labels, tooltips, toasts, and consent dialogs. Resolve every user-facing string through XML language keys. If the user’s preferred language does not provide a non-empty value, resolve the same key from the English XML resources. If the English key is also absent or empty, fail explicitly with a missing-translation error. Never substitute literal English, display the raw key, return an empty string, or catch and suppress that missing-translation failure to keep rendering. Tests must cover both the preferred-language-to-English fallback and failure when the English fallback key is unavailable.

Build dashboard content with host page-composer and client-side router contracts. The module owns only descendants rendered into the content root passed to `mount()`. Never manipulate or style the dashboard shell, `document.body`, `document.head`, or host-owned classes. End selectors at a module-namespaced class or ID; a host theme selector may appear only as an ancestor. Obtain host reusable modules and common styles through `ui:reuse`, and load third-party runtime scripts through `ui:resourceLoader`; dispose resource handles on unmount instead of appending scripts directly.

Never navigate with `window.location.href`, `window.location.replace`, or `window.location.reload`. Use links for navigation and buttons for actions. Destructive actions use the host's destructive styling; cancellation is not destructive. Use host router, toast, error-popup, decision-popup, timestamp, theme, font, avatar, and focus contracts. Do not use `alert`, `confirm`, or `prompt`, write transient status into arbitrary DOM nodes, depend on browser console output for operational failures, copy host CSS, add CSS comments, or use emoji/platform glyphs where a themeable SVG is appropriate.

Do not install or use Playwright; use existing browser tooling or a standalone Chromium/CDP check without a new browser dependency. Put every user-facing string in the German, English, Indonesian, and Japanese XML locale files with matching keys and genuine translations. Namespace keys to the module and use lowercase period-delimited words (for example `module.example.canvas.label`); do not use underscores or kebab-case between words. Localize manifest metadata, page titles, subtitles, labels, errors, empty states, accessibility text, and CLI-facing output where the host contract supports it.

## Tutorial coverage and maintenance

Every UI-facing component must be covered by a page- or URL-bound tutorial through the host's public `ui:tutorials` contract. Cover the actual pages, controls, menus, dialogs and embedded surfaces users encounter, including administrator-only and optional states. Keep coverage with the owning component and use role restrictions, conditions and dependencies so inaccessible or unavailable stages are excluded from the path and total count.

Write consistent user-first walkthroughs: explain the user's goal, prerequisites, useful actions and expected outcome using the real controls. Prefer meaningful task sequences over a list of labels. Do not expose implementation details or add irrelevant reassurances about permissions or actions the guide does not perform. Use the host's shared presentation, localized copy in all four supported languages, lifecycle cleanup and safe interaction/navigation guards; never make destructive changes merely to demonstrate a feature.

Set each step's `highlightNext` flag deliberately: use `true` when the user must choose Next or Finish to continue an explanation, and `false` for steps completed by an event or wait condition. Review branches, conditional controls, empty states, audience-specific counts, replay, restart, keyboard operation and reduced-motion behavior through the public contracts.

Each stage must focus a distinct rendered control or region and follow visual UI order unless an interaction dependency requires otherwise. Do not target composer layout IDs or hidden switch inputs. Retain one example card across hover/reordering. Bind discovery to the active view, including same-URL sections, and keep supplemental introductions opt-in without redirecting visitors away from their chosen activity. Use conditional, event-gated detail branches with dependency-aware skipping/Back and group-lifetime cleanup. Do not explain Save/Discard or Review Changes without enabling real staged changes. Test repeated SPA mounts, scrolling/reflow, empty data, optional controls, dropdown closure and teardown through public contracts. Use the host's owner-authorized `targetAvailable` condition for optional actions instead of reading shared modal markup. Closing overlays retained for animation are not active detail surfaces. Verify rapid Back, reopen and Restart in both source and production builds.

Floating action menus must use the host’s queued `ui:floatingMenus` contract or queued reuse/composer menu API. Bind queue ownership to the component/page signal, wait for the grant before exposing controls, and release it on teardown. Tutorials retain their priority reservation across steps; page menus must wait until the tutorial yields. Do not create a parallel floating-menu visibility path that bypasses these flows.

Every new feature or UI change warrants a review of existing tutorials in the same change. Add or revise affected steps, targets, conditions, branches, localized text and coverage documentation; remove misleading instructions and verify actual progression rather than relying on selectors or source assertions alone. A UI change is incomplete until its tutorial coverage is reviewed and updated where needed.

## API, persistence, configuration, and security

Validate, bound, sanitize, and normalize at API boundaries. Authenticate and authorize before business logic, use least privilege and secure defaults, and return stable public errors without internal details. Do not impose an arbitrary result limit when the caller did not request one; validate an explicit limit without silently clamping or substituting it.

Keep persistence behind `ctx` capabilities and module-owned stores. Parameterize queries, keep schema/table names module-namespaced, and never bind the module to a concrete database driver. State-changing activity is logged at `info`. Caught failures are logged at `error` with safe structured metadata including component, operation, and relevant non-secret identifiers; uncaught runtime failures are fatal. Do not leave silent catches; log an intentional fallback before continuing.

Use manifest `ui.preferences` and the module-owned `GET`/`PUT /api/v1/modules/<id>/config` contract for administrator configuration rather than building a second settings UI. Persist configuration across disable and restart; clear it only through uninstall semantics. Never return stored passwords. User-specific secrets belong in the host keyring and configuration secrets must use the host's concealed-value contract. Use Web Crypto or Node Crypto—not `Math.random()`—for identifiers, tokens, keys, and generated values.

Declare hard dependencies sparingly and prefer capability requirements or soft dependencies for optional integrations. Disabled modules must not run their normal bootstrap. Use a declared `disabledApi` entrypoint only when configuration must work while disabled, and register only routes explicitly allowed in that state.

Translation namespaces are independent of immutable module IDs: use periods between every word, including tutorial keys, and keep namespace validation strict. Match each XML file’s existing sibling indentation and preserve translation values when formatting. Renaming translation keys must not rename tutorial owners or IDs, module IDs, UUIDs or capabilities.

## Documentation bundles

Declare exactly documentation.readme, documentation.usage and documentation.technical in the manifest, pointing to docs/README.en.md, docs/USAGE.en.md and docs/TECHNICAL.en.md. Supply all three roles in en, de, id and ja with exact uppercase basenames and lowercase locale suffixes and .md extension. Root localized README files describe the marketplace entry; the manifest declares the versioned Docs bundle.

Follow the exact role/language headings in scripts/reuse/documentation/structure.json and the [host documentation standard](https://github.com/Cognis-Labs-HQ/Cognis/blob/HEAD/src/docs/standard/TECHNICAL.en.md). README is non-technical purpose/access/first steps; USAGE contains concrete procedures, prerequisites, outcomes and troubleshooting; TECHNICAL describes current interfaces, configuration, behavior, security and source references. No journal entries, release comparisons, placeholders or duplicated technical paragraphs. Source-file links follow blob/HEAD; changelog commit links retain full immutable targets and short labels. Authoring scaffolds live in .github/documentation/. Their titles identify README, USAGE or TECHNICAL, and role-qualified [[AUTHOR:ROLE:slot]] prompts describe the audience and required section content. Replace every prompt before publishing; authoring markers are rejected in docs/, including inside comments or code fences. Verify settings and command syntax against the real manifest and CLI registrations in every language. Replace stock summaries with component-specific procedures and contracts; structure checks alone do not establish accuracy. Review actual implementation and existing tests before marking documentation ready. Run npm run check:docs and the standalone mutation tests; do not relax the schema to admit drift.

Route runtime diagnostics through the host logging gateway. Never write directly to the browser console or create a diagnostic sink in the module. CLI and build reports use explicit terminal streams. Use stable diagnostic event IDs and safe structured metadata for error and fatal logs. Review every changed error log across server, browser, worker, and CLI code, including aliases, fallback paths, and indirect messages, for hardcoded prose. Keep human-facing explanations in localized resources. Preserve page-composer ownership of viewport fitting, panel surfaces and menus; do not override host shell selectors. Tutorial completion belongs to the host account store, and Settings guides use owner-published targets and branch lifetimes.

## Tests and quality

Tests must run in this standalone repository with local fakes for host capabilities. Test public route, capability, flow, lifecycle, authorization, localization, and manifest contracts rather than Cognis or sibling implementations. Every behavior change requires tests, safe logging, and synchronized documentation. Keep localized documentation variants structurally and semantically synchronized.

Run all of the following before committing:

```sh
npm install
npm run lint
npm run check:docs
npm test
npm run manifest:hashes
npm run check:manifest
git diff --check
```

Use the repository Prettier configuration: four spaces per indentation level (soft tabs), double quotes in JavaScript, and trailing commas in multiline structures. Never use literal tab characters for indentation; avoid trailing whitespace. Markdown and generated lockfiles retain their formatter conventions. Never wrap imports in `try`/`catch`. Do not add AI reasoning, session notes, or process commentary to product-facing files.

## Changelog entries

Store changelog entries in the shared `docs/changelog/` directory; do not create a root `CHANGELOG.md` or component-local changelog directories. Every pull request must add one entry in each supported language (`de`, `en`, `id`, and `ja`) using `<branch-name-without-copilot-prefix>.<lang>.md` filenames.

The `cognis-module-template` repository itself is the sole exception: do not create changelog entries for changes made to the template itself. The requirement above applies to external modules created from this template and must remain in these inherited instructions.

Each localized entry must contain, in this order, a level-one localized title, a localized bold feature-branch label, one or more level-two change headings with explanatory body text, and a localized level-two commit section. Use one change point per level-two heading because Cognis uses those headings as release-popup summaries. Translate the prose and provenance labels rather than copying English into other languages.

Keep commit-list items contiguous without blank lines between links. List implementation provenance as Markdown links whose targets use the module repository's full `/commit/<full-sha>` URL; the visible label may use the seven-character short reference. Before finishing, ensure the commit list records the immediately preceding implementation commit. If this requires a final bookkeeping commit, restrict it to the localized changelog files; because changelogs are excluded from the digest inventory, this bookkeeping step must not modify `manifest.json`. Existing changelog entries are immutable except for factual corrections.

## Review discipline

Treat human and automated review comments as actionable engineering feedback unless they conflict with higher-priority instructions. Complete technically sound review requests and verify observable behavior before marking them addressed. Record deliberately deferred work in root `TODO.md` with a concrete technical reason. Keep changes focused while leaving directly touched areas cleaner than you found them.

## Persistent review preferences

Treat ctx as the backbone of every supported server and browser action. Extend declared flows instead of importing foreign implementations, adding side-channel references or changing core/page-composer classes for convenience. Test component isolation and executable flow participation, not just source text. Optional components may disappear; retain neutral capability contracts and lifecycle-owned cleanup. Keep styles, scripts, templates and tests with their owning module. Reuse parameterizable duplicated behavior at its narrowest owner; avoid forwarding shims and speculative fallback contracts. Keep documentation cohesive, genuinely translated and focused on current supported behavior. Review complete diffs, preserve declaration spacing, and verify versions, dependency ceilings, lockfiles and final hashes.

## Module-specific requirements

Both Study modules keep library manifests, schemas, and content under `data/library/`, starter decks in `data/starter-decks.json`, cross-layer lifecycle/content tests in `tests/`, and API tests in `api/tests/`. Keep request transport in `api/dictionary/request.js`, byte-bounded response decoding in `api/reuse/response.js`, and disabled-safe configuration registration in the manifest-declared `api/routes/config/index.js` entrypoint. Preserve each module’s published flow identifiers rather than forcing them to match.

Template guidance baseline: [492b85b](https://github.com/Cognis-Labs-HQ/cognis-module-template/commit/492b85b4db5fdf4728cc517f665f28675a772110).

### Library relationship authoring

- Composition references must target the closest available structural record. Prefer a complete lexical unit over rebuilding it from individual compound or atomic writing units.
- Use ordered relationships with shared positions when one composition spans multiple target layers. For example, `日本語` links to the word `日本` at position 0 and the Kanji `語` at position 1; `日本` links to `日` and `本`.
- Put Kana readings in `kana-spelling` relationships with `presentationRole: "alternateSpelling"`. Each referenced Kana record must exactly reconstruct the reading in order.
- Set a pronunciation field's `input.linkRelationship` when provider-authored references should supply its deep links. Never rely on label guessing when a direct relationship exists.
- For a Kanji card with multiple pronunciations, make that link relationship target one hidden reading-vocabulary record per complete reading. Each reading record must then reconstruct its pronunciation from atomic Kana through `reading-kana`; ordinary vocabulary records must remain visible.
- Use hidden Kanji-reading Vocabulary only when the source Kanji has multiple pronunciations. A single-pronunciation Kanji links directly to ordered atomic Kana. Each intermediate reading card must link its title back to exactly one source Kanji through `spelling`, derive its pronunciation from ordered atomic Kana, and carry direct definition links so deep-link navigation is self-contained. Reuse the source Kanji definitions when the meanings are identical; use reading-specific definitions when the reading has a narrower meaning. Never create a hidden reading card for a concatenated compound pronunciation such as `せんせい`; compound Vocabulary must compose from the separate authored Kanji-reading segments such as `せん` and `せい`.
- For an opinionated compound-word pronunciation, link the largest authored reading segments through `pronunciation-readings` rather than linking every displayed Kana directly. For example, `日本語` uses hidden `にほん` and `ご` reading records; those records alone resolve onward to atomic Kana.
- Give a vocabulary record its own localized definition whenever its reading or usage has a narrower meaning than the writing unit that references it. Omit that definition only when the meanings are genuinely identical and navigation occurs through a related-entry card that can supply the source definition; title-composition, previous, and next navigation do not carry fallback definitions.
- Use multiple definition references for genuine polysemy of one lexical record. Represent homophones with distinct meanings as separate vocabulary records, each with its own definition set; do not collapse them merely because their Kana labels match.
- Store provider-authored seed Japanese characters, vocabulary, particles, sentences, and localized meanings only in `data/library/content/` JSON files; licensed external reference inventories belong under `data/reference/`. Runtime and bootstrap code must remain language-data agnostic.
- Keep the particle inventory comprehensive rather than pruning currently unused forms. Every packaged particle must be referenced by at least one ordered example sentence so learners can inspect it in context.
- Definition records must describe the meaning of their content. Never use a definition to label a record as an example, exercise, demonstration, placeholder, or other authoring artifact; study entries and their localized definitions must be meaningful on their own.
- Never mass-produce study records by substituting particles or vocabulary into a template. Author and review every sentence for natural Japanese, exact pronunciation, localized meaning, and complete ordered composition before adding it.
- Tag visible lexical items used primarily to structure sentences with `sentence-structure`, and expose them through the sentence constructor's provider-owned tag carousel. Keep particles in the particle layer, and do not use the structure tag to reclassify ordinary verbs, nouns, or inflectional Kana.
- Keep sentence collections lexically and structurally varied. A content expansion must not repeatedly anchor most records on one noun, verb, or sentence frame; tests should enforce diversity for large authored batches.
- Do not promote a Kana-primary core card to Kanji unless the complete Kanji, hidden-reading Vocabulary, and atomic-Kana path is intentionally part of the reviewed pack. Prefer a fully linked Kana card over a Kanji label with an unlinked pronunciation.
- Use the conventional written form intended for study. When a sentence displays Kanji such as `猫` or `犬`, its composition must reference visible Kanji-spelled vocabulary; that vocabulary must reference the Kanji and complete hidden reading vocabulary, and those readings must reconstruct through atomic Kana. Never bypass an available Kanji or vocabulary layer by linking a sentence directly to atomic Kana.
- Treat labels, pronunciations, and relationships as one invariant graph. After changing any displayed form, update and validate every pronunciation segment and deep link end to end; stale readings or links that describe different text are release-blocking defects.
- Treat the NFKC-normalized label, never pronunciation, as a Kanji card's visible identity. Different Kanji may legitimately share readings; lookup and conflict handling must not collapse homophones such as `見` and `犬` merely because both include `けん`.
- Provider-supplied content packs must set `protected: true` in their content manifest so imported records cannot be moved or deleted as user-authored content.
- Follow host-normalized classes for structural roles: definition records use `class: "definition"` and `hidden: true`, ordered sentence records use `class: "composite"`, and particle records use `class: "particle"` with `editable: false`.
- Assign every non-structural provider record a namespaced `class` that describes its semantic role (for example `lexical:noun` or `reading:kanji`); use the host-reserved unnamespaced structural classes above exactly and keep classification distinct from layer placement.
- Sentence pronunciation fields declare `input.linkRelationships` for visible word and particle constituents. Cognis derives their ordered readings from those cards; preserve exact authored pronunciation and complete composition. Do not add duplicate sentence-pronunciation Vocabulary wrappers or make modules perform host composition.
- Avoid duplicate-labeled parents in a reading card's Used By list. When a single-Kanji visible word and its Kanji would both reference the same Kanji-reading record, insert a hidden complete pronunciation record for the visible word; that wrapper composes from the Kanji reading, so the underlying reading is used by differently labeled Kanji and pronunciation records rather than two identical Kanji labels.
- Every authored stroke pattern must declare `columns` equal to its displayed character count and ordered `groups` whose stroke counts exactly cover the pattern. Preserve character boundaries so the Drawing adapter can maintain aspect ratio, spacing, and next-stroke testing guidance.
- Every verb/adverb transform rule must provide a localized `definitionTransform` in all four supported languages. Use optional `matchPrefix`/`matchSuffix` boundaries, ordered `replacements`, and/or a fallback `template`; at least one replacement or template is required. Omit an unused optional boundary instead of supplying empty localized labels, which the host rejects as an invalid transform definition. Templates may compose `{{ definition }}`, `{{ stem }}`, `{{ prefix }}`, and `{{ suffix }}` along the selected path. Use replacements when a later rule must rewrite earlier semantics, and use `{{ definition }}` when it must append context. Keep stored definitions free of transformation placeholders. Never collapse polysemous definitions into one semicolon-delimited string merely to transform it.
- A complete hidden pronunciation must preserve internal deep links: compose Kanji-derived spans from the closest hidden Kanji-reading Vocabulary and link remaining inflectional Kana through ordered `reading-kana`, whose `presentationRole` is `composition`. Reserve `kana-spelling` for complete alternate spellings reconstructed entirely from Kana. For example, `なおす` composes meaningful `なお` from the `直` reading Vocabulary and its single non-lexical `す` suffix directly from atomic Kana.
- Keep authored composition, spelling, pronunciation, reading, word, and particle links acyclic. Kana characters terminate traversal. A Kanji reading may resolve through one hidden reading Vocabulary record to its ordered Kana, but it must never point back to the Kanji or a lexical record that uses that Kanji.
- A Kana form with its own lexical meaning is ordinary visible Vocabulary, not a hidden `reading:kanji` record. For example, the day-counter `か` is `lexical:counter`; hidden Kanji-reading records exist only to express a Kanji pronunciation and must not inherit a narrower lexical meaning.
- Follow the installed Study Library external-package contract. Provider metadata on manifests, schemas, layers, fields, relationships, constructors, and options must be JSON-compatible and must survive round trips. Use only built-in field types unless a custom type declares a supported declarative `validation` rule; use `assetList` and `audioList` for multiple media references. Mark non-badge learner filters with `detail.filterable: true`; badge fields remain filterable by default.
- Every schema field must declare an `input.control`. Select options and field labels must be localized in German, English, Indonesian, and Japanese. Provider-controlled classification fields should be immutable.
- Do not keep a broad `related` edge when a more precise composition, spelling, pronunciation, definition, variant, or child relationship expresses the connection.

Register removable bundled recording retrieval through `study:audio:provider.registerProvider`. Preserve language-specific voice provenance, complete schema-derived variant coverage, and exact constituent PCM reuse in sentence recordings. Resolve optional unbundled speech through ctx; never package provider transport, API credentials or offline generation tools. Cognis owns authorization and playback caching. Missing transformed recordings must never substitute base-form audio.

Reference inventories live under `data/reference/` as deterministic compressed lookup shards, with source counts, checksums and license attribution. Keep imports lazy and preserve missing source readings/meanings as unknown rather than inventing data. Import supported records through the ordinary host graph and ACL validation.

Transformations use mandatory source-card flags and the host resolver exclusively. Ship only base cards; declare irregular forms as rule overrides, never independent records. Preserve packaged audio bindings by base ID and transformation path and derive drawing patterns from generated spelling. Do not introduce legacy aliases, migrations or alternate representations. Test every flagged source and rule for media coverage.

### Study Tutorial Responsibilities

Keep Study overview guides focused on navigation and general features. Language guides must explore real module content through the public study:libraryTutorials contract, replacing the generic guide on the matching enrolled language view. Registration and discovery never navigate; only an explicit launch may enter content. Preserve an active layer, use stable card examples, attach drawing/editor surfaces to branch lifetimes, and test Next-skipping, Back, Restart, enrollment and provider removal without automatically saving cards.

### Additional requirements

Preserve published stage IDs when updating an existing flow; apply the casing convention to new identifiers without adding aliases.

Avoid release version numbers in documentation except changelogs; describe public contracts and link manifests for current metadata.

Validate tutorial targets in populated and empty rendered views; repeated sections need distinct owner-defined semantic markers. Highlight the region described by the step, fit compact action groups to their buttons, and exclude absent optional controls from counts. Gate language-module guides through Study’s public `isEnrolled(language)` contract; navigating to a language does not prove manual enrollment. Begin after enrollment rather than asking already enrolled users to enroll again. Explain useful actions and outcomes rather than internal safeguards. Test click-driven branches whose owners prevent native defaults, as well as Next bypass, Back, Restart and popup teardown.
