import { defineMiddleware } from "astro:middleware";
import { canCachePublicResponse, publicPageCacheKey } from "./lib/public-page-cache";

export const onRequest = defineMiddleware(async (context, next) => {
  if (context.isPrerendered) return next();
  const key = publicPageCacheKey(context.request);
  if (!key || typeof caches === "undefined") return next();

  let cache: Cache;
  try {
    cache = await caches.open("life-quiz-public-pages");
  } catch {
    return next();
  }
  try {
    const cached = await cache.match(key);
    if (cached) {
      const response = new Response(cached.body, cached);
      response.headers.set("x-life-quiz-cache", "HIT");
      return response;
    }
  } catch {
    // Cache availability must not prevent serving the origin response.
  }

  const response = await next();
  if (canCachePublicResponse(response)) {
    const cached = new Response(response.clone().body, response);
    cached.headers.set("cache-control", "public, max-age=300");
    try {
      await cache.put(key, cached);
    } catch {
      // The page remains usable if the cache rejects an entry.
    }
  }
  response.headers.set("x-life-quiz-cache", "MISS");
  return response;
});
