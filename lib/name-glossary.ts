/**
 * Names that have no English translation (gods, holy places, festivals, scriptures, Indian states and towns), written
 * the way they are spelled in English. lib/translate.ts writes them in Latin letters before a text goes to the model:
 * the model translates a Hindi name word by word ("गोलोक धाम" -> "golf course", "शिकारी देवी" -> "the Hunters") but
 * keeps a Latin one as it is ("Golok Dham कैसा है?" -> "How is Golok Dham?"). Plain module, so node:test can load it.
 *
 * Only names that can't be read as a common word belong here: "काली" (also "black") or "मंडी" (also "market") are listed
 * only in phrases that make them a name. A longer name wins over a shorter one inside it ("श्रीकृष्ण" over "कृष्ण").
 */

/** Bumped when the list changes, so a translation made with an older list can be found and made again. */
export const GLOSSARY_VERSION = 1;

const NAMES: ReadonlyArray<readonly [hindi: string, english: string]> = [
  // Gods and goddesses
  ["श्रीकृष्ण", "Shri Krishna"],
  ["श्री कृष्ण", "Shri Krishna"],
  ["कृष्ण", "Krishna"],
  ["कान्हा", "Kanha"],
  ["राधा", "Radha"],
  ["राधारानी", "Radharani"],
  ["श्रीराम", "Shri Ram"],
  ["श्री राम", "Shri Ram"],
  ["राम", "Ram"],
  ["सीता", "Sita"],
  ["लक्ष्मण", "Lakshman"],
  ["हनुमान", "Hanuman"],
  ["बजरंगबली", "Bajrangbali"],
  ["शिव", "Shiva"],
  ["शिवजी", "Shivji"],
  ["महादेव", "Mahadev"],
  ["शंकर", "Shankar"],
  ["भोलेनाथ", "Bholenath"],
  ["शिवलिंग", "Shivling"],
  ["पार्वती", "Parvati"],
  ["गणेश", "Ganesh"],
  ["गणपति", "Ganpati"],
  ["कार्तिकेय", "Kartikeya"],
  ["विष्णु", "Vishnu"],
  ["नारायण", "Narayan"],
  ["ब्रह्मा", "Brahma"],
  ["लक्ष्मी", "Lakshmi"],
  ["सरस्वती", "Saraswati"],
  ["दुर्गा", "Durga"],
  ["मां काली", "Maa Kali"],
  ["माँ काली", "Maa Kali"],
  ["काली माता", "Kali Mata"],
  ["महाकाली", "Mahakali"],
  ["भैरव", "Bhairav"],
  ["शनिदेव", "Shani Dev"],
  ["शनि देव", "Shani Dev"],
  ["सूर्यदेव", "Surya Dev"],
  ["सूर्य देव", "Surya Dev"],
  ["इंद्र", "Indra"],
  ["नारद", "Narad"],
  ["यमराज", "Yamraj"],
  ["कुबेर", "Kuber"],
  ["विश्वकर्मा", "Vishwakarma"],
  ["संतोषी माता", "Santoshi Mata"],
  ["वैष्णो देवी", "Vaishno Devi"],
  ["शिकारी देवी", "Shikari Devi"],
  ["जगन्नाथ", "Jagannath"],
  ["बालाजी", "Balaji"],
  ["रावण", "Ravan"],
  ["गंगा", "Ganga"],
  ["यमुना", "Yamuna"],
  ["नर्मदा", "Narmada"],
  // Holy places and realms
  ["गोलोक धाम", "Golok Dham"],
  ["गोलोक", "Golok"],
  ["ब्रह्मलोक", "Brahmalok"],
  ["ब्रह्म लोक", "Brahmalok"],
  ["स्वर्गलोक", "Swarglok"],
  ["स्वर्ग लोक", "Swarglok"],
  ["नागलोक", "Naglok"],
  ["नाग लोक", "Naglok"],
  ["पाताललोक", "Patal Lok"],
  ["पाताल लोक", "Patal Lok"],
  ["शिवलोक", "Shivlok"],
  ["विष्णुलोक", "Vishnulok"],
  ["इंद्रलोक", "Indralok"],
  ["यमलोक", "Yamlok"],
  ["वैकुंठ", "Vaikuntha"],
  ["कैलाश", "Kailash"],
  ["अयोध्या", "Ayodhya"],
  ["मथुरा", "Mathura"],
  ["वृंदावन", "Vrindavan"],
  ["वृन्दावन", "Vrindavan"],
  ["द्वारका", "Dwarka"],
  ["काशी", "Kashi"],
  ["वाराणसी", "Varanasi"],
  ["हरिद्वार", "Haridwar"],
  ["ऋषिकेश", "Rishikesh"],
  ["उज्जैन", "Ujjain"],
  ["प्रयागराज", "Prayagraj"],
  ["केदारनाथ", "Kedarnath"],
  ["बद्रीनाथ", "Badrinath"],
  ["अमरनाथ", "Amarnath"],
  ["सोमनाथ", "Somnath"],
  ["महाकालेश्वर", "Mahakaleshwar"],
  ["कोणार्क", "Konark"],
  ["खजुराहो", "Khajuraho"],
  ["हम्पी", "Hampi"],
  ["मंडी जिले", "Mandi district"],
  ["मंडी जिला", "Mandi district"],
  // States
  ["हिमाचल प्रदेश", "Himachal Pradesh"],
  ["उत्तर प्रदेश", "Uttar Pradesh"],
  ["मध्य प्रदेश", "Madhya Pradesh"],
  ["आंध्र प्रदेश", "Andhra Pradesh"],
  ["उत्तराखंड", "Uttarakhand"],
  ["राजस्थान", "Rajasthan"],
  ["गुजरात", "Gujarat"],
  ["महाराष्ट्र", "Maharashtra"],
  ["कर्नाटक", "Karnataka"],
  ["तमिलनाडु", "Tamil Nadu"],
  ["केरल", "Kerala"],
  ["ओडिशा", "Odisha"],
  // Festivals and holy days
  ["एकादशी", "Ekadashi"],
  ["निर्जला", "Nirjala"],
  ["पूर्णिमा", "Purnima"],
  ["अमावस्या", "Amavasya"],
  ["प्रदोष", "Pradosh"],
  ["नवरात्रि", "Navratri"],
  ["दिवाली", "Diwali"],
  ["दीपावली", "Deepavali"],
  ["होली", "Holi"],
  ["जन्माष्टमी", "Janmashtami"],
  ["महाशिवरात्रि", "Mahashivratri"],
  ["रक्षाबंधन", "Raksha Bandhan"],
  ["करवा चौथ", "Karva Chauth"],
  ["छठ", "Chhath"],
  ["उगादी", "Ugadi"],
  ["गुड़ी पड़वा", "Gudi Padwa"],
  ["कुंभ", "Kumbh"],
  // Scriptures
  ["रामायण", "Ramayana"],
  ["महाभारत", "Mahabharata"],
  ["भगवद गीता", "Bhagavad Gita"],
  ["भगवद्गीता", "Bhagavad Gita"],
];

/** A Devanagari letter, vowel sign or joiner: what may not touch a name, so "राम" is not found inside "रामायण". Danda (।) is not one. */
const LETTER = "[\\u0900-\\u0963\\u0966-\\u097F\\u200C\\u200D]";

const ENGLISH = new Map(NAMES);

/** Every name, longest first, so the regex tries "श्रीकृष्ण" before "कृष्ण". */
const PATTERN = new RegExp(
  `(?<!${LETTER})(?:${[...ENGLISH.keys()].sort((a, b) => b.length - a.length).join("|")})(?!${LETTER})`,
  "g",
);

/** `text` with every name in the list written in English letters. */
export function romanizeNames(text: string): string {
  return text.replace(PATTERN, (name) => ENGLISH.get(name) ?? name);
}

/** The same pattern without the global flag, so testing it keeps no state between calls. */
const ANY_NAME = new RegExp(PATTERN.source);

/** Whether `text` has a name in the list. */
export function hasKnownName(text: string): boolean {
  return ANY_NAME.test(text);
}
