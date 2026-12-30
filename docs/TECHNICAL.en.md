# Technical Reference

The Japanese pack contributes language content, dictionary enrichment, writing patterns and recordings through public Study providers.

## Interfaces

`bootstrapModule(ctx)` requires `study:library:provider` with `transformationModel: "generated"`, `ingestContentPack`, `registerLookupProvider` and `deleteContentPack`, plus `study:audio:provider`. It registers content/media lookups, ingests `data/library/` and publishes `study:language:ja`. The language descriptor includes the package and starter decks; Cognis owns navigation, authorization and the learning interface.

Administrator-only `GET`, `PUT` and `DELETE /api/v1/modules/study-language-ja/config` execute the module’s read, save and clear flows. PUT accepts `voiceId` as a string: empty clears the override; nonempty values contain 1–128 letters, digits, underscores or hyphens. The request body is limited to 2048 bytes. The module declares no disabled API entrypoint.

Bootstrap publishes the bundled `study-language-ja:gamePack` object (contract version 1) through `system:contracts` for the optional Games catalog and global search. In `data/games.json`, `source.layer` selects characters or words, `source.starterDeck` follows an existing starter deck, and `source.script: "Han"` selects visible kanji-containing vocabulary. The selectors in `data/library-games.json` also support authored English definitions, sentence readings and exact constituent restoration from ordered word and particle references. Public decks use only bundled content; the word-order sequence mode is reserved for Library practice. Game titles and scope format strings are namespaced keys under `module.study.language.ja.games` in the four module XML resources. The module resolves every title into the existing locale-map payload with mandatory English text, fallback for missing localized text and single-pass entity decoding and interpolation. Games is declared as an optional module dependency. Its absence or disablement does not alter Japanese Study enrollment, Library ingestion, pronunciation, dictionaries, drawing or tutorials. The language module owns the published data providers; Games discovers them when available and owns room controls, tutorials and seat admission.

When the host Library provider exposes `readPracticeContent`, the module also publishes the account-scoped `study-language-ja:gameSource` object (contract version 1). Its asynchronous `read(actor)` calls `readPracticeContent(actor, "japanese-core")` on each request and returns `{ games }`. The host authenticates the actor, authorizes global, personal and readable class records and resolves transformations canonically; the module does not implement access policy or derive conjugations independently. Hidden definition records may supply an authored English gloss through an authorized reference but cannot become prompts. Transformed references must match the exact resolved set and path, and cloze composition must reconstruct the authored sentence. Contradictory prompts, unavailable meanings and unresolved constituents are excluded.

`library-*` decks combine authorized records, prioritizing non-global sources; `library-my-*` restricts prompts to personal and class cards, retaining authorized definition and constituent references. The provider returns only localized deck metadata, permitted modes and all eligible unique prompt/answer pairs, with no source selectors, account IDs, class IDs or locations. Decks with fewer than two pairs are omitted. Repeated answers use one representative in live practice; cloze examples are sampled again per read. Sequence requires 2–24 word-like segments and answers of at most 200 UTF-16 units; character tiles require 2–32 units and at least two graphemes. Games owns solo-only presentation, progress and access at launch; these decks are not public multiplayer or reward sources. Clients without live Library practice retain the bundled catalog. Disabling the module removes both capabilities with its scoped registrations. The provider read runs through the scoped `study-language-ja:readLibraryGames` flow with `readContent` and `buildGames` stages. Captured and in-flight reads reject after module teardown. Eligible private sources are interleaved by location before global content to keep large personal libraries from crowding out class cards.

Use noun and adjective restoration, reading the bracketed word in context, recovering its dictionary form, and reconstructing the written sentence from kana plus its authored English meaning. The exercises refresh from accessible Study cards. A transformed word uses the host-resolved spelling and pronunciation; incomplete or contradictory references are excluded. Advanced verb practice includes polite past, passive, causative, affirmative and negative conditional forms, and recovering a dictionary form from a sampled conjugation.

## Configuration

Optional `voiceId` selects generated speech without changing bundled recording provenance. Configuration uses the module-owned `module_study_language_ja_config` table through `db:executor`, survives disable/restart and is cleared on uninstall. Library schema, content manifest, starter decks and reference inventories are declared under `data/`; deployed availability comes from those inventories, not hardcoded totals in this manual.

## Behavior

### Content and relationships

`data/library/schema.json` declares `characters`, `alt-characters`, `definitions`, `words`, `particles`, `sentences`. Records use stable pack-local IDs and four-language meanings. Ordered references point to real records and preserve composition order. Study owns canonical UUID resolution, schema validation, ACLs, imports, writes and generated interfaces. Language code, immutable module UUID and tutorial completion IDs are not translation keys.

Generated forms require an applicable base-card flag and resolve through the host transformation model. They are views identified by base identity and transformation path, not separately packaged cards. Unknown or inapplicable transformations reject rather than silently selecting a base form.

### Recordings and writing

`data/audio/recordings.json` declares inventory format 2. Purpose indexes in `data/audio/indexes/` reference checksummed shards in `data/audio/inventories/`; the loader verifies digests and counts before exposing audio. `data/audio/unavailable.json` records missing bundled audio. Matching uses the authored reading and transformation path; unavailable transformed audio never substitutes a base-form recording. Sentence composition reuses constituent audio. Optional `elevenlabs-tts:synthesis` is used only when configured; callers retain Study authorization.

Writing patterns preserve stroke order and per-character groups. Bundled media is served through the host’s authorized pack assets. Disabling removes lookup/audio providers and static contributions; bootstrap failure rolls back partial providers. Uninstall retains learning content unless `deleteContent` is true, in which case it calls the Library’s `deleteContentPack` contract.

### Dictionary and reference data

Jisho supplies Japanese word and Kanji enrichment through module-owned request validation. Requests have a 15-second deadline and rejected bodies are cancelled. KANJIDIC2 reference shards preserve EDRDG attribution and licensed readings/meanings. Kana-backed complete readings and ordered lexical composition remain authoritative; absent source values are not invented. Cognis owns query caching and publication.

### Tutorial lifetime

The language guide requires explicit enrollment and registers through `study:libraryTutorials`. The host controls targets and editor lifetimes. Discovery does not navigate; explicit launch may enter language content. Completion is persisted by the host for the account and stable tutorial ID; Back, Restart and provider removal release owned surfaces without submitting cards.

### Reading relationships

Kanji reach atomic Kana through complete reading records, never by direct Kana references. Inverse usage therefore shows the immediate reading before the Kanji, for example `あ` → `あめ` → `雨`. This preserves the reading’s identity and avoids treating every Kanji containing a sound as a direct user of that single Kana.

## Security

Library permissions remain authoritative even when the content pack is privileged. Queries and media must resolve within the declared provider scope. Dictionary attribution and source licenses remain attached to results; incomplete readings or meanings remain unknown rather than invented. Logs contain safe event metadata, never provider credentials, full payloads or private study content.

## Reference

Implementation and data sources below define the supported runtime contract. The host documentation describes shared rendering and persistence boundaries.

- [bootstrap.js](https://github.com/Cognis-Labs-HQ/cognis-module-japanese-learning/blob/HEAD/bootstrap.js)
- [api/routes/config/index.js](https://github.com/Cognis-Labs-HQ/cognis-module-japanese-learning/blob/HEAD/api/routes/config/index.js)
- [api/dictionary/index.js](https://github.com/Cognis-Labs-HQ/cognis-module-japanese-learning/blob/HEAD/api/dictionary/index.js)
- [data/library/schema.json](https://github.com/Cognis-Labs-HQ/cognis-module-japanese-learning/blob/HEAD/data/library/schema.json)
- [data/audio/recordings.json](https://github.com/Cognis-Labs-HQ/cognis-module-japanese-learning/blob/HEAD/data/audio/recordings.json)
- [data/reference/manifest.json](https://github.com/Cognis-Labs-HQ/cognis-module-japanese-learning/blob/HEAD/data/reference/manifest.json)

- [Host module and documentation standards](https://github.com/Cognis-Labs-HQ/Cognis/blob/HEAD/src/docs/standard/TECHNICAL.en.md)
