import assert from "node:assert/strict";
import test from "node:test";
import { readingPairs, readGamePack } from "../games/index.js";
import { readContentLayers } from "../reuse/content.js";
import starterDecks from "../../data/starter-decks.json" with { type: "json" };

test("kana selections follow starter deck membership, ordering and changes to primary readings", () => {
    const records = [
        { id: "first", label: "か", fields: { pronunciation: ["ka"] } },
        { id: "second", label: "し", fields: { pronunciation: ["shi", "si"] } },
    ];
    const deck = { key: "basics", sourceRecordIds: ["second"] };
    const source = { starterDeck: deck.key };
    assert.deepEqual(readingPairs(records, source, [deck]), [["し", "shi"]]);
    deck.sourceRecordIds.push("first");
    records[1].fields.pronunciation.reverse();
    assert.deepEqual(readingPairs(records, source, [deck]), [
        ["し", "si"],
        ["か", "ka"],
    ]);
    assert.throws(() => readingPairs(records, source, []), /unknown_game_deck/);
});

test("word selection omits hidden records, kana-only prompts, ambiguous readings and unusable tiles", () => {
    const records = [
        ["電車", "でんしゃ"],
        ["橋", "はし"],
        ["箸", "はし"],
        ["駅", "えき", true],
        ["ねこ", "ねこ"],
        ["木", "き"],
        ["牛", "うし", true],
        ["牛", "うし"],
        ["雪", "ゆき"],
        ["雪", "せつ"],
    ].map(([label, reading, hidden]) => ({
        label,
        hidden,
        fields: { pronunciation: [reading] },
    }));
    assert.deepEqual(readingPairs(records, { script: "Han" }, []), [
        ["電車", "でんしゃ"],
        ["牛", "うし"],
    ]);
});

test("both kana games use the complete matching starter deck in its published order", async () => {
    const root = "data/library/content";
    const { games } = await readGamePack(root, starterDecks);
    const layers = await readContentLayers(root, ["characters"]);
    const cards = new Map(
        layers.get("characters").map((record) => [record.id, record]),
    );
    for (const game of games.filter((game) =>
        ["hiragana", "katakana"].includes(game.id),
    )) {
        const deck = starterDecks.find(
            (entry) => entry.key === game.id + "-basics",
        );
        assert.deepEqual(
            game.pairs,
            deck.sourceRecordIds.map((id) => {
                const card = cards.get(id);
                return [card.label, card.fields.pronunciation[0]];
            }),
        );
    }
});
