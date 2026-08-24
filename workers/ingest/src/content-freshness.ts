const TITLE_STOP_WORDS = new Set([
  "기초", "방법", "상식", "설명", "사회초년생", "알아보기", "이해하기", "확인하기", "정리하기", "가이드",
]);

export function normalizeLearningTitle(value: string) {
  return titleTokens(value).join(" ");
}

export function titleSimilarity(left: string, right: string) {
  const leftTokens = new Set(titleTokens(left));
  const rightTokens = new Set(titleTokens(right));
  if (leftTokens.size === 0 || rightTokens.size === 0) return 0;

  const intersection = [...leftTokens].filter((token) => rightTokens.has(token)).length;
  const union = new Set([...leftTokens, ...rightTokens]).size;
  const jaccard = intersection / union;
  const containment = intersection / Math.min(leftTokens.size, rightTokens.size);
  return Math.max(jaccard, intersection >= 3 ? containment * 0.92 : 0);
}

export function findRecentTitleCollision(candidate: string, recentTitles: readonly string[], threshold = 0.76) {
  const normalizedCandidate = normalizeLearningTitle(candidate);
  return recentTitles.find((title) => {
    const normalizedTitle = normalizeLearningTitle(title);
    return normalizedTitle === normalizedCandidate || titleSimilarity(candidate, title) >= threshold;
  });
}

export function assertFreshLearningTitle(candidate: string, recentTitles: readonly string[]) {
  const collision = findRecentTitleCollision(candidate, recentTitles);
  if (collision) throw new Error(`Recent content title collision: ${candidate} <> ${collision}`);
}

function titleTokens(value: string) {
  return (value.normalize("NFKC").toLowerCase().match(/[가-힣a-z0-9]+/g) ?? [])
    .filter((token) => token.length >= 2 && !TITLE_STOP_WORDS.has(token));
}
