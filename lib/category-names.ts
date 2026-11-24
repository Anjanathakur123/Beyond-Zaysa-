/** Hindi names for the sub-categories (differ from the WP category names), keyed by category slug. */
export const SUB_NAME: Record<string, string> = {
  temples: "मंदिर",
  stories: "कहानियाँ",
  gods: "हिंदू देवी-देवता",
  "sacred-sites": "पवित्र स्थल",
  legends: "पौराणिक महानायक",
  books: "पुस्तकें",
  festivals: "त्योहार",
  symbols: "प्रतीक",
  rituals: "रीति-रिवाज",
};

/** Display order of the three sub-categories per pillar. */
export const CHILD_ORDER: Record<string, string[]> = {
  "hindu-mythology": ["hindu-mythology/temples", "hindu-mythology/stories", "hindu-mythology/gods"],
  heritage: ["heritage/sacred-sites", "heritage/legends", "heritage/books"],
  culture: ["culture/festivals", "culture/symbols", "culture/rituals"],
};
