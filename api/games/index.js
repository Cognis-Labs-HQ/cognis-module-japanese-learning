import { readContentLayers } from "../reuse/content.js";
import { buildLibraryGames } from "./library.js";
import { gameTitle } from "./titles.js";
import selection from "../../data/games.json" with { type: "json" };

export function readingPairs(records, source, starterDecks) {
    let candidates;
    if (source.starterDeck) {
        const deck = starterDecks.find(
            (entry) => entry.key === source.starterDeck,
        );
        if (!deck) throw new Error("unknown_game_deck");
        const entries = new Map(records.map((record) => [record.id, record]));
        candidates = deck.sourceRecordIds.map((id) => entries.get(id));
    } else if (source.script === "Han") {
        candidates = records.filter((record) =>
            /\p{Script=Han}/u.test(record.label),
        );
    } else throw new Error("unknown_game_source");

    // Exclude ambiguous prompts and homophones from one-to-one games.
    const prompts = new Map();
    const answers = new Map();
    const pairs = [];
    for (const record of candidates) {
        if (!record || record.hidden) continue;
        const reading = record.fields?.pronunciation?.[0];
        if (typeof reading !== "string" || !reading.trim()) continue;
        const prompt = record.label.trim().normalize();
        const answer = reading.trim().normalize();
        if (
            source.script === "Han" &&
            (answer.length < 2 || answer.length > 32)
        )
            continue;
        prompts.set(prompt, (prompts.get(prompt) ?? 0) + 1);
        answers.set(answer, (answers.get(answer) ?? 0) + 1);
        pairs.push([prompt, answer]);
    }
    return pairs.filter(
        ([prompt, answer]) =>
            prompts.get(prompt) === 1 && answers.get(answer) === 1,
    );
}

export async function readGamePack(contentRoot, starterDecks) {
    const layers = await readContentLayers(contentRoot, [
        "characters",
        "words",
        "alt-characters",
        "definitions",
        "particles",
        "sentences",
    ]);
    const games = selection.games.map(({ source, titleKey, ...game }) => {
        const records = layers.get(source.layer);
        if (!records) throw new Error("unknown_game_layer");
        const pairs = readingPairs(records, source, starterDecks);
        return { ...game, title: gameTitle(titleKey), pairs };
    });
    const bundled = [...layers].flatMap(([layer, records]) =>
        records.map((record) => ({
            ...record,
            schemaId: "japanese-core",
            scope: "global",
            layer,
        })),
    );
    return {
        games: [
            ...games,
            ...buildLibraryGames({ entries: bundled }, true).games,
        ],
    };
}
