import { readGamePack } from "./api/games/index.js";
import { registerLibraryGameSource } from "./api/games/source.js";
import { Configuration } from "./api/configuration.js";
import { readAudioInventory } from "./api/audio/inventory.js";
import { createAudioProvider } from "./api/audio/index.js";
import { createReferenceProvider } from "./api/dictionary/reference.js";
import { registerApi } from "./api/index.js";
import { readFileSync } from "node:fs";
import path from "node:path";
import { registerJishoLookupProvider } from "./api/dictionary/index.js";
import { createStrokePatternProvider } from "./api/strokes/index.js";

const CONTENT_PACK = Object.freeze(
    JSON.parse(
        readFileSync(
            new URL("./data/library/manifest.json", import.meta.url),
            "utf8",
        ),
    ),
);
const MODULE_MANIFEST = JSON.parse(
    readFileSync(new URL("./manifest.json", import.meta.url), "utf8"),
);

const LANGUAGE = Object.freeze({
    moduleId: "study-language-ja",
    code: "ja",
    languageCode: "ja",
    languageName: "日本語",
    languageFlag: "🇯🇵",
    version: MODULE_MANIFEST.version,
    package: CONTENT_PACK,
    childComponents: [],
    starterDecks: JSON.parse(
        readFileSync(
            new URL("./data/starter-decks.json", import.meta.url),
            "utf8",
        ),
    ),
});

export async function uninstallModule(ctx, { deleteContent }) {
    try {
        const configuration = new Configuration(
            ctx.getCapability("db:executor"),
        );
        await configuration.load();
        await configuration.clear();
        ctx.log?.("info", "Study voice configuration cleared on uninstall.", {
            component: "study-language-ja",
            operation: "clear_configuration",
        });
    } catch (error) {
        ctx.log?.("error", "Study uninstall configuration cleanup failed.", {
            component: "study-language-ja",
            operation: "clear_configuration",
            errorName: error instanceof Error ? error.name : "Error",
        });
        throw error;
    }
    if (!deleteContent) {
        ctx.log?.("info", "Japanese language pack content retained.", {
            component: "study-language-ja",
            operation: "uninstall_cleanup",
            deleteContent: false,
        });
        return;
    }

    const library = ctx.getCapability("study:library:provider");
    if (typeof library?.deleteContentPack !== "function") {
        ctx.log?.("error", "Japanese language pack cleanup is unavailable.", {
            component: "study-language-ja",
            operation: "delete_content_pack",
            packId: CONTENT_PACK.id,
        });
        throw new Error("Study Library content-pack cleanup is unavailable.");
    }

    const libraryRoot = path.join(ctx.moduleRoot, "data", "library");
    try {
        await library.deleteContentPack(libraryRoot);
    } catch (error) {
        ctx.log?.("error", "Japanese language pack cleanup failed.", {
            component: "study-language-ja",
            operation: "delete_content_pack",
            packId: CONTENT_PACK.id,
            errorName: error instanceof Error ? error.name : "Error",
        });
        throw error;
    }
    ctx.log?.("info", "Japanese language pack content deleted.", {
        component: "study-language-ja",
        operation: "delete_content_pack",
        packId: CONTENT_PACK.id,
    });
}

export async function bootstrapModule(ctx) {
    const library = ctx.capabilities.require("study:library:provider");
    if (
        library?.transformationModel !== "generated" ||
        typeof library.deleteContentPack !== "function" ||
        typeof library.ingestContentPack !== "function" ||
        typeof library.registerLookupProvider !== "function"
    ) {
        throw new Error("Invalid Study Library provider capability.");
    }
    const audio = ctx.capabilities.require("study:audio:provider");
    const configuration = await registerApi(ctx);

    const libraryRoot = path.join(ctx.moduleRoot, "data", "library");
    const providerRemovers = [];
    const removeLookupProviders = () => {
        const failures = [];
        for (const removeProvider of providerRemovers.splice(0).reverse()) {
            try {
                removeProvider();
            } catch (error) {
                failures.push(error);
                ctx.log?.("error", "Study provider cleanup failed.", {
                    component: "study-language-ja",
                    operation: "remove_providers",
                    errorName: error instanceof Error ? error.name : "Error",
                });
            }
        }
        if (failures.length) throw failures[0];
    };
    let receipt;
    try {
        providerRemovers.push(
            audio.registerProvider(
                createAudioProvider({
                    root: path.join(
                        ctx.moduleRoot,
                        "data",
                        "library",
                        "assets",
                    ),
                    inventory: await readAudioInventory(
                        path.join(ctx.moduleRoot, "data", "audio"),
                    ),
                    revision: MODULE_MANIFEST.version,
                    configuration: () => configuration.value,
                    speech: () => {
                        const speech = ctx.getCapability(
                            "elevenlabs-tts:synthesis",
                        );
                        return speech?.configured === true ? speech : undefined;
                    },
                    log: ctx.log,
                }),
            ),
        );
        providerRemovers.push(
            library.registerLookupProvider(
                createStrokePatternProvider({
                    contentRoot: path.join(libraryRoot, "content"),
                    log: ctx.log,
                }),
            ),
        );
        providerRemovers.push(
            registerJishoLookupProvider(library, {
                cacheRevision: MODULE_MANIFEST.version,
                contentRoot: path.join(libraryRoot, "content"),
                log: ctx.log,
            }),
        );
        const reference = JSON.parse(
            readFileSync(
                new URL("./data/reference/manifest.json", import.meta.url),
                "utf8",
            ),
        );
        providerRemovers.push(
            library.registerLookupProvider(
                createReferenceProvider({
                    contentRoot: path.join(
                        ctx.moduleRoot,
                        "data",
                        "library",
                        "content",
                    ),
                    referenceRoot: path.join(
                        ctx.moduleRoot,
                        "data",
                        "reference",
                    ),
                    cacheRevision: MODULE_MANIFEST.version,
                    metadata: reference.metadata,
                    source: reference.source,
                    log: ctx.log,
                }),
            ),
        );
        receipt = await library.ingestContentPack(libraryRoot);
        ctx.contributePublicCapability("study:language:ja", LANGUAGE);
        const gameContract = LANGUAGE.moduleId + ":gamePack";
        ctx.getCapability("system:contracts").define(gameContract, {
            version: 1,
            kind: "object",
            members: { games: "object" },
            description: "Japanese practice games",
        });
        ctx.contributePublicCapability(
            gameContract,
            await readGamePack(
                path.join(libraryRoot, "content"),
                LANGUAGE.starterDecks,
            ),
        );
        const removeGameSource = registerLibraryGameSource(ctx, library);
        if (removeGameSource) providerRemovers.push(removeGameSource);
        ctx.flow.extend(
            "bootstrap-platform",
            "register-flows",
            { id: "study-language-ja:registerLanguage" },
            () => LANGUAGE,
        );
    } catch (error) {
        try {
            removeLookupProviders();
        } catch (cleanupError) {
            ctx.log?.("error", "Study activation cleanup failed.", {
                component: "study-language-ja",
                operation: "bootstrap_cleanup",
                errorName:
                    cleanupError instanceof Error ? cleanupError.name : "Error",
            });
        }
        ctx.log?.("error", "Japanese language pack activation failed.", {
            component: "study-language-ja",
            operation: "bootstrap",
            errorName: error instanceof Error ? error.name : "Error",
        });
        throw error;
    }
    ctx.log?.("info", "Japanese Study content pack enabled.", {
        component: "study-language-ja",
        operation: "bootstrap",
        packId: receipt.packId,
        contentRevision: receipt.contentRevision,
        unchanged: receipt.unchanged,
    });
    return removeLookupProviders;
}
