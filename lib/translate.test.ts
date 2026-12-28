import assert from "node:assert/strict";
import { afterEach, beforeEach, test, type TestContext } from "node:test";
import { TRANSLATION_ENGINE, toBatches, translateTexts, separateSentences } from "./translate.ts";

const ACCOUNT = "acct123";
const TOKEN = "secret-token-456";
const NO_WAIT = { retryDelaysMs: [0, 0] };
let saved: { account?: string; token?: string };

beforeEach(() => {
  saved = { account: process.env.CLOUDFLARE_ACCOUNT_ID, token: process.env.CLOUDFLARE_AI_TOKEN };
  process.env.CLOUDFLARE_ACCOUNT_ID = ACCOUNT;
  process.env.CLOUDFLARE_AI_TOKEN = TOKEN;
});
afterEach(() => {
  for (const [name, value] of [["CLOUDFLARE_ACCOUNT_ID", saved.account], ["CLOUDFLARE_AI_TOKEN", saved.token]] as const) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
});

type Call = { url: string; headers: Record<string, string>; body: { text: string; source_lang: string; target_lang: string } };

/** Mocks fetch with Cloudflare's answer shape; `answer` gets the request's text and the call number (from 0). */
function mockCloudflare(t: TestContext, answer: (text: string, call: number) => Response | Error) {
  const calls: Call[] = [];
  t.mock.method(globalThis, "fetch", async (input: string | URL | Request, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body)) as Call["body"];
    calls.push({ url: String(input), headers: init?.headers as Record<string, string>, body });
    const response = answer(body.text, calls.length - 1);
    if (response instanceof Error) throw response;
    return response;
  });
  return calls;
}

/** A model that keeps paragraph breaks: every paragraph of the request comes back as "EN:<paragraph>". */
const translated = (text: string) => text.split("\n\n").map((part) => `EN:${part}`).join("\n\n");
const ok = (text: string) => Response.json({ success: true, result: { translated_text: translated(text) } });

test("sends short texts together in one request: model url, hi to en, the token in a header and not in the URL", async (t) => {
  const calls = mockCloudflare(t, ok);
  const out = await translateTexts(["नमस्ते", "धन्यवाद"], NO_WAIT);
  assert.deepEqual(out, ["EN:नमस्ते", "EN:धन्यवाद"]);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, `https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/ai/run/@cf/meta/m2m100-1.2b`);
  assert.deepEqual(calls[0].body, { text: "नमस्ते\n\nधन्यवाद", source_lang: "hi", target_lang: "en" });
  assert.equal(calls[0].headers.Authorization, `Bearer ${TOKEN}`);
  assert.ok(!calls[0].url.includes(TOKEN));
  assert.match(TRANSLATION_ENGINE, /m2m100/);
});

test("results keep the order of the texts, whatever order the answers come back in", async (t) => {
  const texts = Array.from({ length: 12 }, (_, i) => `${i} ${"क".repeat(1000)}`);
  t.mock.method(globalThis, "fetch", async (_input: unknown, init?: RequestInit) => {
    const { text } = JSON.parse(String(init?.body)) as { text: string };
    await new Promise((resolve) => setTimeout(resolve, 12 - Number.parseInt(text, 10)));
    return ok(text);
  });
  assert.deepEqual(await translateTexts(texts, NO_WAIT), texts.map((text) => `EN:${text}`));
});

test("at most four requests run at the same time", async (t) => {
  let running = 0;
  let peak = 0;
  t.mock.method(globalThis, "fetch", async (_input: unknown, init?: RequestInit) => {
    running += 1;
    peak = Math.max(peak, running);
    await new Promise((resolve) => setTimeout(resolve, 5));
    running -= 1;
    return ok(String(JSON.parse(String(init?.body)).text));
  });
  await translateTexts(Array.from({ length: 20 }, (_, i) => `t${i} ${"क".repeat(1000)}`), NO_WAIT);
  assert.equal(peak, 4);
});

test("blank texts and texts with no Hindi letter are not sent and come back as they are", async (t) => {
  const calls = mockCloudflare(t, ok);
  assert.deepEqual(await translateTexts(["अ", "  ", "3,359 –", "ब", ""], NO_WAIT), ["EN:अ", "  ", "3,359 –", "EN:ब", ""]);
  assert.deepEqual(calls.map((call) => call.body.text), ["अ\n\nब"]);
  assert.deepEqual(await translateTexts([], NO_WAIT), []);
});

test("429 and 5xx are retried, twice, and then succeed", async (t) => {
  const calls = mockCloudflare(t, (text, call) => (call === 0 ? new Response("slow down", { status: 429 }) : call === 1 ? new Response("boom", { status: 503 }) : ok(text)));
  assert.deepEqual(await translateTexts(["अ"], NO_WAIT), ["EN:अ"]);
  assert.equal(calls.length, 3);
});

test("a network error is retried", async (t) => {
  const calls = mockCloudflare(t, (text, call) => (call === 0 ? new TypeError("fetch failed") : ok(text)));
  assert.deepEqual(await translateTexts(["अ"], NO_WAIT), ["EN:अ"]);
  assert.equal(calls.length, 2);
});

test("gives up after the second retry and rejects", async (t) => {
  const calls = mockCloudflare(t, () => new Response("down", { status: 500 }));
  await assert.rejects(translateTexts(["अ"], NO_WAIT), /unavailable/);
  assert.equal(calls.length, 3);
});

test("other statuses are not retried", async (t) => {
  for (const status of [400, 401, 403, 404]) {
    t.mock.restoreAll();
    const calls = mockCloudflare(t, () => new Response("no", { status }));
    await assert.rejects(translateTexts(["अ"], NO_WAIT), new RegExp(String(status)));
    assert.equal(calls.length, 1);
  }
});

test("a text the model leaves untranslated is kept as it is, never an empty string", async (t) => {
  for (const blank of ["", "  "]) {
    t.mock.restoreAll();
    mockCloudflare(t, () => Response.json({ success: true, result: { translated_text: blank } }));
    assert.deepEqual(await translateTexts(["अ", "ब"], NO_WAIT), ["अ", "ब"]);
  }
});

test("success false and a malformed body reject", async (t) => {
  for (const response of [
    () => Response.json({ success: false, errors: [{ message: "bad" }] }),
    () => Response.json({ success: true, result: {} }),
    () => Response.json({ success: true }),
    () => Response.json({ result: { translated_text: "no success flag" } }),
    () => new Response("not json", { status: 200 }),
  ]) {
    t.mock.restoreAll();
    mockCloudflare(t, response);
    await assert.rejects(translateTexts(["अ", "ब"], NO_WAIT));
  }
});

test("one failing text rejects the whole call: the result is never partial", async (t) => {
  mockCloudflare(t, (text) => (text.includes("ब") ? new Response("no", { status: 400 }) : ok(text)));
  await assert.rejects(translateTexts(["अ", "ब", "स"], NO_WAIT));
});

test("an answer that doesn't split back into its texts is sent again one text at a time", async (t) => {
  const calls = mockCloudflare(t, (text) => Response.json({ success: true, result: { translated_text: `EN:${text.replace(/\n\n/g, " ")}` } }));
  assert.deepEqual(await translateTexts(["अ", "ब", "स"], NO_WAIT), ["EN:अ", "EN:ब", "EN:स"]);
  assert.deepEqual(calls.map((call) => call.body.text), ["अ\n\nब\n\nस", "अ", "ब", "स"]);
});

test("the model's spacing around the break doesn't matter", async (t) => {
  mockCloudflare(t, () => Response.json({ success: true, result: { translated_text: "EN:अ \n \nEN:ब" } }));
  assert.deepEqual(await translateTexts(["अ", "ब"], NO_WAIT), ["EN:अ", "EN:ब"]);
});

test("batches stay under 1500 characters; a text with a line break or a long one goes alone", () => {
  const short = "क".repeat(700);
  assert.deepEqual(toBatches([short, short, short], [0, 1, 2]), [[0, 1], [2]]);
  assert.deepEqual(toBatches(["अ", "line\nbreak", "ब"], [0, 1, 2]), [[1], [0, 2]]);
  assert.deepEqual(toBatches(["अ", "क".repeat(1600), "ब"], [0, 1, 2]), [[1], [0, 2]]);
  assert.deepEqual(toBatches(["अ", " ", "ब"], [0, 2]), [[0, 2]]);
  assert.deepEqual(toBatches([], []), []);
});

test("an error never carries the token", async (t) => {
  for (const response of [() => new Response(`denied ${TOKEN}`, { status: 403 }), () => new Response("down", { status: 500 }), () => new TypeError("fetch failed")]) {
    t.mock.restoreAll();
    mockCloudflare(t, response);
    await assert.rejects(translateTexts(["अ"], NO_WAIT), (error: Error) => !error.message.includes(TOKEN));
  }
});

test("a missing account id or token rejects and nothing is sent", async (t) => {
  const calls = mockCloudflare(t, ok);
  delete process.env.CLOUDFLARE_AI_TOKEN;
  await assert.rejects(translateTexts(["अ"], NO_WAIT), /CLOUDFLARE_AI_TOKEN/);
  process.env.CLOUDFLARE_AI_TOKEN = TOKEN;
  delete process.env.CLOUDFLARE_ACCOUNT_ID;
  await assert.rejects(translateTexts(["अ"], NO_WAIT), /CLOUDFLARE_ACCOUNT_ID/);
  assert.equal(calls.length, 0);
});

test("a space goes between sentences the model glued together, and nothing else changes", () => {
  assert.equal(separateSentences("a living civilization.Here's why. Really?Yes!\u201CNo"), "a living civilization. Here's why. Really? Yes! \u201CNo");
  assert.equal(separateSentences("Made in the U.S.A today, e.g. like this, v1.5 and www.site.com"), "Made in the U.S.A today, e.g. like this, v1.5 and www.site.com");
});

test("the translation is returned with its sentences separated", async (t) => {
  mockCloudflare(t, () => Response.json({ success: true, result: { translated_text: "One.Two" } }));
  assert.deepEqual(await translateTexts(["अ"], NO_WAIT), ["One. Two"]);
});

test("known names go to the model in English letters, and a text that is only a name isn't sent", async (t) => {
  const calls = mockCloudflare(t, ok);
  assert.deepEqual(await translateTexts(["गोलोक धाम कैसा है?", "गोलोक धाम"], NO_WAIT), ["EN:Golok Dham कैसा है?", "Golok Dham"]);
  assert.deepEqual(calls.map((call) => call.body.text), ["Golok Dham कैसा है?"]);
});
