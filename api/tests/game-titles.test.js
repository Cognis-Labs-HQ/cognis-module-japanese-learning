import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { createGameTitleResolver, gameTitle } from "../games/titles.js";
import { readGamePack } from "../games/index.js";
import bundled from "../../data/games.json" with { type: "json" };
import library from "../../data/library-games.json" with { type: "json" };
import starterDecks from "../../data/starter-decks.json" with { type: "json" };

const namespace = "module.study.language.ja.games.";
const titleKey = namespace + "test.title";
const scopeKey = namespace + "test.scope";

function resource(strings) {
    return (
        "<resources>" +
        Object.entries(strings)
            .map(([key, value]) => `<string name="${key}">${value}</string>`)
            .join("") +
        "</resources>"
    );
}

test("preferred locale resolves from XML with English fallback for missing or empty values", () => {
    const resolve = createGameTitleResolver({
        en: resource({
            [titleKey]: "Study &amp; review",
            [scopeKey]: "Library: {title}",
        }),
        de: resource({
            [titleKey]: "Lernen",
            [scopeKey]: "Bibliothek: {title}",
        }),
        id: resource({ [titleKey]: "   " }),
    });
    assert.deepEqual(resolve(titleKey), {
        en: "Study & review",
        de: "Lernen",
        id: "Study & review",
        ja: "Study & review",
    });
    assert.deepEqual(resolve(titleKey, scopeKey), {
        en: "Library: Study & review",
        de: "Bibliothek: Lernen",
        id: "Library: Study & review",
        ja: "Library: Study & review",
    });
});

test("English title and scope translation keys are mandatory regardless of other locales", () => {
    const missing = createGameTitleResolver({
        en: resource({ [titleKey]: "" }),
        de: resource({ [titleKey]: "Lernen" }),
    });
    assert.throws(() => missing(titleKey), /missing_translation:.*test.title/);

    const missingScope = createGameTitleResolver({
        en: resource({ [titleKey]: "Study" }),
        de: resource({ [scopeKey]: "Bibliothek: {title}" }),
    });
    assert.throws(
        () => missingScope(titleKey, scopeKey),
        /missing_translation:.*test.scope/,
    );
});

test("entities and title interpolation are single pass; inserted text stays opaque", () => {
    const resolve = createGameTitleResolver({
        en: resource({
            [titleKey]:
                "&amp;lt; &#x3042; &#12356; &lt; &gt; &quot; &apos; {title}",
            [scopeKey]: "My &amp; class: {title}",
        }),
    });
    assert.equal(resolve(titleKey).en, "&lt; あ い < > \" ' {title}");
    assert.equal(
        resolve(titleKey, scopeKey).en,
        "My & class: &lt; あ い < > \" ' {title}",
    );
});

test("invalid game locale resources and malformed scope formats fail explicitly", () => {
    for (const value of ["&bogus;", "raw & text", "&#xD800;"]) {
        assert.throws(
            () =>
                createGameTitleResolver({
                    en: resource({ [titleKey]: value }),
                }),
            /translation_bundle_invalid/,
        );
    }
    assert.throws(
        () =>
            createGameTitleResolver({
                en: `<resources><string name="${titleKey}">one</string><string name="${titleKey}">two</string></resources>`,
            }),
        /translation_bundle_invalid/,
    );
    const invalidScope = createGameTitleResolver({
        en: resource({ [titleKey]: "Study", [scopeKey]: "{title} {title}" }),
    });
    assert.throws(
        () => invalidScope(titleKey, scopeKey),
        /invalid_translation:.*test.scope/,
    );
});

test("every game title and scope format has a namespaced key in all four packaged XML locales", async () => {
    const available = [...bundled.games, ...library.games];
    const keys = [
        ...available.map((game) => game.titleKey),
        ...Object.values(library.prefixes),
    ];
    assert.equal(new Set(keys).size, keys.length);
    assert.ok(keys.every((key) => key.startsWith(namespace)));
    assert.ok(available.every((game) => !Object.hasOwn(game, "title")));

    for (const locale of ["en", "de", "id", "ja"]) {
        const xml = readFileSync(
            new URL(
                `../../ui/languages/${locale}/strings.xml`,
                import.meta.url,
            ),
            "utf8",
        );
        for (const key of keys) {
            assert.ok(xml.includes(`name="${key}">`), locale + ": " + key);
        }
    }
    const selected = library.games.find((game) => game.id === "sentence-order");
    assert.deepEqual(gameTitle(selected.titleKey, library.prefixes.personal), {
        en: "My & class: Rebuild The Study Sentence From English",
        de: "Meine & Klassen: Studiensatz aus dem Englischen bilden",
        id: "Pribadi & kelas: Susun Kalimat Studi dari Bahasa Inggris",
        ja: "個人・クラス：英語から学習文を組み立てよう",
    });
    const pack = await readGamePack("data/library/content", starterDecks);
    assert.deepEqual(pack.games[0].title, {
        en: "Hiragana Readings",
        de: "Hiragana lesen",
        id: "Baca Hiragana",
        ja: "ひらがなの読み方",
    });
    assert.ok(pack.games.every((game) => !Object.hasOwn(game, "titleKey")));
});
