import { buildLibraryGames } from "./library.js";

export function registerLibraryGameSource(ctx, library) {
    if (typeof library.readPracticeContent !== "function") return;
    const capability = "study-language-ja:gameSource";
    const flow = "study-language-ja:readLibraryGames";
    let active = true;

    const verifyActive = () => {
        if (!active) throw new Error("study_language_games_unavailable");
    };
    const remove = () => {
        active = false;
    };
    const read = async (actor) => {
        verifyActive();
        const principal = Object.freeze({
            accountId: actor?.accountId,
            role: actor?.role,
        });
        const result = await ctx.flow.run(flow, principal);
        verifyActive();
        return result.data.result;
    };

    try {
        ctx.registerFlow({ id: flow, stages: ["readContent", "buildGames"] });
        if (
            !ctx.flow.extend(
                flow,
                "readContent",
                { id: flow + ":read" },
                async ({ input, data }) => {
                    verifyActive();
                    const content = await library.readPracticeContent(
                        input,
                        "japanese-core",
                    );
                    verifyActive();
                    data.content = content;
                },
            )
        )
            throw new Error("study_language_game_flow_conflict");
        if (
            !ctx.flow.extend(
                flow,
                "buildGames",
                { id: flow + ":build" },
                ({ data }) => {
                    verifyActive();
                    data.result = buildLibraryGames(data.content);
                    delete data.content;
                },
            )
        )
            throw new Error("study_language_game_flow_conflict");
        ctx.getCapability("system:contracts").define(capability, {
            version: 1,
            kind: "object",
            members: { read: "function" },
            description:
                "Japanese practice games from accessible Study content",
        });
        ctx.contributePublicCapability(capability, { read });
    } catch (error) {
        remove();
        throw error;
    }
    return remove;
}
