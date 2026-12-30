import assert from "node:assert/strict";
import test from "node:test";
import { buildLibraryGames } from "../games/library.js";
import { registerLibraryGameSource } from "../games/source.js";
import { withConfiguration } from "./configuration-context.js";
import { readGamePack } from "../games/index.js";
import starterDecks from "../../data/starter-decks.json" with { type: "json" };

function entry(id, layer, label, scope, extra = {}) {
    return {
        id,
        layer,
        label,
        scope,
        scopeId: scope + "-source-private-id",
        schemaId: "japanese-core",
        ...extra,
    };
}

function definition(id, meaning, scope = "global") {
    return entry(id, "definitions", meaning, scope, {
        class: "definition",
        hidden: true,
        fields: { translations: { en: meaning } },
    });
}

function word(id, label, pronunciation, definitionId, scope, classification) {
    return entry(id, "words", label, scope, {
        class: classification,
        fields: { pronunciation: [pronunciation] },
        references: [{ relation: "definitions", entryId: definitionId }],
    });
}

function sentence(id, label, pronunciation, references, definitionId, scope) {
    return entry(id, "sentences", label, scope, {
        class: "composite",
        fields: { pronunciation: [pronunciation] },
        references: [
            ...references.map(([entryId, relation], position) => ({
                entryId,
                position,
                relation,
            })),
            { entryId: definitionId, relation: "definitions" },
        ],
    });
}

function form(state, value, path = [state]) {
    return { setId: "irregular-suru", path, state, value };
}

function fixture() {
    const global = [
        definition("global-dictionary", "library"),
        definition("global-lesson", "lesson"),
        entry("particle-de", "particles", "で", "global"),
        entry("particle-wo", "particles", "を", "global"),
        word(
            "library",
            "図書館",
            "としょかん",
            "global-dictionary",
            "global",
            "lexical:noun",
        ),
        word(
            "lesson",
            "授業",
            "じゅぎょう",
            "global-lesson",
            "global",
            "lexical:noun",
        ),
    ];
    const personal = [
        definition("user-definition", "review", "user"),
        definition(
            "user-sentence-definition",
            "I review at the library.",
            "user",
        ),
        word(
            "personal-verb",
            "復習する",
            "ふくしゅうする",
            "user-definition",
            "user",
            "lexical:verb",
        ),
        sentence(
            "personal-sentence",
            "図書館で復習する",
            "としょかんでふくしゅうする",
            [
                ["library", "words"],
                ["particle-de", "particles"],
                ["personal-verb", "words"],
            ],
            "user-sentence-definition",
            "user",
        ),
    ];
    const classroom = [
        definition("class-definition", "prepare for a lesson", "class"),
        definition(
            "class-sentence-definition",
            "I prepare for the lesson.",
            "class",
        ),
        word(
            "class-verb",
            "予習する",
            "よしゅうする",
            "class-definition",
            "class",
            "lexical:verb",
        ),
        sentence(
            "class-sentence",
            "授業を予習する",
            "じゅぎょうをよしゅうする",
            [
                ["lesson", "words"],
                ["particle-wo", "particles"],
                ["class-verb", "words"],
            ],
            "class-sentence-definition",
            "class",
        ),
    ];
    return { global, personal, classroom };
}

function gameMap(content) {
    return new Map(
        buildLibraryGames(content).games.map((game) => [game.id, game]),
    );
}

test("account and class entries receive dedicated learning decks using authorized global references", () => {
    const { global, personal, classroom } = fixture();
    const games = gameMap({
        entries: [...global, ...personal, ...classroom],
        transformations: {
            "personal-verb": [
                form("te-form", "復習して"),
                form("polite-negative", "復習しません", [
                    "polite",
                    "polite-negative",
                ]),
            ],
            "class-verb": [
                form("te-form", "予習して"),
                form("polite-negative", "予習しません", [
                    "polite",
                    "polite-negative",
                ]),
            ],
        },
    });
    assert.deepEqual(games.get("library-my-vocabulary-meaning").pairs, [
        ["復習する", "review"],
        ["予習する", "prepare for a lesson"],
    ]);
    assert.deepEqual(games.get("library-my-verb-te-form").pairs, [
        ["復習する", "復習して"],
        ["予習する", "予習して"],
    ]);
    assert.deepEqual(games.get("library-my-verb-polite-negative").pairs, [
        ["復習する", "復習しません"],
        ["予習する", "予習しません"],
    ]);
    assert.ok(
        !games.has("library-my-verb-past"),
        "Do not invent unavailable forms",
    );
    assert.deepEqual(
        new Set(
            games
                .get("library-my-particle-restoration")
                .pairs.map(JSON.stringify),
        ),
        new Set([
            JSON.stringify([
                "図書館【　】復習する — I review at the library.",
                "で",
            ]),
            JSON.stringify([
                "授業【　】予習する — I prepare for the lesson.",
                "を",
            ]),
        ]),
    );
    assert.deepEqual(games.get("library-my-sentence-order").modes, [
        "sequence",
        "choice",
    ]);
    assert.deepEqual(games.get("library-my-sentence-order").pairs, [
        ["I review at the library.", "図書館で復習する"],
        ["I prepare for the lesson.", "授業を予習する"],
    ]);
    assert.deepEqual(games.get("library-my-sentence-readings").pairs, [
        ["図書館で復習する", "としょかんでふくしゅうする"],
        ["授業を予習する", "じゅぎょうをよしゅうする"],
    ]);
    assert.deepEqual(
        new Set(
            games.get("library-my-verb-restoration").pairs.map(JSON.stringify),
        ),
        new Set([
            JSON.stringify([
                "図書館で【　】 — I review at the library.",
                "復習する",
            ]),
            JSON.stringify([
                "授業を【　】 — I prepare for the lesson.",
                "予習する",
            ]),
        ]),
    );
    for (const game of games.values()) {
        assert.ok(game.id.startsWith("library-"));
        assert.deepEqual(Object.keys(game.title).sort(), [
            "de",
            "en",
            "id",
            "ja",
        ]);
        assert.ok(game.pairs.length >= 2);
        assert.ok(game.modes.length);
        for (const index of [0, 1]) {
            const labels = game.pairs.map((pair) => pair[index]);
            assert.ok(labels.every((label) => label.length <= 200));
            assert.equal(new Set(labels).size, labels.length);
        }
        const serialized = JSON.stringify(game);
        assert.ok(!serialized.includes("source-private-id"));
        assert.ok(!serialized.includes("personal-verb"));
        assert.equal(Object.hasOwn(game, "source"), false);
    }
});

test("fresh host-authorized content is fetched per actor; changes and lost class access are reflected", async () => {
    const { global, personal, classroom } = fixture();
    const actors = [];
    let joined = true;
    const capabilities = new Map();
    const contracts = new Map();
    const ctx = withConfiguration({
        contracts: {
            define: (id, definition) => contracts.set(id, definition),
        },
        contributePublicCapability: (id, capability) =>
            capabilities.set(id, capability),
    });
    assert.equal(registerLibraryGameSource(ctx, {}), undefined);
    assert.equal(capabilities.size, 0);
    const remove = registerLibraryGameSource(ctx, {
        async readPracticeContent(actor, schemaId) {
            actors.push(actor.accountId);
            assert.equal(schemaId, "japanese-core");
            return {
                entries:
                    actor.accountId === "learner"
                        ? [...global, ...personal, ...(joined ? classroom : [])]
                        : global,
                transformations: {},
            };
        },
    });
    const sourceName = "study-language-ja:gameSource";
    assert.deepEqual(contracts.get(sourceName).members, { read: "function" });
    const source = capabilities.get(sourceName);
    const learner = { accountId: "learner", role: "user" };
    const other = { accountId: "other", role: "user" };
    const initial = await source.read(learner);
    assert.ok(
        initial.games.some((game) => game.id === "library-my-sentence-order"),
    );
    personal.find(
        (record) => record.id === "user-definition",
    ).fields.translations.en = "review again";
    assert.ok(
        JSON.stringify(await source.read(learner)).includes("review again"),
    );
    joined = false;
    const afterLeaving = await source.read(learner);
    assert.ok(!JSON.stringify(afterLeaving).includes("予習する"));
    assert.ok(
        !afterLeaving.games.some(
            (game) => game.id === "library-my-sentence-order",
        ),
    );
    const otherGames = await source.read(other);
    assert.ok(!JSON.stringify(otherGames).includes("復習する"));
    assert.deepEqual(actors, ["learner", "learner", "learner", "other"]);
    remove();
    await assert.rejects(
        source.read(learner),
        /study_language_games_unavailable/,
    );
    assert.equal(actors.length, 4);
});

test("skip contradictory transformations, unresolved definitions and inexact or inaccessible cloze composition", () => {
    const { global, personal, classroom } = fixture();
    const invalid = word(
        "missing-meaning",
        "筆記する",
        "ひっきする",
        "unreadable-definition",
        "user",
        "lexical:verb",
    );
    const hidden = {
        ...personal.find((record) => record.id === "personal-verb"),
        id: "hidden-card",
        label: "秘密",
        hidden: true,
    };
    const wrongSchema = {
        ...invalid,
        id: "wrong-schema",
        schemaId: "english",
        label: "not Japanese",
    };
    const malformed = classroom.find(
        (record) => record.id === "class-sentence",
    );
    malformed.label = "授業だけを予習する";
    const games = gameMap({
        entries: [
            ...global,
            ...personal,
            ...classroom,
            invalid,
            hidden,
            wrongSchema,
        ],
        transformations: {
            "personal-verb": [
                form("te-form", "復習して"),
                form("te-form", "復習しって"),
            ],
            "class-verb": [form("te-form", "予習して")],
        },
    });
    assert.ok(!games.has("library-verb-te-form"));
    assert.ok(
        !games.has("library-particle-restoration"),
        "Do not reconstruct from mismatched authored references",
    );
    assert.ok(!games.has("library-verb-restoration"));
    assert.ok(
        !JSON.stringify(games.get("library-vocabulary-meaning")).includes(
            "筆記する",
        ),
    );
    assert.ok(!JSON.stringify([...games]).includes("秘密"));
    assert.ok(!JSON.stringify([...games]).includes("not Japanese"));
});

test("ordered transformed sentence references use the exact host path, never a guessed base form", () => {
    const { global, personal, classroom } = fixture();
    const transformed = personal.find((record) => record.layer === "sentences");
    transformed.label = "図書館で復習して";
    transformed.references.find(
        (reference) => reference.entryId === "personal-verb",
    ).transformation = {
        setId: "irregular-suru",
        path: ["te-form"],
    };
    const entries = [...global, ...personal, ...classroom];
    const formMap = { "personal-verb": [form("te-form", "復習して")] };
    const games = gameMap({ entries, transformations: formMap });
    assert.ok(
        games
            .get("library-my-verb-restoration")
            .pairs.some(
                ([prompt, answer]) =>
                    prompt.startsWith("図書館で") && answer === "復習して",
            ),
    );
    assert.ok(
        !gameMap({ entries, transformations: {} }).has(
            "library-my-verb-restoration",
        ),
    );
});

test("bundled multiplayer pack stays source-backed, contains no private or sequence-only games", async () => {
    const { games } = await readGamePack("data/library/content", starterDecks);
    const bundled = new Map(games.map((game) => [game.id, game]));
    assert.equal(
        new Map(bundled.get("study-vocabulary-meaning").pairs).get("跳ぶ"),
        "jump",
    );
    assert.equal(
        new Map(bundled.get("study-sentence-meaning").pairs).get(
            "犬は庭で跳ぶ",
        ),
        "The dog jumps in the garden.",
    );
    assert.equal(
        new Map(bundled.get("study-sentence-readings").pairs).get(
            "犬は庭で跳ぶ",
        ),
        "いぬはにわでとぶ",
    );
    assert.ok(bundled.get("study-particle-restoration").pairs.length >= 10);
    assert.ok(bundled.get("study-verb-restoration").pairs.length >= 30);
    assert.ok(
        games.every(
            (game) =>
                !game.id.startsWith("library-") &&
                !game.modes.includes("sequence"),
        ),
    );

    const { global, personal, classroom } = fixture();
    const incorrectlyMixed = buildLibraryGames(
        { entries: [...global, ...personal, ...classroom] },
        true,
    );
    assert.ok(!JSON.stringify(incorrectlyMixed).includes("復習する"));
    assert.ok(!JSON.stringify(incorrectlyMixed).includes("予習する"));
});

test("multi-reading and multi-meaning cards cannot turn another same-label card into an ambiguous question", () => {
    const { global, personal, classroom } = fixture();
    const meanings = [
        definition("life-definition", "life", "global"),
        definition("raw-definition", "raw", "global"),
        definition("student-definition", "student", "class"),
    ];
    const shared = word(
        "global-homograph",
        "生",
        "せい",
        "life-definition",
        "global",
        "lexical:noun",
    );
    shared.fields.pronunciation.push("なま");
    shared.references.push({
        relation: "definitions",
        entryId: "raw-definition",
    });
    const sameLabel = word(
        "class-homograph",
        "生",
        "せい",
        "student-definition",
        "class",
        "lexical:noun",
    );
    const sharedEnglish = word(
        "class-same-gloss",
        "生命",
        "せいめい",
        "life-definition",
        "class",
        "lexical:noun",
    );
    const games = gameMap({
        entries: [
            ...global,
            ...personal,
            ...classroom,
            ...meanings,
            shared,
            sameLabel,
            sharedEnglish,
        ],
    });
    assert.ok(
        !games
            .get("library-word-readings")
            .pairs.some(([prompt]) => prompt === "生"),
    );
    assert.ok(
        !games
            .get("library-vocabulary-meaning")
            .pairs.some(([prompt]) => prompt === "生"),
    );
    assert.ok(
        !games
            .get("library-vocabulary-recall")
            .pairs.some(([prompt]) => prompt === "life"),
    );
    assert.ok(
        games
            .get("library-my-vocabulary-meaning")
            .pairs.some(
                ([prompt, answer]) => prompt === "生" && answer === "student",
            ),
    );
});

test("the sequence deck omits single word and oversized answers while retaining them for other compatible modes", () => {
    const { global, personal, classroom } = fixture();
    const short = entry("short-sentence", "sentences", "猫", "user", {
        references: [{ relation: "definitions", entryId: "short-definition" }],
    });
    const long = entry(
        "long-sentence",
        "sentences",
        Array(25).fill("猫").join(" "),
        "user",
        {
            references: [
                { relation: "definitions", entryId: "long-definition" },
            ],
        },
    );
    const games = gameMap({
        entries: [
            ...global,
            ...personal,
            ...classroom,
            short,
            long,
            definition("short-definition", "A cat", "user"),
            definition("long-definition", "Many cats", "user"),
        ],
    });
    assert.equal(games.get("library-my-sentence-order").pairs.length, 2);
    assert.equal(games.get("library-my-sentence-meaning").pairs.length, 4);
});

test("a captured provider read in flight rejects on language module teardown", async () => {
    let source;
    const ctx = withConfiguration({
        contributePublicCapability: (name, capability) => {
            assert.equal(name, "study-language-ja:gameSource");
            source = capability;
        },
    });
    const content = Promise.withResolvers();
    const started = Promise.withResolvers();
    const remove = registerLibraryGameSource(ctx, {
        async readPracticeContent() {
            started.resolve();
            return content.promise;
        },
    });
    const pending = source.read({ accountId: "learner", role: "user" });
    await started.promise;
    remove();
    content.resolve({ entries: fixture().global });
    await assert.rejects(pending, /study_language_games_unavailable/);
});

test("flow registration conflicts cannot publish a source that bypasses its stages", () => {
    const ctx = {
        registerFlow(definition) {
            assert.deepEqual(definition, {
                id: "study-language-ja:readLibraryGames",
                stages: ["readContent", "buildGames"],
            });
        },
        flow: { extend: () => false },
        contributePublicCapability() {
            assert.fail("source published despite conflict");
        },
    };
    assert.throws(
        () => registerLibraryGameSource(ctx, { readPracticeContent() {} }),
        /study_language_game_flow_conflict/,
    );
});

test("live provider returns every eligible form across large personal, classroom and global libraries", async () => {
    const { global, personal, classroom } = fixture();
    const extra = Array.from({ length: 1010 }, (_, index) =>
        word(
            "synthetic-" + index,
            "単語" + index + "する",
            "たんごする",
            "synthetic-definition-" + index,
            "user",
            "lexical:verb",
        ),
    );
    const secondClass = word(
        "another-class-verb",
        "読解する",
        "どっかいする",
        "class-definition",
        "class",
        "lexical:verb",
    );
    secondClass.scopeId = "another-class";
    const transformations = {
        "personal-verb": [form("te-form", "復習して")],
        "class-verb": [form("te-form", "予習して")],
        "another-class-verb": [form("te-form", "読解して")],
        ...Object.fromEntries(
            extra.map((record, index) => [
                record.id,
                [form("te-form", "単語" + index + "して")],
            ]),
        ),
    };
    const globalVerb = word(
        "global-verb",
        "調査する",
        "ちょうさする",
        "global-dictionary",
        "global",
        "lexical:verb",
    );
    transformations[globalVerb.id] = [form("te-form", "調査して")];
    const definitions = extra.map((record, index) =>
        definition(
            "synthetic-definition-" + index,
            "unique meaning " + index,
            "user",
        ),
    );
    const content = {
        entries: [
            ...global,
            globalVerb,
            ...personal,
            ...extra,
            ...definitions,
            ...classroom,
            secondClass,
        ],
        transformations,
    };
    let source;
    const ctx = withConfiguration({
        contributePublicCapability: (name, capability) => {
            assert.equal(name, "study-language-ja:gameSource");
            source = capability;
        },
    });
    const actor = { accountId: "learner", role: "user" };
    const remove = registerLibraryGameSource(ctx, {
        async readPracticeContent(principal, schemaId) {
            assert.deepEqual(principal, actor);
            assert.equal(schemaId, "japanese-core");
            return structuredClone(content);
        },
    });
    for (let index = 0; index < 2; index++) {
        const { games } = await source.read(actor);
        for (const id of ["library-verb-te-form", "library-my-verb-te-form"]) {
            const pairs = games.find((game) => game.id === id).pairs;
            assert.equal(
                pairs.length,
                id.startsWith("library-my-") ? 1013 : 1014,
            );
            assert.deepEqual(pairs.slice(0, 3), [
                ["復習する", "復習して"],
                ["予習する", "予習して"],
                ["読解する", "読解して"],
            ]);
            const answers = new Map(pairs);
            for (let position = 0; position < 1010; position++)
                assert.equal(
                    answers.get("単語" + position + "する"),
                    "単語" + position + "して",
                );
            assert.equal(
                answers.has("調査する"),
                !id.startsWith("library-my-"),
            );
            assert.equal(
                new Set(pairs.map((pair) => pair[1])).size,
                pairs.length,
            );
        }
        for (const id of [
            "library-vocabulary-meaning",
            "library-my-vocabulary-meaning",
        ]) {
            const meanings = new Map(
                games.find((game) => game.id === id).pairs,
            );
            for (let position = 0; position < 1010; position++)
                assert.equal(
                    meanings.get("単語" + position + "する"),
                    "unique meaning " + position,
                );
        }
        assert.ok(!JSON.stringify(games).includes("source-private-id"));
    }
    remove();
});

test("contextual grammar and orthography use authored constituents, exact host forms and authorized meanings", () => {
    const { global, personal, classroom } = fixture();
    const entries = [...global, ...personal, ...classroom];
    for (const [group, verb] of [
        [personal, "personal-verb"],
        [classroom, "class-verb"],
    ]) {
        const example = group.find((record) => record.layer === "sentences");
        example.label = example.label.replace(/する$/, "した");
        example.fields.pronunciation = [
            example.fields.pronunciation[0].replace(/する$/, "した"),
        ];
        const gloss = group.find(
            (record) => record.id === example.references.at(-1).entryId,
        );
        gloss.fields.translations.en = gloss.fields.translations.en
            .replace("I review", "I reviewed")
            .replace("I prepare", "I prepared");
        example.references.find(
            (reference) => reference.entryId === verb,
        ).transformation = {
            setId: "irregular-suru",
            path: ["past"],
        };
    }
    const transformations = {
        "personal-verb": [
            { ...form("past", "復習した"), pronunciation: "ふくしゅうした" },
        ],
        "class-verb": [
            { ...form("past", "予習した"), pronunciation: "よしゅうした" },
        ],
    };
    const games = gameMap({ entries, transformations });
    const pairs = (id) => new Map(games.get("library-my-" + id).pairs);
    assert.equal(
        pairs("noun-restoration").get(
            "【　】で復習した — I reviewed at the library.",
        ),
        "図書館",
    );
    assert.equal(
        pairs("context-readings").get("図書館で【復習した】"),
        "ふくしゅうした",
    );
    assert.equal(
        pairs("context-dictionary-form").get("授業を【予習した】"),
        "予習する",
    );
    assert.equal(
        pairs("sentence-spelling").get(
            "としょかんでふくしゅうした — I reviewed at the library.",
        ),
        "図書館で復習した",
    );
    assert.ok(
        !gameMap({ entries, transformations: {} }).has(
            "library-my-context-dictionary-form",
        ),
    );
    assert.ok(
        !gameMap({ entries: [...global, ...personal], transformations }).has(
            "library-my-context-dictionary-form",
        ),
    );
});

test("adjective restoration recovers precisely the authored inflection and excludes missing constituents", () => {
    const { global, personal, classroom } = fixture();
    const personalAdjective = word(
        "personal-adjective",
        "静か",
        "しずか",
        "adjective-definition",
        "user",
        "lexical:adjective",
    );
    const classAdjective = word(
        "class-adjective",
        "新しい",
        "あたらしい",
        "adjective-definition",
        "class",
        "lexical:adjective",
    );
    const entries = [
        ...global,
        ...personal,
        ...classroom,
        personalAdjective,
        classAdjective,
        definition("quiet-library", "A quiet library", "user"),
        definition("new-lesson", "A new lesson", "class"),
        sentence(
            "quiet-example",
            "静かな図書館",
            "しずかなとしょかん",
            [
                ["personal-adjective", "words"],
                ["library", "words"],
            ],
            "quiet-library",
            "user",
        ),
        sentence(
            "new-example",
            "新しい授業",
            "あたらしいじゅぎょう",
            [
                ["class-adjective", "words"],
                ["lesson", "words"],
            ],
            "new-lesson",
            "class",
        ),
    ];
    entries.find(
        (record) => record.id === "quiet-example",
    ).references[0].transformation = {
        setId: "na-adjective",
        path: ["attributive"],
    };
    const transformations = {
        "personal-adjective": [
            {
                setId: "na-adjective",
                path: ["attributive"],
                value: "静かな",
                pronunciation: "しずかな",
                state: "attributive",
            },
        ],
    };
    const games = gameMap({ entries, transformations });
    const pairs = new Map(games.get("library-my-adjective-restoration").pairs);
    assert.equal(pairs.get("【　】図書館 — A quiet library"), "静かな");
    assert.equal(pairs.get("【　】授業 — A new lesson"), "新しい");
    assert.ok(
        !gameMap({
            entries: entries.filter(
                (record) => record.id !== "class-adjective",
            ),
            transformations,
        }).has("library-my-adjective-restoration"),
    );
});

test("advanced verb production and dictionary recovery use only resolved forms", () => {
    const { global, personal, classroom } = fixture();
    const entries = [...global, ...personal, ...classroom];
    const transformations = {
        "personal-verb": [
            form("causative", "復習させる"),
            form("conditional", "復習すれば"),
        ],
        "class-verb": [
            form("causative", "予習させる"),
            form("conditional", "予習すれば"),
        ],
    };
    const games = gameMap({ entries, transformations });
    assert.deepEqual(games.get("library-my-verb-causative").pairs, [
        ["復習する", "復習させる"],
        ["予習する", "予習させる"],
    ]);
    for (const [prompt, answer] of games.get("library-my-verb-dictionary-form")
        .pairs) {
        const resolved = Object.entries(transformations).find(
            ([id]) =>
                entries.find((record) => record.id === id).label === answer,
        )[1];
        assert.ok(resolved.some((form) => form.value === prompt));
    }
    assert.ok(!games.has("library-my-verb-passive"));
});
