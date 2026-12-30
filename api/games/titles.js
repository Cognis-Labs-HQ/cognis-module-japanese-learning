import { readFileSync } from "node:fs";

const locales = ["en", "de", "id", "ja"];
const namespace = "module.study.language.ja.games.";
const entities = {
    amp: "&",
    lt: "<",
    gt: ">",
    quot: '"',
    apos: "'",
};

function decodeEntity(entity) {
    const name = entity.slice(1, -1);
    if (Object.hasOwn(entities, name)) return entities[name];

    let point;
    if (/^#x[0-9a-f]+$/i.test(name)) point = Number.parseInt(name.slice(2), 16);
    else if (/^#[0-9]+$/.test(name)) point = Number.parseInt(name.slice(1), 10);
    if (
        point === 9 ||
        point === 10 ||
        point === 13 ||
        (point >= 32 && point <= 0xd7ff) ||
        (point >= 0xe000 && point <= 0xfffd) ||
        (point >= 0x10000 && point <= 0x10ffff)
    )
        return String.fromCodePoint(point);
    throw new Error("translation_bundle_invalid");
}

function decodeText(value) {
    return value.replace(/&(?:#x[0-9a-f]+|#[0-9]+|[a-z]+);|&/gi, decodeEntity);
}

/** Parse the module's flat resources/string text files, not arbitrary XML. */
function parseGameStrings(xml) {
    const resource = xml
        .replace(/<!--[\s\S]*?-->/g, "")
        .match(
            /^\s*(?:<\?xml[^?]*\?>\s*)?<resources\s*>([\s\S]*?)<\/resources>\s*$/,
        );
    if (!resource) throw new Error("translation_bundle_invalid");

    const strings = new Map();
    const pattern =
        /<string\s+name=(?:"([^"]+)"|'([^']+)')\s*(?:\/>|>([^<]*)<\/string\s*>)/g;
    for (const match of resource[1].matchAll(pattern)) {
        const key = match[1] ?? match[2];
        if (!key.startsWith(namespace)) continue;
        if (strings.has(key)) throw new Error("translation_bundle_invalid");
        strings.set(key, decodeText(match[3] ?? "").trim());
    }
    if (resource[1].replace(pattern, "").trim())
        throw new Error("translation_bundle_invalid");
    return strings;
}

export function createGameTitleResolver(bundles) {
    const catalogs = new Map(
        locales.map((locale) => [
            locale,
            bundles[locale] === undefined
                ? new Map()
                : parseGameStrings(bundles[locale]),
        ]),
    );
    function translate(locale, key) {
        const fallback = catalogs.get("en").get(key);
        if (typeof key !== "string" || !key.startsWith(namespace) || !fallback)
            throw new Error("missing_translation:" + key);
        return catalogs.get(locale).get(key) || fallback;
    }

    return (key, scopeKey) =>
        Object.fromEntries(
            locales.map((locale) => {
                const title = translate(locale, key);
                if (!scopeKey) return [locale, title];

                const template = translate(locale, scopeKey);
                if (template.split("{title}").length !== 2)
                    throw new Error("invalid_translation:" + scopeKey);
                // Insert the resolved title once; its content stays opaque.
                return [locale, template.replace("{title}", () => title)];
            }),
        );
}

export const gameTitle = createGameTitleResolver(
    Object.fromEntries(
        locales.map((locale) => [
            locale,
            readFileSync(
                new URL(
                    `../../ui/languages/${locale}/strings.xml`,
                    import.meta.url,
                ),
                "utf8",
            ),
        ]),
    ),
);
