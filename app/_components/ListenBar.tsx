"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { chunkParagraphs } from "@/lib/speech-text";
import { STATE_COPY } from "@/lib/state-copy";

/** Hindi speech runs at roughly this many characters a second at 1x; used until the real duration is known. */
const CHARS_PER_SEC = 13;
const RATES = [1, 1.25, 1.5, 0.75] as const;
/** Utterance size for the browser voice (long ones stall in Chrome). */
const MAX_CHUNK = 220;

const NO_SPEECH = "इस ब्राउज़र में सुनने की सुविधा नहीं है। लेख पढ़ सकते हैं।";
export const NO_VOICE = "इस डिवाइस पर हिंदी आवाज़ नहीं मिली। लेख पढ़ सकते हैं।";

const fmt = (sec: number) => {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

/** Block elements whose text is the article itself. */
const BLOCKS = "p, h2, h3, h4, li, summary, blockquote";
/** Parts of the body that are not read: the facts box, images and captions, video buttons, tables. */
const SKIP = ".hz-facts, figure, figcaption, .hz-video, table, nav, button";

/** The article's own text, one block per line; nested blocks are read once (from the innermost). */
function readableText(root: HTMLElement): string {
  const parts: string[] = [];
  root.querySelectorAll<HTMLElement>(BLOCKS).forEach((el) => {
    if (el.closest(SKIP) || el.querySelector(BLOCKS)) return;
    const t = el.textContent ?? "";
    if (t.trim()) parts.push(t);
  });
  return parts.length ? parts.join("\n") : root.innerText;
}

/** Male Hindi voices the browsers ship (Edge: Madhur, Windows: Hemant, Apple: Kunal), or any voice named "male". */
const MALE = /madhur|hemant|kunal|\bmale\b|पुरुष/i;
/** Known female Hindi voices, used only when no male one exists. */
const FEMALE = /swara|kalpana|lekha|kiyara|female/i;

/** Best browser Hindi voice: a male voice first (natural/online ones ahead). Null when there is none. */
function pickHindiVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  const hi = voices.filter((v) => v.lang.replace("_", "-").toLowerCase().startsWith("hi"));
  const score = (v: SpeechSynthesisVoice) =>
    (MALE.test(v.name) ? 10 : FEMALE.test(v.name) ? 0 : 5) + (/natural|online|google/i.test(v.name) ? 1 : 0);
  return hi.sort((a, b) => score(b) - score(a))[0] ?? null;
}

/** The voice list loads asynchronously; wait for it (up to 2s) instead of falling back to an English voice. */
function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  const synth = window.speechSynthesis;
  const now = synth.getVoices();
  if (now.length) return Promise.resolve(now);
  return new Promise((resolve) => {
    const done = () => {
      synth.removeEventListener("voiceschanged", done);
      clearTimeout(timer);
      resolve(synth.getVoices());
    };
    const timer = setTimeout(done, 2000);
    synth.addEventListener("voiceschanged", done);
  });
}

/**
 * "कथा सुनें" / "लेख सुनें" bar. Reads the element `targetId` with the browser's own Hindi voice.
 * Play/pause, progress, elapsed / estimated total time and a speed button.
 */
export function ListenBar({
  targetId,
  title,
  label = "कथा सुनें",
  available = true,
  previewUnavailable,
}: {
  targetId: string;
  title: string;
  label?: string;
  /** false when the page has no text to read: shows the muted no-audio bar. */
  available?: boolean;
  /** QA states page only (/states-preview/): start in the no-audio state with this reason, skipping the voice check. */
  previewUnavailable?: string;
}) {
  const [playing, setPlaying] = useState(false);
  const [rateIdx, setRateIdx] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  // "checking" until the browser's voices are known; "none" shows the disabled bar with `unavailable` as the reason
  const [support, setSupport] = useState<"checking" | "ok" | "none">(previewUnavailable ? "none" : "checking");
  const [unavailable, setUnavailable] = useState(previewUnavailable ?? "");
  const [barHeight, setBarHeight] = useState(0);
  const slot = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const rate = RATES[rateIdx];
  // While audio plays the bar docks to the bottom on phones (16px from the edges, above the safe area and the
  // cookie bar); pausing or reaching the end puts it back in its place (T-29848). Desktop keeps it inline: the
  // dock classes are max-md only.
  const docked = playing;

  // progress, in seconds
  const [elapsed, setElapsed] = useState(0);
  const [estimate, setEstimate] = useState(0); // seconds at 1x, from the text length

  /* ---------- browser voice ---------- */
  const chunks = useRef<string[]>([]);
  const starts = useRef<number[]>([]);
  const idx = useRef(0);
  const token = useRef(0);
  const tick = useRef<ReturnType<typeof setInterval>>(undefined);
  const voice = useRef<SpeechSynthesisVoice | null>(null);

  const load = useCallback(() => {
    if (chunks.current.length) return;
    const body = document.getElementById(targetId);
    const list = chunkParagraphs(`${title}\n${body ? readableText(body) : ""}`, MAX_CHUNK).map((p) => p.join(" "));
    let n = 0;
    starts.current = list.map((c) => {
      const at = n;
      n += c.length;
      return at;
    });
    chunks.current = list;
    setEstimate(n / CHARS_PER_SEC);
  }, [targetId, title]);

  const stopSpeech = useCallback(() => {
    token.current++;
    clearInterval(tick.current);
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  }, []);

  const speakRef = useRef<(i: number, r: number) => void>(() => {});
  const speakFrom = useCallback(
    (i: number, r: number) => {
      stopSpeech();
      const my = token.current;
      if (i >= chunks.current.length) {
        idx.current = 0;
        setElapsed(0);
        setPlaying(false);
        return;
      }
      idx.current = i;
      setElapsed(starts.current[i] / CHARS_PER_SEC);
      const u = new SpeechSynthesisUtterance(chunks.current[i]);
      u.lang = "hi-IN";
      u.rate = r;
      if (voice.current) u.voice = voice.current;
      u.onend = () => {
        if (my === token.current) speakRef.current(i + 1, r);
      };
      u.onerror = () => {
        if (my === token.current) setPlaying(false);
      };
      window.speechSynthesis.speak(u);
      const end = (starts.current[i] + chunks.current[i].length) / CHARS_PER_SEC;
      tick.current = setInterval(() => setElapsed((e) => Math.min(end, e + r / 4)), 250);
      setPlaying(true);
    },
    [stopSpeech],
  );
  useEffect(() => {
    speakRef.current = speakFrom;
  }, [speakFrom]);

  const startSpeech = useCallback(
    async (r: number) => {
      if (!("speechSynthesis" in window)) {
        setSupport("none");
        setUnavailable(NO_SPEECH);
        return;
      }
      load();
      if (!voice.current) voice.current = pickHindiVoice(await loadVoices());
      if (!voice.current) {
        setSupport("none");
        setUnavailable(NO_VOICE);
        return;
      }
      speakRef.current(idx.current, r);
    },
    [load],
  );

  useEffect(() => {
    const t = setTimeout(load, 0); // text length -> time estimate before the first play
    const tokenRef = token;
    const tickRef = tick;
    return () => {
      clearTimeout(t);
      tokenRef.current++;
      clearInterval(tickRef.current);
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, [load]);

  // Is there anything to play with? Decided once the voice list is known (it loads asynchronously).
  useEffect(() => {
    if (previewUnavailable) return;
    let live = true;
    const check = async (): Promise<{ voice: SpeechSynthesisVoice | null; error: string }> => {
      if (!("speechSynthesis" in window)) return { voice: null, error: NO_SPEECH };
      const v = pickHindiVoice(await loadVoices());
      return { voice: v, error: v ? "" : NO_VOICE };
    };
    void check().then((r) => {
      if (!live) return;
      if (r.voice) {
        voice.current = r.voice;
        setSupport("ok");
      } else {
        setSupport("none");
        setUnavailable(r.error);
      }
    });
    return () => {
      live = false;
    };
  }, [previewUnavailable]);

  // Keep the inline spot's height while the bar is fixed, and leave room under the page so it covers nothing.
  useEffect(() => {
    if (bar.current && !docked) setBarHeight(bar.current.offsetHeight);
  }, [docked, support]);
  useEffect(() => {
    if (!docked) return;
    const mq = window.matchMedia("(max-width: 767.98px)");
    const apply = () => {
      document.body.style.paddingBottom = mq.matches ? `calc(${barHeight + 32}px + env(safe-area-inset-bottom))` : "";
    };
    apply();
    mq.addEventListener("change", apply);
    return () => {
      mq.removeEventListener("change", apply);
      document.body.style.paddingBottom = "";
    };
  }, [docked, barHeight]);

  /* ---------- controls ---------- */
  const toggle = () => {
    setNotice(null);
    if (playing) {
      stopSpeech();
      setElapsed((starts.current[idx.current] ?? 0) / CHARS_PER_SEC);
      setPlaying(false);
    } else {
      void startSpeech(rate);
    }
  };

  const cycleRate = () => {
    const next = (rateIdx + 1) % RATES.length;
    setRateIdx(next);
    if (playing) speakFrom(idx.current, RATES[next]);
  };

  const total = estimate;
  const shownTotal = total / rate;
  const shownElapsed = elapsed / rate;
  const pct = total ? Math.min(100, (elapsed / total) * 100) : 0;

  if (!available || support === "none") {
    // No audio on this browser / device: a muted bar that says why, instead of a play button that fails.
    return (
      <div
        className="mt-2 flex items-center gap-3.5 rounded-[32px] border border-hz-rule bg-hz-band py-2.5 pl-2.5 pr-4 text-hz-body"
        data-state="unavailable"
      >
        <button
          type="button"
          aria-disabled="true"
          aria-describedby={`${targetId}-listen-note`}
          aria-label={`${label}: उपलब्ध नहीं`}
          onClick={(e) => e.preventDefault()}
          className="flex size-12 shrink-0 cursor-not-allowed items-center justify-center rounded-full bg-hz-rule"
        >
          <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="#8a7a6a">
            <path d="M8 5v14l11-7z" />
          </svg>
        </button>
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="text-[15px] font-bold text-hz-caption">{STATE_COPY.hi.audioUnavailable}</span>
          <span id={`${targetId}-listen-note`} role="status" className="text-sm leading-snug text-hz-body">
            {available ? unavailable : STATE_COPY.hi.audioNoText}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div ref={slot} className="mt-2" style={docked && barHeight ? { minHeight: barHeight } : undefined}>
      <div
        ref={bar}
        className={`flex items-center gap-3.5 rounded-[32px] bg-bz-brown py-2.5 pl-2.5 pr-3.5 text-hz-page ${
          docked
            ? "max-md:fixed max-md:inset-x-4 max-md:bottom-[calc(16px+var(--bz-cookie-bar-h,env(safe-area-inset-bottom)))] max-md:z-40 max-md:shadow-[0_10px_28px_-6px_rgba(43,26,14,0.55)] motion-safe:max-md:animate-[hz-dock-in_220ms_var(--ease-out-strong)]"
            : ""
        }`}
      >
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? "रोकें" : label}
          aria-pressed={playing}
          className="flex size-12 shrink-0 items-center justify-center rounded-full bg-bz-saffron active:scale-[0.97] motion-safe:transition-transform motion-safe:duration-150 motion-safe:ease-out-strong"
        >
          {playing ? (
            <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="#2B1A0E">
              <path d="M7 5h4v14H7zM13 5h4v14h-4z" />
            </svg>
          ) : (
            <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="#2B1A0E">
              <path d="M8 5v14l11-7z" />
            </svg>
          )}
        </button>
        <div className="flex min-w-0 flex-auto flex-col gap-1.5">
          <span className="truncate text-[15px] font-bold" role="status">
            {notice ?? label}
          </span>
          <div
            role="progressbar"
            aria-label="ऑडियो प्रगति"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(pct)}
            className="h-1 overflow-hidden rounded-xl bg-[#7a5a3e]"
          >
            <div className="h-1 rounded-xl bg-bz-saffron" style={{ width: `${pct}%` }} />
          </div>
        </div>
        <span className="shrink-0 text-sm tabular-nums text-hz-cream-text">
          {fmt(shownElapsed)} / {total ? fmt(shownTotal) : "–:––"}
        </span>
        <button
          type="button"
          onClick={cycleRate}
          // Starts with the text on the button, so voice control finds it ("1x").
          aria-label={`${rate}x, गति बदलें`}
          className="h-11 min-w-11 shrink-0 rounded-[22px] border border-[#a98b6b] bg-transparent px-2.5 text-sm font-bold text-hz-page active:scale-[0.97] motion-safe:transition-transform motion-safe:duration-150"
        >
          {rate}x
        </button>
      </div>
    </div>
  );
}
