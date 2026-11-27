const PUBLIC_ROUTES = new Set(["/archive", "/topics", "/start", "/changelog"]);
const FILTER_NAMES = new Set(["category", "date", "origin", "originType", "page"]);

export function publicPageCacheKey(request: Request) {
  if (request.method !== "GET" || request.headers.has("authorization")) return null;
  if (/session|auth|admin/i.test(request.headers.get("cookie") ?? "")) return null;
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/$/, "");
  if (!PUBLIC_ROUTES.has(path) && !/^\/articles\/\d+$/.test(path) && !/^\/topics\/[^/]+$/.test(path)) return null;
  if (url.search.length > 200 || [...url.searchParams.keys()].some((key) => !FILTER_NAMES.has(key))) return null;
  if ([...url.searchParams.values()].some((value) => value.length > 40)) return null;
  url.searchParams.sort();
  url.searchParams.set("__public_cache", "v1");
  return new Request(url.toString(), { method: "GET" });
}

export function canCachePublicResponse(response: Response) {
  return response.status === 200
    && !response.headers.has("set-cookie")
    && !/private|no-store/i.test(response.headers.get("cache-control") ?? "")
    && response.headers.get("vary") !== "*";
}
