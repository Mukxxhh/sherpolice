"use client";

import { useCallback, useState } from "react";

/** Telugu → Hindi → English TTS fallback chain via Web Speech API. */

export function useVoice() {
  const [speaking, setSpeaking] = useState(false);

  const speak = useCallback((text: string, _lang = "te-IN") => {
    if (typeof window === "undefined") return;
    const synth = window.speechSynthesis;
    if (!synth) return;

    setSpeaking(true);
    synth.cancel();

    const voices = synth.getVoices();
    const te = voices.find((v) => v.lang.startsWith("te"));
    const hi = voices.find((v) => v.lang.startsWith("hi"));
    const en = voices.find((v) => v.lang.startsWith("en-IN") || v.lang.startsWith("en"));
    const candidates = [te, hi, en, voices[0] ?? null].filter(Boolean) as SpeechSynthesisVoice[];

    function trySpeak(idx: number): void {
      // All candidates exhausted — silent fallback
      if (idx >= candidates.length) { setSpeaking(false); return; }

      const utter = new SpeechSynthesisUtterance(text);
      utter.voice = candidates[idx];
      utter.lang = candidates[idx].lang;
      utter.onend = () => setSpeaking(false);
      utter.onerror = () => trySpeak(idx + 1); // try next voice on error
      synth.speak(utter);
    }

    // If no voices loaded yet (async), fallback to default lang
    if (candidates.length === 0) {
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = _lang;
      utter.onend = () => setSpeaking(false);
      utter.onerror = () => setSpeaking(false);
      synth.speak(utter);
      return;
    }

    trySpeak(0);
  }, []);

  const stop = useCallback(() => {
    if (typeof window !== "undefined") window.speechSynthesis?.cancel();
    setSpeaking(false);
  }, []);

  return { speak, stop, speaking };
}
