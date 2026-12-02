/**
 * Landing: the dark marketing page for buddy.ai.
 *
 * Visual spec: design/buddy-redesign.reference.html → SCREEN: LANDING.
 * This page makes no API calls. The emotion-map chart is a static,
 * illustrative SVG; the real chart lives in the app.
 *
 * Reading order (one H1, an H2 per section, H3 for each buddy, step and card):
 *   1. Hero             Someone to talk to, day or night. Pick your buddy.
 *   2. Pick your buddy  Sage, Sol, Ember, each with a real sample exchange
 *   3. Why buddy        three reasons, then the sourced figures
 *   4. How it works     three steps
 *   5. Inside the app   the emotion map and the privacy promises
 *   6. Early access     carries the picked buddy into sign-up (?buddy=<id>),
 *                       then the care line and footer (SiteFooter)
 *
 * The picked buddy is shared by the hero, the picker and the early-access
 * block. Sample replies are quoted from the app's real voices
 * (lib/companion-voices.ts, checked by backend/tests/test_reflector.py).
 * Every line of copy describes something the built app already does.
 */
import { useEffect, useState, type CSSProperties } from "react";
import { Link, useLocation } from "react-router";
import { ArrowRight, Check, Lock, Moon, Waves, type LucideIcon } from "lucide-react";
import { BuddyBlob } from "../components/BuddyBlob";
import { GuidedTour } from "../components/GuidedTour";
import { LoopVideo } from "../components/LoopVideo";
import { SiteFooter } from "../components/SiteFooter";
import { SiteNav } from "../components/SiteNav";
import { COMPANIONS, companionById } from "../lib/constants";
import { COMPANION_CUE, VOICE_SAMPLES } from "../lib/companion-voices";
import { LANDING_TOUR, useTour } from "../lib/tours";
import type { CompanionId } from "../lib/types";

// ---------- Palette (mirrors @theme tokens; used for inline one-offs) ----------

const MINT = "#FFD23F";
const IRIS = "#FF7A1A";
const LILAC = "#F24E1E";
const FOG = "#B9B1A3";
const DIM = "#7D766B";
const NIGHT_3 = "#16130F";

// ---------- Copy ----------

const GALLUP_INDIA =
  "https://www.gallup.com/workplace/705650/state-of-the-global-workplace-india-country-level-data.aspx";

interface Stat {
  figure: string;
  /** Long figures ("12 a.m. to 6 a.m.") render a size down so they fit one line. */
  compact?: boolean;
  line: string;
  /** Linked publisher text, then the plain-text sample note after it. */
  source: string;
  note: string;
  href: string;
}

/* Figures describe the world, never a result of buddy. Wording rules: say
   "employees in India" for both Gallup figures, never call the 36% rising,
   and never say a person's mood drops at night (one report per person). */
const STATS: Stat[] = [
  {
    figure: "36%",
    line: "of employees in India felt sadness for a lot of the previous day. The world average is 23%.",
    source: "Gallup, State of the Global Workplace 2026, India data",
    note: "(three-year average to 2025)",
    href: GALLUP_INDIA,
  },
  {
    figure: "28%",
    line: "of employees in India felt lonely for a lot of the previous day, against 22% worldwide.",
    source: "Gallup, State of the Global Workplace 2026, India data",
    note: "(2025)",
    href: GALLUP_INDIA,
  },
  {
    figure: "12 a.m. to 6 a.m.",
    compact: true,
    line: "In a study of nearly half a million people, the lowest moods were logged in these hours, when the people you'd call are asleep.",
    source: "Mendoza et al., PLOS Digital Health, Sep 2026",
    note: "(468,092 people, one mood report each)",
    href: "https://doi.org/10.1371/journal.pdig.0001754",
  },
];

/* Second row. The 42% and the 28% above come from different surveys that asked
   different questions, so they stay in separate tiles and are never joined. */
const STATS_MORE: Stat[] = [
  {
    figure: "42%",
    line: "of employees say they feel lonely at work, in Gartner research. Gartner does not name the countries.",
    source: "Gartner, HR Symposium/Xpo Day 2 highlights, Oct 2026",
    note: "(countries not stated)",
    href: "https://www.gartner.com/en/newsroom/press-releases/2026-10-27-gartner-hr-symposium-xpo-orlando-day-2-highlights",
  },
  {
    figure: "24%",
    line: "of the Gen Z professionals Deloitte surveyed in India say they feel stressed all or most of the time.",
    source: "Deloitte, 2026 Gen Z and Millennial Survey, India profile, May 2026",
    note: "(506 Gen Z respondents in India)",
    href: "https://www.deloitte.com/content/dam/assets-zone1/in/en/docs/campaigns/2026/in-2026-genz-millennial-survey-country-report-india.pdf",
  },
];

const TELE_MANAS_COUNT_SOURCE =
  "https://www.pib.gov.in/PressReleseDetailm.aspx?PRID=2321522&reg=48&lang=2";

interface WhyCard {
  Icon: LucideIcon;
  color: string;
  bg: string;
  tint: string;
  title: string;
  body: string;
}

const WHY_CARDS: WhyCard[] = [
  {
    Icon: Moon,
    color: MINT,
    bg: "rgba(255,210,63,.12)",
    tint: "rgba(255,210,63,.4)",
    title: "There when there's no one else",
    body: "It's late, the day is still sitting on your chest, and the people you'd call are asleep. Your buddy is up. It listens and asks, and never tells you what to do.",
  },
  {
    Icon: Lock,
    color: IRIS,
    bg: "rgba(255,122,26,.14)",
    tint: "rgba(255,122,26,.45)",
    title: "Private to you, always",
    body: "Your entries are private to your account. No one else will read it. The chat is never saved, and you can export or delete everything any time.",
  },
  {
    Icon: Waves,
    color: LILAC,
    bg: "rgba(242,78,30,.14)",
    tint: "rgba(242,78,30,.45)",
    title: "See how you've been",
    body: "The feelings you keep become threads on a map, read back in plain words. You can tell one bad night from a bad month.",
  },
];

const HOW = [
  {
    n: "01",
    color: MINT,
    title: "Say what's going on",
    body: "Tap how you feel, or write it however it comes out. Half a sentence counts.",
  },
  {
    n: "02",
    color: IRIS,
    title: "buddy listens",
    body: "Your buddy listens and asks. It never diagnoses, never tells you what to do, and the chat is never saved.",
  },
  {
    n: "03",
    color: LILAC,
    title: "Watch it add up",
    body: "buddy suggests the feelings it hears, and you keep the ones that fit. Each becomes a thread on your map.",
  },
] as const;

/** The journal in motion: write, buddy notices and asks, you decide. */
const JOURNAL_CLIP = "/media/journal-flow";
const JOURNAL_CLIP_LABEL =
  "A short clip of the buddy journal: someone writes that they're tired and still worried about Friday, buddy notices anxiety and tiredness and asks if that fits, and they tick the feelings to keep.";

const LEGEND = [
  { label: "Joy", color: MINT },
  { label: "Anxiety", color: IRIS },
  { label: "Gratitude", color: LILAC },
] as const;

const PRIVACY = [
  "Private to your account. No one else will read it.",
  "Nothing is analysed until you say yes.",
  "The chat with your buddy is never saved.",
  "buddy is not a therapist, and it never pretends to be a person.",
] as const;

// ---------- Helpers ----------

function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(
    () => typeof window !== "undefined" && window.matchMedia(query).matches,
  );
  useEffect(() => {
    const mql = window.matchMedia(query);
    const onChange = () => setMatches(mql.matches);
    onChange();
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, [query]);
  return matches;
}

const fadeUp = (delay: number): CSSProperties => ({ animationDelay: `${delay}s` });

const signupFor = (id: CompanionId) => `/signup?buddy=${id}`;

/* Landing-only rules that need media queries / hover states (globals.css is
   shared). Everything is prefixed `lp-`. */
const LANDING_CSS = `
.lp { overflow-x: clip; }
.lp-anchor { scroll-margin-top: 76px; }
.lp-sec { padding: 0 24px 96px; }
.lp-hero { position: relative; padding: 56px 24px 88px; text-align: center; }
.lp-h2 { margin: 0 0 16px; font-size: clamp(30px, 4vw, 44px); line-height: 1.1; }
.lp-lede { margin: 0 0 44px; max-width: 620px; font-size: 16.5px; line-height: 1.65; color: ${FOG}; }
.lp-card:hover { border-color: var(--tint, rgba(255,255,255,.09)); }

/* Hero picker chips */
.lp-chips { display: flex; justify-content: center; flex-wrap: wrap; gap: 10px; margin: 0; padding: 0; list-style: none; }
.lp-chip { display: inline-flex; align-items: center; gap: 10px; min-height: 48px; padding: 6px 18px 6px 8px; border-radius: 999px;
  border: 1px solid rgba(255,255,255,.12); background: rgba(255,255,255,.04); color: #F7F3EA; font: 600 15px var(--font-sans);
  cursor: pointer; transition: border-color .2s ease, background .2s ease, transform .2s ease; }
.lp-chip:hover { border-color: var(--accent); }
.lp-chip[aria-pressed="true"] { border-color: var(--accent); background: color-mix(in oklab, var(--accent) 14%, transparent); }
.lp-chip:focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }

/* Pick your buddy */
.lp-pick-grid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr); gap: 28px; align-items: stretch; }
.lp-pick-list { display: grid; gap: 14px; margin: 0; padding: 0; list-style: none; }
.lp-pick { position: relative; display: flex; align-items: center; gap: 18px; padding: 18px 22px;
  border-radius: 20px; border: 1px solid rgba(255,255,255,.08); background: rgba(255,255,255,.03);
  transition: border-color .2s ease, background .2s ease, box-shadow .2s ease; }
.lp-pick:hover { border-color: color-mix(in oklab, var(--accent) 55%, transparent); }
.lp-pick[data-on="true"] { border-color: var(--accent); background: color-mix(in oklab, var(--accent) 9%, rgba(255,255,255,.02));
  box-shadow: 0 0 0 1px var(--accent), 0 16px 40px -18px color-mix(in oklab, var(--accent) 60%, transparent); }
/* One button covers the whole card, so the heading stays a real heading. */
.lp-pick-hit { position: absolute; inset: 0; border: 0; border-radius: 20px; background: transparent; cursor: pointer; }
.lp-pick-hit:focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }
.lp-pick-mark { margin-left: auto; width: 26px; height: 26px; border-radius: 999px; display: grid; place-items: center; flex: none;
  border: 1.5px solid rgba(255,255,255,.18); color: #1A1206; transition: all .2s ease; }
.lp-pick[data-on="true"] .lp-pick-mark { background: var(--accent); border-color: var(--accent); }
.lp-preview { position: relative; display: flex; flex-direction: column; gap: 12px; padding: 26px; border-radius: 24px; overflow: hidden; }
.lp-bubble { max-width: 88%; padding: 12px 16px; border-radius: 18px; font-size: 14.5px; line-height: 1.6; animation: fade-up .35s ease both; }
.lp-bubble-me { align-self: flex-end; background: #F7F3EA; color: #141210; border-bottom-right-radius: 6px; }
.lp-bubble-buddy { align-self: flex-start; background: rgba(255,255,255,.05); color: #F7F3EA; font-style: italic;
  border: 1px solid rgba(255,255,255,.08); border-left: 3px solid var(--accent); border-top-left-radius: 6px; }

.lp-why-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 22px; }
.lp-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 22px; margin: 0; padding: 0; list-style: none; }
.lp-stats-2 { grid-template-columns: repeat(2, 1fr); margin-top: 22px; }
.lp-source { margin: 14px 0 0; font-size: 12.5px; line-height: 1.5; color: ${FOG}; }
.lp-source a, .lp-care a { color: inherit; text-decoration: underline; text-underline-offset: 2px; }
.lp-source a:hover, .lp-care a:hover { color: #F7F3EA; }
.lp-how-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 28px; }
.lp-clip { margin: 56px auto 0; max-width: 880px; }
.lp-clip-frame { border-radius: 24px; overflow: hidden; border: 1px solid rgba(255,255,255,.09);
  box-shadow: 0 30px 80px -30px rgba(255,122,26,.35), 0 12px 40px rgba(0,0,0,.45); background: #0A0908; }
.lp-map-grid { display: grid; grid-template-columns: 1fr 1.15fr; gap: 56px; align-items: center; }
.lp-privacy { display: grid; grid-template-columns: auto 1fr; gap: 44px; align-items: center; padding: 52px; margin-top: 72px; }
.lp-privacy-list { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 28px; }
.lp-cta-panel { padding: 64px 40px; }

@media (max-width: 960px) {
  .lp-pick-grid, .lp-map-grid { grid-template-columns: 1fr; gap: 28px; }
  .lp-why-grid { grid-template-columns: 1fr; }
}
@media (max-width: 899px) {
  .lp-how-grid { grid-template-columns: 1fr; row-gap: 34px; }
  .lp-how-line { display: none; }
}
@media (max-width: 720px) {
  .lp-sec { padding-bottom: 72px; }
  .lp-clip { margin-top: 40px; }
  .lp-clip-frame { border-radius: 16px; }
  .lp-hero { padding: 36px 20px 64px; }
  .lp-stats, .lp-stats-2 { grid-template-columns: 1fr; }
  /* Phone tap targets: source and helpline links get a 44px tall hit area. */
  .lp-source { margin-top: 2px; }
  .lp-source a, .lp-care a { display: inline-flex; align-items: center; min-height: 44px; }
  .lp-privacy { grid-template-columns: 1fr; gap: 26px; padding: 34px 24px; margin-top: 56px; }
  .lp-privacy-list { grid-template-columns: 1fr; }
  .lp-preview { padding: 20px; }
  .lp-cta-panel { padding: 48px 22px; }
}
`;

// ---------- Screen ----------

export function Landing() {
  const small = useMediaQuery("(max-width: 640px)");
  const location = useLocation();
  const [picked, setPicked] = useState<CompanionId>("sage");
  const buddy = companionById(picked);
  const cue = COMPANION_CUE[picked];
  // First visit: walk newcomers through the page. Someone arriving at a deep
  // link like /#privacy came for one thing, so leave them to it.
  const tour = useTour("landing", { delayMs: 1400, when: !location.hash });

  // Deep links like /#buddies: the page mounts after the session hydrates, so
  // the browser's own fragment jump has nothing to land on. Do it ourselves.
  useEffect(() => {
    const id = location.hash.replace(/^#/, "");
    if (!id) return;
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ block: "start" });
    // Run once on mount only; later anchor clicks are handled natively.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="surface-dark lp">
      <style>{LANDING_CSS}</style>

      <SiteNav home signupTo={signupFor(picked)} />

      <main>
        {/* ---------- 1. Hero ---------- */}
        <section className="lp-hero" aria-labelledby="hero-title">
          <div
            className="glow glow-mint"
            aria-hidden="true"
            style={{ top: -180, left: "8%", width: 560, height: 560, animation: "drift-1 26s ease-in-out infinite" }}
          />
          <div
            className="glow glow-lilac"
            aria-hidden="true"
            style={{ top: 60, right: "4%", width: 640, height: 640, filter: "blur(80px)", animation: "drift-2 32s ease-in-out infinite" }}
          />

          <div className="relative mx-auto max-w-[900px]" data-tour="hero">
            <div className="anim-fade-up flex justify-center" style={fadeUp(0)}>
              <BuddyBlob
                size={small ? 196 : 260}
                colors={buddy.colors}
                speed={cue.speed}
                float
                aria-label={`${buddy.name}, your buddy`}
              />
            </div>
            <h1
              id="hero-title"
              className="h-display anim-fade-up text-balance"
              style={{
                ...fadeUp(0.12),
                margin: "26px auto 0",
                maxWidth: 820,
                fontSize: "clamp(42px, 6.4vw, 74px)",
                lineHeight: 1.04,
                letterSpacing: "-0.03em",
              }}
            >
              Someone to talk to, <span className="text-gradient">day or night</span>.
            </h1>
            <p
              className="anim-fade-up text-pretty text-fog"
              style={{ ...fadeUp(0.2), margin: "18px auto 0", maxWidth: 600, fontSize: 17.5, lineHeight: 1.6 }}
            >
              A private AI companion and journal. Say what's on your mind, in one tap or a few lines, and see
              how your weeks add up.
            </p>

            <div className="anim-fade-up" style={{ ...fadeUp(0.28), marginTop: 30 }}>
              <p className="eyebrow text-mint" style={{ margin: "0 0 12px", fontSize: 12, letterSpacing: ".28em" }}>
                <a href="#buddies" style={{ color: "inherit", textDecoration: "none" }}>
                  PICK YOUR BUDDY
                </a>
              </p>
              <ul className="lp-chips" role="list" aria-label="Pick your buddy">
                {COMPANIONS.map((c) => (
                  <li key={c.id}>
                    <button
                      type="button"
                      className="lp-chip"
                      aria-pressed={picked === c.id}
                      onClick={() => setPicked(c.id)}
                      style={{ "--accent": COMPANION_CUE[c.id].accent } as CSSProperties}
                    >
                      <BuddyBlob size={34} colors={c.colors} eyes={false} glow={false} follow={false} aria-label="" />
                      {c.name}
                    </button>
                  </li>
                ))}
              </ul>
              <p className="text-fog" style={{ margin: "12px 0 0", fontSize: 14 }} aria-live="polite">
                <span style={{ color: cue.accent, fontWeight: 600 }}>{buddy.name}:</span> {buddy.blurb}
              </p>
            </div>

            <div className="anim-fade-up mt-[30px] flex flex-wrap justify-center gap-[14px]" style={fadeUp(0.36)}>
              <Link to={signupFor(picked)} className="btn btn-grad btn-lg">
                Create your buddy for early access <ArrowRight size={17} strokeWidth={2.4} aria-hidden="true" />
              </Link>
              <button type="button" className="btn btn-outline-dark" onClick={tour.start}>
                Show me around
              </button>
            </div>
            <p className="anim-fade-up text-fog" style={{ ...fadeUp(0.44), margin: "20px 0 0", fontSize: 13 }}>
              Takes a minute&nbsp;&nbsp;·&nbsp;&nbsp;Private by design&nbsp;&nbsp;·&nbsp;&nbsp;Free while we build
            </p>
          </div>
        </section>

        {/* ---------- 2. Pick your buddy ---------- */}
        <section id="buddies" className="lp-anchor lp-sec" aria-labelledby="buddies-title">
          <div className="container-lg" data-tour="buddies">
            <p className="eyebrow text-mint" style={{ margin: "0 0 12px" }}>
              PICK YOUR BUDDY
            </p>
            <h2 id="buddies-title" className="h-display lp-h2">
              Three voices. All of them listen first.
            </h2>
            <p className="lp-lede">
              Sage, Sol and Ember each talk in their own way, and none of them tells you what to do. Pick the one
              you'd like to start with. You can switch any time.
            </p>

            <div className="lp-pick-grid">
              <ul className="lp-pick-list" role="list" aria-label="Choose a buddy">
                {COMPANIONS.map((c) => {
                  const on = picked === c.id;
                  const cc = COMPANION_CUE[c.id];
                  return (
                    <li key={c.id}>
                      <div
                        className="lp-pick"
                        data-on={on ? "true" : "false"}
                        style={{ "--accent": cc.accent } as CSSProperties}
                      >
                        <BuddyBlob
                          size={64}
                          colors={c.colors}
                          speed={cc.speed}
                          glow={on}
                          follow={false}
                          aria-label=""
                        />
                        <span className="min-w-0">
                          <h3 className="font-display text-[20px] font-semibold" style={{ margin: "0 0 2px" }}>
                            {c.name}
                          </h3>
                          <span id={`blurb-${c.id}`} className="block text-[14.5px] leading-[1.5] text-fog">
                            {c.blurb}
                          </span>
                          <span
                            className="mt-1.5 inline-block text-[12px] font-semibold uppercase"
                            style={{ color: cc.accent, letterSpacing: ".12em" }}
                          >
                            {cc.pace}
                          </span>
                        </span>
                        <span className="lp-pick-mark" aria-hidden="true">
                          {on && <Check size={15} strokeWidth={3} />}
                        </span>
                        <button
                          type="button"
                          className="lp-pick-hit"
                          aria-pressed={on}
                          aria-label={`Pick ${c.name}`}
                          aria-describedby={`blurb-${c.id}`}
                          onClick={() => setPicked(c.id)}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>

              <div
                className="card-dark lp-preview"
                style={{ "--accent": cue.accent } as CSSProperties}
                aria-labelledby="preview-title"
              >
                <div
                  aria-hidden="true"
                  className="absolute"
                  style={{
                    top: -120,
                    right: -120,
                    width: 280,
                    height: 280,
                    borderRadius: "50%",
                    background: `radial-gradient(circle, color-mix(in oklab, ${cue.accent} 22%, transparent), transparent 70%)`,
                    transition: "background .4s ease",
                  }}
                />
                <div className="relative flex items-center gap-3" style={{ marginBottom: 6 }}>
                  <BuddyBlob size={38} colors={buddy.colors} speed={cue.speed} glow={false} follow={false} aria-label="" />
                  <div>
                    <h3 id="preview-title" className="font-display m-0 text-[16px] font-semibold">
                      How {buddy.name} replies
                    </h3>
                    <p className="m-0 text-[12.5px] text-fog">A real exchange from {buddy.name}'s voice in the app</p>
                  </div>
                </div>
                <div key={picked} className="relative flex flex-col gap-3" aria-live="polite">
                  <p className="lp-bubble lp-bubble-me m-0">{VOICE_SAMPLES[picked].first}</p>
                  <p className="lp-bubble lp-bubble-buddy m-0" style={{ animationDelay: ".12s" }}>
                    <span className="sr-only">{buddy.name}: </span>
                    {VOICE_SAMPLES[picked].validate}
                  </p>
                  <p className="lp-bubble lp-bubble-me m-0" style={{ animationDelay: ".24s" }}>
                    {VOICE_SAMPLES[picked].second}
                  </p>
                  <p className="lp-bubble lp-bubble-buddy m-0" style={{ animationDelay: ".36s" }}>
                    <span className="sr-only">{buddy.name}: </span>
                    {VOICE_SAMPLES[picked].ask}
                  </p>
                </div>
                <div className="relative mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 pt-3">
                  <Link to={signupFor(picked)} className="btn btn-grad">
                    Start with {buddy.name} <ArrowRight size={16} strokeWidth={2.4} aria-hidden="true" />
                  </Link>
                  <span className="text-[12.5px] text-fog">Never advice, never a diagnosis.</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ---------- 3. Why buddy ---------- */}
        <section id="why" className="lp-anchor lp-sec" aria-labelledby="why-title">
          <div className="container-lg" data-tour="why">
            <p className="eyebrow" style={{ margin: "0 0 12px", color: LILAC }}>
              WHY BUDDY
            </p>
            <h2 id="why-title" className="h-display lp-h2" style={{ maxWidth: 760 }}>
              For the hour when the feeling arrives.
            </h2>
            <p className="lp-lede">
              It's late, and you type "are you awake?" to a friend, then delete it. It doesn't feel big enough to
              wake anyone for. buddy is built for that hour.
            </p>
            <div className="lp-why-grid">
              {WHY_CARDS.map(({ Icon, color, bg, tint, title, body }) => (
                <article
                  key={title}
                  className="card-dark hoverable lp-card p-[28px]"
                  style={{ "--tint": tint } as CSSProperties}
                >
                  <div className="mb-[18px] grid h-[46px] w-[46px] place-items-center rounded-[14px]" style={{ background: bg }}>
                    <Icon size={22} strokeWidth={1.8} color={color} aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-[20px] font-semibold tracking-[-0.4px]" style={{ margin: "0 0 8px", lineHeight: 1.22 }}>
                    {title}
                  </h3>
                  <p className="m-0 text-[15px] leading-[1.6] text-fog">{body}</p>
                </article>
              ))}
            </div>

            <p className="font-semibold" style={{ margin: "56px 0 18px", fontSize: 16.5, color: "#F7F3EA" }}>
              You're far from alone in that.
            </p>
            <ul role="list" className="lp-stats">
              {STATS.map((st) => (
                <StatTile key={st.figure} stat={st} />
              ))}
            </ul>
            <ul role="list" className="lp-stats lp-stats-2">
              {STATS_MORE.map((st) => (
                <StatTile key={st.figure} stat={st} />
              ))}
            </ul>
            <p className="lp-care text-fog" style={{ margin: "22px 0 0", fontSize: 13, lineHeight: 1.6 }}>
              Tele MANAS has taken more than 4.7 million calls since it opened in October 2022.{" "}
              <a href={TELE_MANAS_COUNT_SOURCE} target="_blank" rel="noopener noreferrer">
                Press Information Bureau, Government of India, Oct 2026
                <span className="sr-only"> (opens in a new tab)</span>
              </a>{" "}
              (India, count as of October 2026)
            </p>
          </div>
        </section>

        {/* ---------- 4. How it works ---------- */}
        <section id="how" className="lp-anchor lp-sec" aria-labelledby="how-title">
          <div className="container-lg" data-tour="how">
            <p className="eyebrow text-center text-iris" style={{ margin: "0 0 12px" }}>
              HOW IT WORKS
            </p>
            <h2 id="how-title" className="h-display lp-h2 text-center" style={{ margin: "0 auto 48px", maxWidth: 640 }}>
              Three steps, as slow as you like.
            </h2>
            <div className="lp-how-grid relative">
              <div
                className="lp-how-line absolute h-[2px]"
                aria-hidden="true"
                style={{ top: 26, left: "16.6%", right: "16.6%", background: `linear-gradient(90deg, ${MINT}, ${IRIS}, ${LILAC})`, opacity: 0.35 }}
              />
              {HOW.map((s) => (
                <div key={s.n} className="relative text-center">
                  <div
                    className="font-display mx-auto mb-[18px] grid h-[52px] w-[52px] place-items-center rounded-full text-[16px] font-bold"
                    style={{ background: NIGHT_3, boxShadow: `inset 0 0 0 1.5px ${s.color}`, color: s.color }}
                    aria-hidden="true"
                  >
                    {s.n}
                  </div>
                  <h3 className="font-display text-[19px] font-semibold" style={{ margin: "0 0 8px" }}>
                    <span className="sr-only">Step {s.n}: </span>
                    {s.title}
                  </h3>
                  <p className="mx-auto my-0 max-w-[290px] text-[14.5px] leading-[1.6] text-fog">{s.body}</p>
                </div>
              ))}
            </div>

            <figure className="lp-clip">
              <div className="lp-clip-frame">
                <LoopVideo src={JOURNAL_CLIP} label={JOURNAL_CLIP_LABEL} width={720} height={406} />
              </div>
              <figcaption className="text-center text-[14px] leading-[1.6] text-fog" style={{ marginTop: 16 }}>
                Rather write it down? buddy notices the feelings in your words, asks if they fit, and you decide
                which to keep.
              </figcaption>
            </figure>
          </div>
        </section>

        {/* ---------- 5. Inside the app: emotion map + privacy ---------- */}
        <section id="inside" className="lp-anchor lp-sec" aria-labelledby="inside-title">
          <div className="container-lg">
            <div className="lp-map-grid" data-tour="map">
              <div>
                <p className="eyebrow text-mint" style={{ margin: "0 0 12px" }}>
                  INSIDE THE APP
                </p>
                <h2 id="inside-title" className="h-display lp-h2">
                  See the shape of your week.
                </h2>
                <h3 className="font-display text-[19px] font-semibold" style={{ margin: "0 0 8px" }}>
                  Your emotion map
                </h3>
                <p className="text-pretty text-[16px] leading-[1.65] text-fog" style={{ margin: "0 0 22px" }}>
                  Each feeling you keep becomes a thread. Three cards read it back in plain words: what was most
                  present, what shifted, and when you write most. One bad night or a bad month, you can see which.
                </p>
                <div className="flex flex-wrap gap-2" role="list" aria-label="Chart legend">
                  {LEGEND.map((l) => (
                    <span key={l.label} className="pill pill-dark" role="listitem">
                      <span className="dot" style={{ background: l.color }} aria-hidden="true" />
                      {l.label}
                    </span>
                  ))}
                </div>
                <p style={{ margin: "26px 0 0" }}>
                  <Link to="/tour" className="btn btn-outline-dark" data-tour="inside" style={{ padding: "13px 22px", fontSize: 15 }}>
                    See every screen inside the app <ArrowRight size={16} strokeWidth={2.4} aria-hidden="true" />
                  </Link>
                </p>
              </div>

              <figure className="card-dark relative m-0 p-[26px]" style={{ borderRadius: 24 }}>
                <figcaption className="font-display mb-[14px] text-[15px] font-semibold">Example week</figcaption>
                <TeaserChart />
                <div
                  className="anim-float absolute right-[26px] top-[-16px] rounded-[12px] px-[14px] py-[9px] text-[12.5px] font-semibold text-mint"
                  style={{ background: NIGHT_3, border: "1px solid rgba(255,210,63,.5)", boxShadow: "0 8px 26px rgba(0,0,0,.4)" }}
                  aria-hidden="true"
                >
                  Example · Joy rising since Tuesday
                </div>
              </figure>
            </div>

            <div id="privacy" className="lp-anchor panel-grad lp-privacy" data-tour="privacy">
              <div
                className="grid h-[96px] w-[96px] place-items-center rounded-full"
                style={{
                  background: "radial-gradient(circle at 35% 30%, rgba(255,122,26,.25), rgba(255,122,26,.06) 70%)",
                  boxShadow: "inset 0 0 0 1.5px rgba(255,122,26,.4)",
                }}
                aria-hidden="true"
              >
                <Lock size={38} strokeWidth={1.6} color={IRIS} />
              </div>
              <div>
                <h3 className="h-display" style={{ margin: "0 0 14px", fontSize: "clamp(26px, 3.2vw, 36px)" }}>
                  Private by design.
                </h3>
                <ul className="lp-privacy-list m-0 list-none p-0 text-[15px] leading-[1.6] text-fog">
                  {PRIVACY.map((line) => (
                    <li key={line} className="flex gap-[10px]">
                      <span className="font-bold text-mint" aria-hidden="true">
                        ✓
                      </span>
                      {line}
                    </li>
                  ))}
                </ul>
                <p className="m-0 mt-4 text-[15px] font-semibold" style={{ color: "#F7F3EA" }}>
                  Export everything in one click. Delete your account and everything in it, any time.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* ---------- 6. Early access, care line, footer ---------- */}
      <SiteFooter
        title="Create your buddy for early access."
        blurb={`Start with ${buddy.name}, or switch later. We're opening access in waves and will email you the moment yours is ready.`}
        signupTo={signupFor(picked)}
        ctaLabel={`Create ${buddy.name} for early access`}
        note="Built, and not yet open. Free while we build."
        art={<BuddyBlob size={88} colors={buddy.colors} speed={cue.speed} follow={false} aria-label={buddy.name} />}
      />

      <GuidedTour steps={LANDING_TOUR} open={tour.open} tone="dark" onClose={tour.close} />
    </div>
  );
}

/** One sourced figure: the number, one line, and a linked source under it. */
function StatTile({ stat }: { stat: Stat }) {
  return (
    <li className="card-dark p-[26px]" aria-label={`${stat.figure} ${stat.line}`}>
      <p
        className="font-display text-gradient"
        style={{
          margin: "0 0 12px",
          fontSize: stat.compact ? "clamp(26px, 2.5vw, 31px)" : "clamp(34px, 4vw, 46px)",
          fontWeight: 700,
          lineHeight: stat.compact ? 1.25 : 1,
          letterSpacing: "-0.02em",
          // The gradient is clipped to the text box, so keep the box tight.
          display: "inline-block",
        }}
      >
        {stat.figure}
      </p>
      <p className="m-0 text-[15px] leading-[1.6] text-fog">{stat.line}</p>
      <p className="lp-source">
        <a href={stat.href} target="_blank" rel="noopener noreferrer">
          {stat.source}
          <span className="sr-only"> (opens in a new tab)</span>
        </a>{" "}
        {stat.note}
      </p>
    </li>
  );
}

/** Static, illustrative weekly chart from the reference (not real data). */
function TeaserChart() {
  return (
    <svg
      viewBox="0 0 560 240"
      className="block w-full"
      role="img"
      aria-label="Illustrative chart: joy rising, anxiety fading and gratitude climbing across a week"
    >
      <defs>
        <linearGradient id="lp-joy" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={MINT} stopOpacity=".4" />
          <stop offset="100%" stopColor={MINT} stopOpacity="0" />
        </linearGradient>
        <linearGradient id="lp-anx" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={IRIS} stopOpacity=".4" />
          <stop offset="100%" stopColor={IRIS} stopOpacity="0" />
        </linearGradient>
        <linearGradient id="lp-gra" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={LILAC} stopOpacity=".35" />
          <stop offset="100%" stopColor={LILAC} stopOpacity="0" />
        </linearGradient>
      </defs>
      <g stroke="rgba(255,255,255,.08)">
        <line x1="10" y1="60" x2="550" y2="60" />
        <line x1="10" y1="120" x2="550" y2="120" />
        <line x1="10" y1="180" x2="550" y2="180" />
      </g>
      <path
        d="M20,190 C60,175 85,150 130,150 S220,168 240,160 S330,95 350,88 S450,70 460,66 S530,80 545,74 L545,225 L20,225 Z"
        fill="url(#lp-joy)"
      />
      <path
        d="M20,190 C60,175 85,150 130,150 S220,168 240,160 S330,95 350,88 S450,70 460,66 S530,80 545,74"
        fill="none"
        stroke={MINT}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M20,140 C60,132 85,118 130,120 S220,90 240,96 S330,150 350,158 S450,185 460,188 S530,196 545,198 L545,225 L20,225 Z"
        fill="url(#lp-anx)"
      />
      <path
        d="M20,140 C60,132 85,118 130,120 S220,90 240,96 S330,150 350,158 S450,185 460,188 S530,196 545,198"
        fill="none"
        stroke={IRIS}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M20,205 C60,202 85,198 130,198 S220,192 240,188 S330,175 350,170 S450,150 460,146 S530,132 545,128 L545,225 L20,225 Z"
        fill="url(#lp-gra)"
      />
      <path
        d="M20,205 C60,202 85,198 130,198 S220,192 240,188 S330,175 350,170 S450,150 460,146 S530,132 545,128"
        fill="none"
        stroke={LILAC}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <g fill={DIM} fontSize="11" fontFamily="'Plus Jakarta Sans', sans-serif" textAnchor="middle" aria-hidden="true">
        <text x="20" y="238">M</text>
        <text x="108" y="238">T</text>
        <text x="196" y="238">W</text>
        <text x="284" y="238">T</text>
        <text x="372" y="238">F</text>
        <text x="460" y="238">S</text>
        <text x="545" y="238">S</text>
      </g>
    </svg>
  );
}

export default Landing;
