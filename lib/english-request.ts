/**
 * The body of POST /api/english (app/api/english/route.ts): one of four actions, checked here so the route only acts on
 * a request that is well formed. Plain module (it imports only plain modules), so node:test can load it.
 */
import type { ImportedTranslation } from "./english-content.ts";
import { isItemType, isSlug } from "./revalidate.ts";
import type { ItemType } from "./revalidate.ts";

export type EnglishRequest =
  | { action: "list" }
  | { action: "source"; type: ItemType; slug: string }
  | { action: "import"; translation: ImportedTranslation }
  /** `redo`: make an outdated translation again (lib/english-job.ts, translateAndStore). */
  | { action: "translate"; type: ItemType; slug: string; redo: boolean };

const isText = (value: unknown): value is string => typeof value === "string";

/** The request in `body`, or null when it isn't one we understand. */
export function parseEnglishRequest(body: unknown): EnglishRequest | null {
  if (typeof body !== "object" || body === null) return null;
  const b = body as Record<string, unknown>;
  switch (b.action) {
    case "list":
      return { action: "list" };
    case "source":
      return isItemType(b.type) && isSlug(b.slug) ? { action: "source", type: b.type, slug: b.slug } : null;
    case "translate":
      return isItemType(b.type) && isSlug(b.slug) ? { action: "translate", type: b.type, slug: b.slug, redo: b.redo === true } : null;
    case "import": {
      const { type, slug, sourceHash, title, excerpt, content } = b;
      if (!isItemType(type) || !isSlug(slug) || !isText(sourceHash) || !/^[0-9a-f]{16}$/.test(sourceHash)) return null;
      if (!isText(title) || title.trim() === "" || !isText(excerpt) || !isText(content)) return null;
      return { action: "import", translation: { type, slug, sourceHash, title, excerpt, content } };
    }
    default:
      return null;
  }
}
