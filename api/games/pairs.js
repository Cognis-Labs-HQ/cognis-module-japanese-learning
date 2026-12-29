const graphemes = new Intl.Segmenter();
const words = new Intl.Segmenter(undefined, { granularity: "word" });

function text(value) {
    if (typeof value !== "string") return null;
    const normalized = value.trim().normalize();
    return normalized &&
        normalized.length <= 200 &&
        !/[\p{Cc}\p{Cs}]/u.test(normalized)
        ? normalized
        : null;
}

export function normalizedTexts(values) {
    const normalized = values.map(text);
    if (normalized.some((value) => value === null)) return [];
    return [...new Set(normalized)];
}

export function uniqueText(values) {
    const labels = normalizedTexts(values);
    return labels.length === 1 ? labels[0] : null;
}

/** Drop contradictory questions before choosing a representative per answer. */
export function distinctPairs(
    candidates,
    { repeatedAnswers = false, acceptsAnswer = () => true } = {},
) {
    const prompts = new Map();
    for (const candidate of candidates) {
        const prompt = text(candidate[0]);
        const answer = text(candidate[1]);
        if (!prompt || !answer || prompt === answer) continue;
        if (!prompts.has(prompt)) prompts.set(prompt, new Set());
        prompts.get(prompt).add(answer);
    }

    const eligible = [...prompts]
        .filter(([, answers]) => answers.size === 1)
        .map(([prompt, answers]) => [prompt, [...answers][0]]);
    const answerCounts = new Map();
    for (const [, answer] of eligible)
        answerCounts.set(answer, (answerCounts.get(answer) ?? 0) + 1);

    const selected = [];
    const answers = new Set();
    for (const pair of eligible) {
        const answer = pair[1];
        if (
            !acceptsAnswer(answer) ||
            answers.has(answer) ||
            (!repeatedAnswers && answerCounts.get(answer) !== 1)
        )
            continue;
        answers.add(answer);
        selected.push(pair);
        if (selected.length === 1000) break;
    }
    return selected;
}

export function readings(record) {
    const pronunciation = record.fields?.pronunciation;
    return normalizedTexts(
        Array.isArray(pronunciation) ? pronunciation : [pronunciation],
    );
}

export function supportsTiles(pairs) {
    return pairs.every(
        ([, answer]) =>
            answer.length >= 2 &&
            answer.length <= 32 &&
            [...graphemes.segment(answer)].length >= 2,
    );
}

export function supportsSequence(answer) {
    if (typeof answer !== "string" || answer.length > 200) return false;
    const count = [...words.segment(answer)].filter(
        (segment) => segment.isWordLike,
    ).length;
    return count >= 2 && count <= 24;
}
