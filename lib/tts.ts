import { chunkParagraphs } from "./speech-text";
import { decodeEntities } from "./wordpress";

/**
 * Server voice for "लेख सुनें" / "कथा सुनें": Azure Speech, male Hindi neural voice.
 * Needs AZURE_SPEECH_KEY and AZURE_SPEECH_REGION (server-only). Audio is MP3, streamed piece by piece.
 */
const VOICE = "hi-IN-MadhurNeural";
const FORMAT = "audio-24khz-48kbitrate-mono-mp3";
/** Characters per request; Azure's REST limit is 10 minutes of audio per request, this stays well under it. */
const PIECE = 2000;

export const ttsConfigured = () => Boolean(process.env.AZURE_SPEECH_KEY && process.env.AZURE_SPEECH_REGION);

/** The article's spoken text (one paragraph per line): skips the facts box, images, captions, tables, buttons. */
export function textFromHtml(html: string): string {
  const body = html
    .replace(/<div class="hz-facts">[\s\S]*?<\/dl><\/div>/g, " ")
    .replace(/<(figure|table|button|script|style|iframe|noscript)\b[\s\S]*?<\/\1>/g, " ")
    .replace(/<\/(p|h[1-6]|li|summary|blockquote|div|dt|dd|tr)>|<br\s*\/?>/gi, "\n");
  return decodeEntities(body.replace(/<[^>]+>/g, " "))
    .split("\n")
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join("\n");
}

const xml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

async function synthesize(paragraphs: string[]): Promise<Uint8Array> {
  const ssml =
    `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="hi-IN">` +
    `<voice name="${VOICE}">${paragraphs.map(xml).join('<break time="450ms"/>')}</voice></speak>`;
  const res = await fetch(`https://${process.env.AZURE_SPEECH_REGION}.tts.speech.microsoft.com/cognitiveservices/v1`, {
    method: "POST",
    headers: {
      "Ocp-Apim-Subscription-Key": process.env.AZURE_SPEECH_KEY ?? "",
      "Content-Type": "application/ssml+xml",
      "X-Microsoft-OutputFormat": FORMAT,
      "User-Agent": "beyond-zasya",
    },
    body: ssml,
    signal: AbortSignal.timeout(60000),
  });
  if (!res.ok) throw new Error(`Azure TTS failed (${res.status})`);
  return new Uint8Array(await res.arrayBuffer());
}

/** Finished MP3s by key (kind:id:modified), so each post version is synthesized once per server process. */
const memory = new Map<string, Uint8Array>();
const MEMORY_MAX = 25;

export function cachedAudio(key: string): Uint8Array | undefined {
  return memory.get(key);
}

/**
 * MP3 stream for `title` + the article text. Pieces are requested one ahead of playback, so the first words
 * play after one request instead of after the whole article. Resolves once the first piece is ready (and
 * rejects if it fails, so the caller can answer with an error). The complete file is kept under `key`.
 */
export async function audioStream(key: string, title: string, html: string): Promise<ReadableStream<Uint8Array>> {
  const pieces = chunkParagraphs(`${title}\n${textFromHtml(html)}`, PIECE);
  if (pieces.length === 0) throw new Error("Nothing to read");
  const first = await synthesize(pieces[0]);
  const parts: Uint8Array[] = [];
  let i = 0;
  let next: Promise<Uint8Array> | null = Promise.resolve(first);
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      if (!next) {
        if (parts.length) {
          const all = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
          let at = 0;
          for (const p of parts) {
            all.set(p, at);
            at += p.length;
          }
          if (memory.size >= MEMORY_MAX) memory.delete(memory.keys().next().value as string);
          memory.set(key, all);
        }
        controller.close();
        return;
      }
      try {
        const bytes = await next;
        i += 1;
        next = i < pieces.length ? synthesize(pieces[i]) : null;
        parts.push(bytes);
        controller.enqueue(bytes);
      } catch (error) {
        controller.error(error);
      }
    },
  });
}
