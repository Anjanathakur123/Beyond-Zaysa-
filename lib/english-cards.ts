import { englishCards } from "./english-store";
import type { Lang } from "./english-path";
import type { Post } from "./wordpress";

/**
 * The cards as a page in `lang` shows them: on an English page the English text where there is some, Hindi where not
 * (and for every card when the store can't be read); a Hindi page's cards are returned as they are.
 */
export async function cardsFor<T extends Post>(posts: T[], lang: Lang): Promise<T[]> {
  if (lang === "hi" || posts.length === 0) return posts;
  return englishCards(posts);
}

/** `cardsFor` for a previous / next pair; a side that is null stays null. */
export async function neighboursFor<T extends Post>(pair: { prev: T | null; next: T | null }, lang: Lang): Promise<{ prev: T | null; next: T | null }> {
  const present = [pair.prev, pair.next].filter((p): p is T => p !== null);
  const shown = await cardsFor(present, lang);
  return { prev: pair.prev && shown[0], next: pair.next && shown[pair.prev ? 1 : 0] };
}
