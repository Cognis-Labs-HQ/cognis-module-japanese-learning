import { randomInt } from "node:crypto";
import { gameTitle } from "./titles.js";
import selection from "../../data/library-games.json" with { type: "json" };
import schema from "../../data/library/schema.json" with { type: "json" };
import {
    distinctPairs,
    normalizedTexts,
    readings,
    supportsSequence,
    supportsTiles,
    uniqueText,
} from "./pairs.js";

const schemaId = schema.id;
const transformFamilies = new Map(
    schema.transformSets.map((set) => [set.id, set.flag.split(":").pop()]),
);

function references(record, relations) {
    const direct = (record.references ?? []).filter((reference) =>
        relations.includes(reference.relation),
    );
    return [
        ...direct,
        ...relations.flatMap((relation) =>
            direct.some((reference) => reference.relation === relation)
                ? []
                : (record.referenceGroups?.[relation] ?? []).flat(),
        ),
    ];
}

function englishMeanings(record, entries) {
    const links = references(record, ["definitions"]);
    if (!links.length) return [];
    const translations = links.map((reference) => {
        const target = entries.get(reference.entryId);
        return target?.layer === "definitions"
            ? target.fields?.translations?.en
            : null;
    });
    // Preserve all valid authored meanings until prompt-conflict detection.
    // A missing authorized definition would make the answer incomplete.
    return normalizedTexts(translations);
}

function samePath(left, right) {
    return (
        Array.isArray(left) &&
        Array.isArray(right) &&
        left.length === right.length &&
        left.every((step, index) => step === right[index])
    );
}

function constituent(reference, entries, transformations) {
    const target = entries.get(reference.entryId);
    if (!target || target.layer !== reference.relation || target.hidden)
        return null;
    if (!reference.transformation) return target.label;
    const resolved = (transformations[target.id] ?? []).find(
        (form) =>
            form.setId === reference.transformation.setId &&
            samePath(form.path, reference.transformation.path),
    );
    return resolved?.value ?? null;
}

function clozePairs(record, source, entries, transformations) {
    const composition = references(record, ["words", "particles"]).sort(
        (left, right) => left.position - right.position,
    );
    if (
        composition.length < 2 ||
        composition.some((reference, index) => reference.position !== index)
    )
        return [];
    const parts = composition.map((reference) =>
        constituent(reference, entries, transformations),
    );
    const meaning = uniqueText(englishMeanings(record, entries));
    if (
        !meaning ||
        parts.some((part) => typeof part !== "string" || !part.trim()) ||
        parts.join("").normalize() !== record.label.normalize()
    )
        return [];

    return composition.flatMap((reference, index) => {
        const target = entries.get(reference.entryId);
        const matches =
            source.target === "particle"
                ? reference.relation === "particles"
                : reference.relation === "words" &&
                  target?.class === "lexical:verb";
        if (!matches) return [];
        const answer = parts[index];
        const masked = [...parts];
        masked[index] = "【　】";
        // The task is to restore the authored sentence, not to claim that
        // another grammatically valid sentence could never use a different word.
        return [[masked.join("") + " — " + meaning, answer]];
    });
}

function transformationPairs(record, source, transformations) {
    return (transformations[record.id] ?? [])
        .filter(
            (form) =>
                (transformFamilies.get(form.setId) === source.family ||
                    (source.family === "verb" &&
                        transformFamilies
                            .get(form.setId)
                            ?.endsWith("-verb"))) &&
                form.state === source.state &&
                Array.isArray(form.path) &&
                form.path.length > 0,
        )
        .map((form) => [record.label, form.value]);
}

function candidatePairs(record, source, entries, transformations) {
    switch (source.kind) {
        case "meaning":
            return englishMeanings(record, entries).map((meaning) =>
                source.reverse
                    ? [meaning, record.label]
                    : [record.label, meaning],
            );
        case "reading":
            return source.script === "Han" &&
                !/\p{Script=Han}/u.test(record.label)
                ? []
                : readings(record).map((reading) => [record.label, reading]);
        case "cloze":
            return clozePairs(record, source, entries, transformations);
        case "transform":
            return transformationPairs(record, source, transformations);
        default:
            throw new Error("unknown_library_game_source");
    }
}

function shuffled(records) {
    const result = [...records];
    for (let index = result.length - 1; index > 0; index--) {
        const other = randomInt(index + 1);
        [result[index], result[other]] = [result[other], result[index]];
    }
    return result;
}

// Interleave readable non-global locations before the global pool so a large
// personal library cannot crowd out an eligible classroom at the pack limit.
function practiceOrder(records, randomize) {
    const locations = new Map();
    const global = [];
    for (const record of records) {
        if (record.scope === "global") {
            global.push(record);
            continue;
        }
        const key = JSON.stringify([record.scope, record.scopeId]);
        if (!locations.has(key)) locations.set(key, []);
        locations.get(key).push(record);
    }
    let groups = [...locations.values()].map((group) =>
        randomize ? shuffled(group) : group,
    );
    const ordered = [];
    for (let index = 0; groups.length; index++) {
        for (const group of groups) ordered.push(group[index]);
        groups = groups.filter((group) => index + 1 < group.length);
    }
    return [...ordered, ...(randomize ? shuffled(global) : global)];
}

function createGame(definition, candidates, entries, transformations, scope) {
    const { source, titleKey, public: bundled, ...game } = definition;
    if (scope === "public" && !bundled) return null;
    let records = candidates.filter(
        (record) =>
            record.layer === source.layer &&
            !record.hidden &&
            typeof record.label === "string" &&
            (scope !== "personal" || record.scope !== "global"),
    );
    if (scope !== "public")
        records = practiceOrder(records, source.kind === "cloze");
    const candidatesForGame = records.flatMap((record) =>
        candidatePairs(record, source, entries, transformations),
    );
    const pairs = distinctPairs(candidatesForGame, {
        repeatedAnswers: scope !== "public" || source.kind === "cloze",
        acceptsAnswer: source.sequence ? supportsSequence : undefined,
    });
    if (pairs.length < 2) return null;
    const modes = game.modes.filter(
        (mode) => mode !== "tiles" || supportsTiles(pairs),
    );
    const id =
        scope === "public"
            ? "study-" + game.id
            : (scope === "personal" ? "library-my-" : "library-") + game.id;
    const title = gameTitle(
        titleKey,
        scope === "public" ? undefined : selection.prefixes[scope],
    );
    return { ...game, id, title, modes, pairs };
}

export function buildLibraryGames(
    { entries: records, transformations = {} },
    bundled = false,
) {
    if (!Array.isArray(records)) throw new Error("invalid_practice_content");
    // The host has already authorized these records. No private content is
    // stored in the provider, nor is it added to the global gamePack.
    const candidates = records.filter(
        (record) =>
            record.schemaId === schemaId &&
            (bundled
                ? record.scope === "global"
                : ["global", "user", "class"].includes(record.scope)),
    );
    const entries = new Map(candidates.map((record) => [record.id, record]));
    const scopes = bundled ? ["public"] : ["library", "personal"];
    return {
        games: scopes.flatMap((scope) =>
            selection.games
                .map((definition) =>
                    createGame(
                        definition,
                        candidates,
                        entries,
                        transformations,
                        scope,
                    ),
                )
                .filter(Boolean),
        ),
    };
}
