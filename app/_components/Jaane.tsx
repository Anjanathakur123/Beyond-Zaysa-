import { CATEGORY_IDS, getPosts } from "@/lib/wordpress";
import { safe } from "@/lib/safe";
import { JaaneTabs } from "./JaaneTabs";

export async function Jaane() {
  const [mythology, heritage, culture] = await Promise.all([
    safe(getPosts([...CATEGORY_IDS.mythology], 1), []),
    safe(getPosts([...CATEGORY_IDS.heritage], 1), []),
    safe(getPosts([...CATEGORY_IDS.culture], 1), []),
  ]);
  return (
    <JaaneTabs
      featured={{
        mythology: mythology[0] ?? null,
        heritage: heritage[0] ?? null,
        culture: culture[0] ?? null,
      }}
    />
  );
}
