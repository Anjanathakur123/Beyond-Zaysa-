/**
 * Profile details WordPress has no field for, by author slug. `role` is the one-line subtitle in the article
 * author box. Add `linkedin` once the real profile URL is known.
 */
export const AUTHOR_DETAILS: Record<
  string,
  { role?: string; company?: string; linkedin?: string; /** Replaces the WordPress bio; one string per paragraph. */ bio?: string[] }
> = {
  anil: {
    role: "Founder, Zasya Solutions",
    company: "Zasya Solutions",
    bio: [
      "Anil Sharma is the founder of Zasya Solutions, where he leads product and engineering teams building reliable web, mobile, and automation systems for startups and growing businesses. Over the past decade, he has worked across product strategy, full-stack development, SEO-led growth, and cloud operations, with a strong focus on turning business problems into scalable workflows and software.",
      "He also builds in-house products at Zasya, including Deskchime (team communication, follow-ups, and accountability) and IamVector (a growing library of vector icons for modern design teams). Through Beyond Zasya, Anil writes and publishes content that blends Indian culture, mythology, and real-life local context with a practical, modern lens.",
    ],
  },
};

/** Up to two initials ("Anil Sharma" → "AS") for the avatar circle. */
export function initials(name: string): string {
  const words = name.split(/\s+/).filter(Boolean);
  if (words.length === 0) return "";
  const first = Array.from(words[0])[0] ?? "";
  const last = words.length > 1 ? (Array.from(words[words.length - 1])[0] ?? "") : "";
  return (first + last).toUpperCase();
}

/** Same path as the WordPress author archive (/author/anil/), so existing links land here once this site is live. */
export const authorPath = (slug: string) => `/author/${slug}/`;
