export interface FailedSourceItem {
  item: string;
  error: string;
}

const PERSISTENT_SOURCE_ERRORS = [
  "Gemini URL context could not retrieve source",
  "Verified source unavailable",
  "Verified source fetch failed",
  "Verified source had too little readable text",
  "Verified source did not contain required terms",
] as const;

export function normalizeSourceCandidateKey(value: string) {
  try {
    const url = new URL(value);
    url.hash = "";
    return url.toString();
  } catch {
    return value.replace(/#life-quiz-(?:official-)?edition=\d+$/i, "").trim();
  }
}

export function isPersistentSourceFailure(error: string) {
  if (/\b(?:429|500|502|503|504|520|522|524)\b/.test(error)) return false;
  return PERSISTENT_SOURCE_ERRORS.some((message) => error.includes(message));
}

export function buildSourceCooldowns(
  runs: ReadonlyArray<{ failedItems?: readonly FailedSourceItem[] | null }>,
  threshold = 2,
) {
  const counts = new Map<string, number>();
  for (const run of runs) {
    for (const failure of run.failedItems ?? []) {
      if (!failure?.item || !isPersistentSourceFailure(failure.error ?? "")) continue;
      const key = normalizeSourceCandidateKey(failure.item);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  return new Set([...counts].filter(([, count]) => count >= threshold).map(([key]) => key));
}
