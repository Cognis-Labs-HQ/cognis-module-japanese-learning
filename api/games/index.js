import { readdir, readFile } from "node:fs/promises";
import selection from "../../data/games.json" with { type: "json" };

async function readLayer(layer) {
    if (!["characters", "words"].includes(layer))
        throw new Error("Unknown game layer");
    const root = new URL(
        "../../data/library/content/" + layer + "/",
        import.meta.url,
    );
    const readings = new Map();
    for (const file of await readdir(root)) {
        if (!file.endsWith(".json")) continue;
        const records = JSON.parse(await readFile(new URL(file, root), "utf8"));
        for (const record of records) {
            if (record.hidden) continue;
            const reading = record.fields.pronunciation?.[0];
            if (reading) readings.set(record.id, [record.label, reading]);
        }
    }
    return readings;
}

// Resolve the published reading once per activation and share it across modes.
export async function readGamePack() {
    const layers = new Map();
    const games = [];
    for (const { layer, records, ...game } of selection.games) {
        if (!layers.has(layer)) layers.set(layer, await readLayer(layer));
        const readings = layers.get(layer);
        const pairs = records.map((id) => {
            const pair = readings.get(id);
            if (!pair) throw new Error("Missing game reading for " + id);
            return pair;
        });
        games.push({ ...game, pairs });
    }
    return { games };
}
