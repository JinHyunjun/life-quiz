import { readTextLimited } from "./fetchers/http.ts";

const MAX_SOURCE_BYTES = 512_000;
const MAX_SOURCE_CHARS = 14_000;
const MIN_SOURCE_CHARS = 300;

export async function fetchVerifiedWebSource(sourceUrl: string, requiredTerms: readonly string[]) {
  const response = await fetch(sourceUrl, {
    headers: {
      accept: "text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.5",
      "accept-language": "ko-KR,ko;q=0.9",
    },
    redirect: "follow",
  });
  if (!response.ok) throw new Error(`Verified source fetch failed: ${response.status} ${sourceUrl}`);

  const contentType = response.headers.get("content-type")?.toLowerCase() ?? "";
  if (contentType.includes("pdf") || contentType.includes("octet-stream")) {
    throw new Error(`Verified source is not readable text: ${contentType || "unknown"} ${sourceUrl}`);
  }

  const sourceText = htmlToPlainText(await readTextLimited(response, MAX_SOURCE_BYTES));
  if (sourceText.length < MIN_SOURCE_CHARS) {
    throw new Error(`Verified source had too little readable text: ${sourceText.length} ${sourceUrl}`);
  }

  const missingTerms = requiredTerms.filter((term) => !sourceText.includes(term));
  if (missingTerms.length > 0) {
    throw new Error(`Verified source did not contain required terms: ${missingTerms.join(", ")} ${sourceUrl}`);
  }

  return selectRelevantSourceWindow(sourceText, requiredTerms);
}

export function htmlToPlainText(value: string) {
  const body = value.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i)?.[1] ?? value;
  return decodeHtmlEntities(body
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|svg|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<(br|\/p|\/div|\/li|\/tr|\/h[1-6]|\/section|\/article)>/gi, "\n")
    .replace(/<[^>]+>/g, " "))
    .replace(/[\t\f\v ]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function selectRelevantSourceWindow(sourceText: string, requiredTerms: readonly string[]) {
  const indexes = requiredTerms.map((term) => sourceText.indexOf(term)).filter((index) => index >= 0);
  const firstMatch = indexes.length > 0 ? Math.min(...indexes) : 0;
  const start = Math.max(0, firstMatch - 2_000);
  return sourceText.slice(start, start + MAX_SOURCE_CHARS);
}

function decodeHtmlEntities(value: string) {
  const named: Record<string, string> = {
    amp: "&",
    apos: "'",
    gt: ">",
    lt: "<",
    nbsp: " ",
    quot: '"',
  };
  return value.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (entity, code: string) => {
    if (!code.startsWith("#")) return named[code.toLowerCase()] ?? entity;
    const radix = code[1]?.toLowerCase() === "x" ? 16 : 10;
    const raw = radix === 16 ? code.slice(2) : code.slice(1);
    const point = Number.parseInt(raw, radix);
    return Number.isFinite(point) ? String.fromCodePoint(point) : entity;
  });
}
