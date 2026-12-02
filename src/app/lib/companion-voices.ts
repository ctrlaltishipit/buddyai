/**
 * Sample replies for the landing page's "Pick your buddy" preview.
 *
 * Every reply here is copied word for word from that companion's voice in
 * backend/app/reflector.py (_VOICES), so the preview shows what the app
 * really says. backend/tests/test_reflector.py checks that each one still
 * exists in the right pool: change them there first, then here.
 *
 * The exchange follows the real turn order: the first reply validates, the
 * second (after one back and forth) asks.
 */
import type { CompanionId } from "./types";

export interface VoiceSample {
  /** Shown first, from the person. */
  first: string;
  /** The companion's validate line. */
  validate: string;
  /** Shown second, from the person. */
  second: string;
  /** The companion's question. */
  ask: string;
}

export const SAMPLE_FIRST = "Work has been a lot this week.";
export const SAMPLE_SECOND = "I keep going over it at night.";

export const VOICE_SAMPLES: Record<CompanionId, VoiceSample> = {
  sage: {
    first: SAMPLE_FIRST,
    validate: "That's a lot to sit with. Your feelings about it are valid.",
    second: SAMPLE_SECOND,
    ask: "If this feeling could speak, what do you think it would want you to know?",
  },
  sol: {
    first: SAMPLE_FIRST,
    validate: "I'm glad you brought this here. It sounds like it's been sitting with you.",
    second: SAMPLE_SECOND,
    ask: "What did you handle today that you're not giving yourself credit for?",
  },
  ember: {
    first: SAMPLE_FIRST,
    validate: "That's a lot. You've been carrying it, and you're still going.",
    second: SAMPLE_SECOND,
    ask: "What's the part of this that's actually in your hands?",
  },
};

/** Per-companion visual cue on the landing page: an accent and a morph pace. */
export const COMPANION_CUE: Record<CompanionId, { accent: string; speed: number; pace: string }> = {
  sage: { accent: "#FFD23F", speed: 0.7, pace: "Slow and still" },
  sol: { accent: "#FF9A3D", speed: 1, pace: "Warm and steady" },
  ember: { accent: "#F24E1E", speed: 1.4, pace: "Quick and bright" },
};
