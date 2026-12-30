import assert from "node:assert/strict";
import test from "node:test";
import { bootstrapModule } from "../bootstrap.js";
import { withConfiguration } from "../api/tests/configuration-context.js";

test("Japanese Study runs independently without a Games consumer and retains its providers across consumer toggles", async () => {
    let ingestions = 0;
    let practiceReads = 0;
    const library = new Map();
    const audio = new Map();
    const capability = new Map();
    const contracts = new Map();
    const routes = new Map();
    const staticRoots = new Map();
    const uiProviders = new Map();
    for (let cycle = 0; cycle < 2; cycle++) {
        const scopedDisposers = [];
        const register = (map, key, value) => {
            map.set(key, value);
            const dispose = () => map.delete(key);
            scopedDisposers.push(dispose);
            return dispose;
        };
        const base = {
            contracts: {
                define(id, definition) {
                    assert.equal(contracts.has(id), false);
                    register(contracts, id, definition);
                },
            },
            moduleRoot: process.cwd(),
            capabilities: {
                require(id) {
                    if (id === "study:audio:provider")
                        return {
                            registerProvider(provider) {
                                return register(audio, provider.id, provider);
                            },
                        };
                    assert.equal(
                        id,
                        "study:library:provider",
                        "Only Study capabilities are required",
                    );
                    return {
                        async ingestContentPack() {
                            ingestions++;
                            return { packId: "retained" };
                        },
                        async readPracticeContent(actor, schemaId) {
                            practiceReads++;
                            assert.deepEqual(actor, {
                                accountId: "learner",
                                role: "user",
                            });
                            assert.equal(schemaId, "japanese-core");
                            return { entries: [], transformations: {} };
                        },
                        async deleteContentPack() {
                            assert.fail("Disable must retain content");
                        },
                        transformationModel: "generated",
                        registerLookupProvider(provider) {
                            return register(library, provider.id, provider);
                        },
                    };
                },
            },
            getCapability(id) {
                assert.equal(id, "elevenlabs-tts:synthesis");
                return undefined;
            },
            registerCapabilityProvider(definition) {
                return register(uiProviders, definition.scriptUrl, definition);
            },
            registerStaticDirectory(prefix, root) {
                return register(staticRoots, prefix, root);
            },
            contributePublicCapability(id, value) {
                return register(capability, id, value);
            },
            flow: { extend() {} },
            log() {},
        };
        for (const method of ["Get", "Put", "Delete"])
            base[`registerApi${method}`] = (path, handler, options) => {
                assert.deepEqual(options, { access: { minRole: "admin" } });
                return register(routes, method + path, handler);
            };
        const dispose = await bootstrapModule(withConfiguration(base));
        assert.equal(capability.has("study:language:ja"), true);
        const gameContract = "study-language-ja:gamePack";
        const definition = contracts.get(gameContract);
        assert.equal(definition.version, 1);
        assert.equal(definition.kind, "object");
        assert.deepEqual(definition.members, { games: "object" });
        const { games } = capability.get(gameContract);
        assert.deepEqual(
            games.map((game) => game.id),
            [
                "hiragana",
                "katakana",
                "word-readings",
                "study-vocabulary-meaning",
                "study-kanji-meaning",
                "study-sentence-meaning",
                "study-sentence-readings",
                "study-particle-functions",
                "study-particle-restoration",
                "study-verb-restoration",
            ],
        );
        assert.equal(new Map(games[0].pairs).get("し"), "shi");
        assert.equal(new Map(games[1].pairs).get("シ"), "shi");
        assert.equal(new Map(games[2].pairs).get("電車"), "でんしゃ");
        for (const game of games) {
            assert.ok(game.modes.length);
            assert.ok(game.pairs.length >= 2 && game.pairs.length <= 1000);
            assert.equal(Object.hasOwn(game, "source"), false);
            assert.equal(new Set(game.modes).size, game.modes.length);
            assert.deepEqual(Object.keys(game.title).sort(), [
                "de",
                "en",
                "id",
                "ja",
            ]);
            for (const index of [0, 1]) {
                const labels = game.pairs.map((pair) => pair[index]);
                assert.ok(
                    labels.every(
                        (label) => typeof label === "string" && label.trim(),
                    ),
                );
                assert.equal(new Set(labels).size, labels.length);
            }
        }
        const sourceContract = "study-language-ja:gameSource";
        assert.deepEqual(contracts.get(sourceContract).members, {
            read: "function",
        });
        assert.equal(contracts.get(sourceContract).version, 1);
        assert.equal(practiceReads, cycle * 2);
        const language = capability.get("study:language:ja");
        const capturedConsumerSource = capability.get(sourceContract);
        const gamesConsumer = "minigames:gamePack";
        assert.equal(capability.has(gamesConsumer), false);
        assert.ok(language.starterDecks.length > 0);

        // Simulate a separately scoped optional consumer enabling, reading,
        // disabling and re-enabling, without re-bootstrapping this provider.
        for (let activation = 0; activation < 2; activation++) {
            const disableConsumer = register(capability, gamesConsumer, {
                games: [],
            });
            assert.deepEqual(
                await capability
                    .get(sourceContract)
                    .read({ accountId: "learner", role: "user" }),
                { games: [] },
            );
            disableConsumer();
            assert.equal(capability.has(gamesConsumer), false);
            assert.equal(capability.get(gameContract).games.length, 10);
            assert.equal(
                capability.get(sourceContract),
                capturedConsumerSource,
            );
            assert.equal(capability.get("study:language:ja"), language);
            assert.equal(audio.size, 1);
            assert.ok(library.size >= 2);
        }
        assert.equal(audio.size, 1);
        assert.ok(library.size >= 2);
        assert.equal(routes.size, 3);
        assert.equal(staticRoots.size, 1);
        assert.equal(uiProviders.size, 1);
        assert.ok(
            [...uiProviders.values()][0].providesCapabilities.includes(
                "study-language-ja:tutorials",
            ),
        );
        const capturedSource = capability.get(sourceContract);
        dispose();
        await assert.rejects(
            capturedSource.read({ accountId: "learner", role: "user" }),
            /study_language_games_unavailable/,
        );
        for (const release of scopedDisposers.reverse()) release();
        assert.equal(
            contracts.size +
                capability.size +
                audio.size +
                library.size +
                routes.size +
                staticRoots.size +
                uiProviders.size,
            0,
        );
    }
    assert.equal(ingestions, 2);
    assert.equal(practiceReads, 4);
});
