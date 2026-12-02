/**
 * Landing: the dark marketing page for buddy.ai.
 *
 * Visual spec: web/design/buddy-redesign.reference.html → SCREEN: LANDING.
 * This page makes no API calls. The emotion-map chart is a static,
 * illustrative SVG copied from the reference; the real chart lives in the app.
 *
 * Reading order: hero, WHY (the problem, with sourced figures), WHAT (the four
 * things buddy does today), HOW (a night with buddy), then the map, privacy
 * and companions. Every figure carries its source line, and every line of copy
 * describes something the built app already does.
 */
import { useEffect, useState, type CSSProperties } from "react";
import { Link, useLocation } from "react-router";
import { ArrowRight, Lock, MessageCircle, PenLine, Waves, type LucideIcon } from "lucide-react";
import { BuddyBlob } from "../components/BuddyBlob";
import { GuidedTour } from "../components/GuidedTour";
import { Logo } from "../components/Logo";
import { SiteFooter } from "../components/SiteFooter";
import { COMPANIONS } from "../lib/constants";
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

interface WhatCard {
  Icon: LucideIcon;
  color: string;
  bg: string;
  tint: string;
  moment: string;
  title: string;
  body: string;
}

const WHAT_CARDS: WhatCard[] = [
  {
    Icon: MessageCircle,
    color: MINT,
    bg: "rgba(255,210,63,.12)",
    tint: "rgba(255,210,63,.4)",
    moment: "When your friend is asleep",
    title: "A buddy that listens and asks.",
    body: "It never diagnoses and never tells you what to do. The chat is never saved, so you can say it once and let it go.",
  },
  {
    Icon: PenLine,
    color: IRIS,
    bg: "rgba(255,122,26,.14)",
    tint: "rgba(255,122,26,.45)",
    moment: "When you have no words left",
    title: "One tap still counts.",
    body: "Tap how you feel, or write the whole thing. Miss a day and nothing turns red.",
  },
  {
    Icon: Waves,
    color: LILAC,
    bg: "rgba(242,78,30,.14)",
    tint: "rgba(242,78,30,.45)",
    moment: "When you can't tell if it's getting worse",
    title: "See whether it was one bad night or a bad month.",
    body: "The feelings you keep become threads on your map, read back in plain words: what was most present, and what shifted.",
  },
  {
    Icon: Lock,
    color: IRIS,
    bg: "rgba(255,122,26,.14)",
    tint: "rgba(255,122,26,.45)",
    moment: "When you'd rather nobody knew",
    title: "Private to your account.",
    body: "No one else will read it. Export everything, or delete your account, any time.",
  },
];

const HOW = [
  { n: "01", color: MINT, title: "Put it down", body: "Tap how you feel, or write it however it comes out. A whole story or half a sentence. It all counts." },
  { n: "02", color: IRIS, title: "Talk it through", body: "If you want to keep going, the Reflector listens and asks. It never tells you what to do, and the chat is never saved." },
  { n: "03", color: LILAC, title: "Keep what fits", body: "buddy suggests the feelings it hears in your words. You tick or cross each one." },
  { n: "04", color: MINT, title: "Watch it add up", body: "Each feeling you keep becomes a thread on your map. Look back over a week, a month or all of it." },
] as const;

const LEGEND = [
  { label: "Joy", color: MINT },
  { label: "Anxiety", color: IRIS },
  { label: "Gratitude", color: LILAC },
] as const;

const PRIVACY = [
  "Private to your account. No one else will read it.",
  "The Reflector chat is never saved.",
  "Export everything, or delete your account and everything in it, any time.",
  "buddy is not a therapist, and it never pretends to be a person.",
] as const;

/** Per-companion morph speed + hover border tint (from the reference). */
const COMPANION_STYLE: Record<CompanionId, { speed: number; tint: string }> = {
  sage: { speed: 1, tint: "rgba(255,210,63,.5)" },
  sol: { speed: 0.85, tint: "rgba(255,122,26,.5)" },
  ember: { speed: 1.25, tint: "rgba(255,122,26,.5)" },
};

/** Landing-only card lines. All three companions give the same replies today,
    so the page describes how each one looks and never a personality. */
const COMPANION_LINE: Record<CompanionId, string> = {
  sage: "Sunlit yellow, soft and still.",
  sol: "Gold into orange, warm like late afternoon.",
  ember: "Deep orange with a low glow.",
};

const NAV_LINKS = [
  { href: "#why", label: "Why buddy" },
  { href: "#how", label: "How it works" },
  { href: "#privacy", label: "Privacy" },
] as const;

/** Router links in the nav (anchors above stay on this page). */
const NAV_ROUTES = [
  { to: "/tour", label: "Inside the app" },
  { to: "/about", label: "About" },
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

/* Landing-only rules that need media queries / hover states (globals.css is
   shared and read-only for this screen). Everything is prefixed `lp-`. */
const LANDING_CSS = `
.lp { overflow-x: clip; }
.lp-nav-inner { max-width: 1180px; margin: 0 auto; padding: 14px 28px; display: flex; align-items: center; justify-content: space-between; gap: 24px; }
.lp-nav-links { display: flex; align-items: center; gap: 26px; font-size: 14px; }
.lp-nav-links a, .lp-footer-links a { color: ${FOG}; text-decoration: none; transition: color .15s ease; }
.lp-nav-links a { min-height: 44px; display: inline-flex; align-items: center; }
.lp-nav-links a:hover, .lp-footer-links a:hover { color: #F7F3EA; }
.lp-anchor { scroll-margin-top: 72px; }
.lp-hero { position: relative; padding: 56px 24px 64px; text-align: center; }
.lp-card:hover { border-color: var(--tint, rgba(255,255,255,.09)); }
.lp-map-grid { display: grid; grid-template-columns: 1fr 1.15fr; gap: 56px; align-items: center; }
.lp-privacy { display: grid; grid-template-columns: auto 1fr; gap: 44px; align-items: center; padding: 56px; }
.lp-privacy-list { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 28px; }
.lp-cta-panel { padding: 64px 40px; }
.lp-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 22px; margin: 0; padding: 0; list-style: none; }
.lp-stats-2 { grid-template-columns: repeat(2, 1fr); margin-top: 22px; }
.lp-source { margin: 14px 0 0; font-size: 12.5px; line-height: 1.5; color: ${FOG}; }
.lp-source a, .lp-care a { color: inherit; text-decoration: underline; text-underline-offset: 2px; }
.lp-source a:hover, .lp-care a:hover { color: #F7F3EA; }
.lp-what-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 22px; }
.lp-how-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 22px; }
@media (max-width: 1099px) {
  .lp-what-grid { grid-template-columns: repeat(2, 1fr); }
}
@media (max-width: 900px) {
  .lp-map-grid { grid-template-columns: 1fr; gap: 36px; }
}
@media (max-width: 899px) {
  .lp-how-grid { grid-template-columns: repeat(2, 1fr); row-gap: 34px; }
  .lp-how-line { display: none; }
}
@media (max-width: 720px) {
  .lp-nav-links { display: none; }
  .lp-nav-inner { padding: 12px 18px; gap: 12px; }
  .lp-hero { padding: 40px 20px 52px; }
  .lp-stats, .lp-stats-2 { grid-template-columns: 1fr; }
  /* Phone tap targets: source and helpline links get a 44px tall hit area. */
  .lp-source { margin-top: 2px; }
  .lp-source a, .lp-care a { display: inline-flex; align-items: center; min-height: 44px; }
  .lp-privacy { grid-template-columns: 1fr; gap: 28px; padding: 36px 26px; }
  .lp-privacy-list { grid-template-columns: 1fr; }
  .lp-cta-panel { padding: 48px 22px; }
}
@media (max-width: 639px) {
  .lp-what-grid { grid-template-columns: 1fr; }
}
@media (max-width: 559px) {
  .lp-how-grid { grid-template-columns: 1fr; }
}
`;

// ---------- Screen ----------

export function Landing() {
  const small = useMediaQuery("(max-width: 640px)");
  const location = useLocation();
  // First visit: walk newcomers through the page. Someone arriving at a deep
  // link like /#privacy came for one thing, so leave them to it.
  const tour = useTour("landing", { delayMs: 1400, when: !location.hash });

  // Deep links like /#privacy: the page mounts after the session hydrates, so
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

      {/* ---------- Sticky nav ---------- */}
      <header
        className="sticky top-0 z-50"
        style={{
          backdropFilter: "blur(14px)",
          WebkitBackdropFilter: "blur(14px)",
          background: "rgba(10,9,8,.65)",
          borderBottom: "1px solid rgba(255,255,255,.07)",
        }}
      >
        <nav className="lp-nav-inner" aria-label="Primary">
          <Logo tone="dark" to="/" />
          <div className="lp-nav-links">
            {NAV_LINKS.map((l) => (
              <a key={l.href} href={l.href}>
                {l.label}
              </a>
            ))}
            {NAV_ROUTES.map((l) => (
              <Link key={l.to} to={l.to} data-tour={l.to === "/tour" ? "inside" : undefined}>
                {l.label}
              </Link>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <Link to="/signup" className="btn btn-grad btn-sm" data-tour="cta">
              Get early access
            </Link>
          </div>
        </nav>
      </header>

      <main>
        {/* ---------- Hero ---------- */}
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
          <div
            className="glow glow-iris"
            aria-hidden="true"
            style={{ bottom: -220, left: "38%", width: 520, height: 520, filter: "blur(80px)", animation: "drift-1 38s ease-in-out infinite reverse" }}
          />

          <div className="relative mx-auto max-w-[900px]" data-tour="hero">
            <div className="anim-fade-up flex justify-center" style={fadeUp(0)}>
              <BuddyBlob size={small ? 220 : 300} float aria-label="buddy, your companion" />
            </div>
            <p
              className="eyebrow anim-fade-up text-mint"
              style={{ ...fadeUp(0.1), margin: "26px 0 14px", fontSize: 12.5, letterSpacing: ".32em" }}
            >
              A PRIVATE COMPANION AND JOURNAL
            </p>
            <h1
              id="hero-title"
              className="h-display anim-fade-up text-balance"
              style={{
                ...fadeUp(0.18),
                margin: "0 auto",
                maxWidth: 820,
                fontSize: "clamp(44px, 6.4vw, 74px)",
                lineHeight: 1.04,
                letterSpacing: "-0.03em",
              }}
            >
              Someone to talk to, <span className="text-gradient">day or night</span>.
            </h1>
            <p
              className="anim-fade-up text-fog"
              style={{ ...fadeUp(0.26), margin: "20px auto 0", maxWidth: 840, fontSize: 17.5, lineHeight: 1.6 }}
            >
              Put it down tonight, in one tap or a few lines. See what your weeks add up to.
              <br />
              buddy listens, asks, and keeps your entries private to your account.
              <br />
              <span className="text-mint">Create your buddy now and we will email you when app access opens.</span>
            </p>
            <div className="anim-fade-up mt-[30px] flex flex-wrap justify-center gap-[14px]" style={fadeUp(0.34)}>
              <Link to="/signup" className="btn btn-grad btn-lg">
                Create your buddy for early access <ArrowRight size={17} strokeWidth={2.4} aria-hidden="true" />
              </Link>
              <button type="button" className="btn btn-outline-dark" onClick={tour.start}>
                Show me around
              </button>
            </div>
            <p className="anim-fade-up text-fog" style={{ ...fadeUp(0.42), margin: "22px 0 0", fontSize: 13 }}>
              Takes a minute&nbsp;&nbsp;·&nbsp;&nbsp;Private by design&nbsp;&nbsp;·&nbsp;&nbsp;Free while we build
            </p>
          </div>
        </section>

        {/* ---------- WHY: the problem, with sourced figures ---------- */}
        <section id="why" className="lp-anchor px-6 pb-[64px] pt-2" aria-labelledby="why-title">
          <div className="container-lg" data-tour="why">
            <p className="eyebrow" style={{ margin: "0 0 12px", color: LILAC }}>
              THE PROBLEM
            </p>
            <h2
              id="why-title"
              className="h-display"
              style={{ margin: "0 0 20px", maxWidth: 760, fontSize: "clamp(30px, 4vw, 44px)", lineHeight: 1.1 }}
            >
              The feeling arrives at the wrong hour.
            </h2>
            <p className="text-fog" style={{ margin: "0 0 15px", maxWidth: 680, fontSize: 16.5, lineHeight: 1.68 }}>
              It's late, and the day is still sitting on your chest. You type "are you awake?" to a friend, then
              delete it. It doesn't feel big enough to wake anyone for, and you don't want to be the one who keeps
              bringing this up.
            </p>
            <p className="text-fog" style={{ margin: "0 0 26px", maxWidth: 680, fontSize: 16.5, lineHeight: 1.68 }}>
              So you scroll until you sleep, and by morning it has faded without a trace. Weeks later you still
              can't say if it was one bad night or a bad month, so it never quite seems worth mentioning.
            </p>
            <p className="font-semibold" style={{ margin: "0 0 18px", fontSize: 16.5, color: "#F7F3EA" }}>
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

            <p
              className="h-display"
              style={{ margin: "34px 0 0", fontSize: "clamp(22px, 2.6vw, 28px)", lineHeight: 1.2, color: "#F7F3EA" }}
            >
              One night on its own always looks small. buddy is built for that hour.
            </p>
            <p className="lp-care text-fog" style={{ margin: "12px 0 0", fontSize: 13, lineHeight: 1.6 }}>
              buddy is not a substitute for professional care. In India, Tele MANAS is free and open 24x7 on{" "}
              <a href="tel:14416">14416</a>.
            </p>
            <p className="lp-care text-fog" style={{ margin: "6px 0 0", fontSize: 13, lineHeight: 1.6 }}>
              Tele MANAS has taken more than 4.7 million calls since it opened in October 2022.{" "}
              <a href={TELE_MANAS_COUNT_SOURCE} target="_blank" rel="noopener noreferrer">
                Press Information Bureau, Government of India, Oct 2026
                <span className="sr-only"> (opens in a new tab)</span>
              </a>{" "}
              (India, count as of October 2026)
            </p>
          </div>
        </section>

        {/* ---------- WHAT: the four things buddy does today ---------- */}
        <section id="what" className="lp-anchor px-6 pb-[64px] pt-1" aria-labelledby="what-title">
          <div className="container-lg" data-tour="what">
            <p className="eyebrow text-center text-mint" style={{ margin: "0 0 12px" }}>
              WHAT BUDDY IS
            </p>
            <h2
              id="what-title"
              className="h-display text-balance text-center"
              style={{ margin: "0 auto 16px", maxWidth: 760, fontSize: "clamp(30px, 4vw, 44px)", lineHeight: 1.1 }}
            >
              Put it down tonight. See what your weeks add up to.
            </h2>
            <p className="text-center text-fog" style={{ margin: "0 auto 40px", maxWidth: 680, fontSize: 16.5, lineHeight: 1.65 }}>
              buddy is a private companion and journal for the hard hours. Put a feeling down in one tap or a few
              lines, talk it through with a buddy that listens and asks, and keep the feelings that fit. Over the
              weeks they become a map, so you can see whether it was one bad night or a bad month, and decide for
              yourself when it's worth telling someone.
            </p>
            <div className="lp-what-grid">
              {WHAT_CARDS.map(({ Icon, color, bg, tint, moment, title, body }) => (
                <article
                  key={title}
                  className="card-dark hoverable lp-card p-[28px]"
                  style={{ "--tint": tint } as CSSProperties}
                >
                  <div className="mb-[18px] grid h-[46px] w-[46px] place-items-center rounded-[14px]" style={{ background: bg }}>
                    <Icon size={22} strokeWidth={1.8} color={color} aria-hidden="true" />
                  </div>
                  <p className="font-medium text-fog" style={{ margin: "0 0 6px", fontSize: 12.5 }}>
                    {moment}
                  </p>
                  <h3 className="font-display text-[20px] font-semibold tracking-[-0.4px]" style={{ margin: "0 0 8px", lineHeight: 1.22 }}>
                    {title}
                  </h3>
                  <p className="m-0 text-[15px] leading-[1.6] text-fog">{body}</p>
                </article>
              ))}
            </div>
            <p className="text-center text-fog" style={{ margin: "22px 0 0", fontSize: 13.5 }}>
              Built, and not yet open. Early access opens in waves.
            </p>
          </div>
        </section>

        {/* ---------- How it works ---------- */}
        <section id="how" className="lp-anchor px-6 pb-[64px] pt-6" aria-labelledby="how-title">
          <div className="container-lg" data-tour="how">
            <p className="eyebrow text-center text-iris" style={{ margin: "0 0 12px" }}>
              HOW IT WORKS
            </p>
            <h2
              id="how-title"
              className="h-display text-center"
              style={{ margin: "0 auto 40px", maxWidth: 640, fontSize: "clamp(30px, 4vw, 44px)", lineHeight: 1.1 }}
            >
              How a night with buddy goes.
            </h2>
            <div className="lp-how-grid relative">
              <div
                className="lp-how-line absolute h-[2px]"
                aria-hidden="true"
                style={{ top: 26, left: "12.5%", right: "12.5%", background: `linear-gradient(90deg, ${MINT}, ${IRIS}, ${LILAC}, ${MINT})`, opacity: 0.35 }}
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
                  <p className="mx-auto my-0 max-w-[260px] text-[14.5px] leading-[1.6] text-fog">{s.body}</p>
                </div>
              ))}
            </div>
            <p className="text-center" style={{ margin: "34px 0 0" }}>
              <Link
                to="/tour"
                className="btn btn-outline-dark"
                style={{ padding: "13px 22px", fontSize: 15 }}
              >
                See every screen inside the app <ArrowRight size={16} strokeWidth={2.4} aria-hidden="true" />
              </Link>
            </p>
          </div>
        </section>

        {/* ---------- Emotion map teaser ---------- */}
        <section className="px-6 pb-[64px] pt-1" aria-labelledby="map-title">
          <div className="container-lg lp-map-grid" data-tour="map">
            <div>
              <p className="eyebrow text-mint" style={{ margin: "0 0 12px" }}>
                EMOTION MAP
              </p>
              <h2
                id="map-title"
                className="h-display"
                style={{ margin: "0 0 18px", fontSize: "clamp(30px, 3.6vw, 42px)", lineHeight: 1.1 }}
              >
                See the shape of your week.
              </h2>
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
            </div>

            <div className="card-dark relative p-[26px]" style={{ borderRadius: 24 }}>
              <div className="mb-[14px] flex items-center justify-between">
                <span className="font-display text-[15px] font-semibold">Example week</span>
              </div>
              <TeaserChart />
              <div
                className="anim-float absolute right-[26px] top-[-16px] rounded-[12px] px-[14px] py-[9px] text-[12.5px] font-semibold text-mint"
                style={{ background: NIGHT_3, border: "1px solid rgba(255,210,63,.5)", boxShadow: "0 8px 26px rgba(0,0,0,.4)" }}
              >
                Example · Joy rising since Tuesday
              </div>
            </div>
          </div>
        </section>

        {/* ---------- Privacy ---------- */}
        <section id="privacy" className="lp-anchor px-6 pb-[64px]" aria-labelledby="privacy-title">
          <div className="panel-grad container-lg lp-privacy" data-tour="privacy">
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
              <h2 id="privacy-title" className="h-display" style={{ margin: "0 0 14px", fontSize: "clamp(28px, 3.4vw, 40px)" }}>
                Private by design.
              </h2>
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
            </div>
          </div>
        </section>

        {/* ---------- Companions ---------- */}
        <section className="px-6 pb-[64px]" aria-labelledby="companions-title">
          <div className="container-lg text-center" data-tour="companions">
            <p className="eyebrow text-lilac" style={{ margin: "0 0 12px" }}>
              COMPANIONS
            </p>
            <h2 id="companions-title" className="h-display" style={{ margin: "0 0 14px", fontSize: "clamp(30px, 4vw, 44px)" }}>
              Make your buddy yours.
            </h2>
            <p className="text-[16px] leading-[1.6] text-fog" style={{ margin: "0 auto 36px", maxWidth: 560 }}>
              Pick the one you'd like to talk to. Each has its own colours, all three listen first, and you can
              switch whenever you like.
            </p>
            <div className="grid-3" style={{ gap: 22 }}>
              {COMPANIONS.map((c) => {
                const { speed, tint } = COMPANION_STYLE[c.id];
                return (
                  <article
                    key={c.id}
                    className="card-dark hoverable lp-card px-7 py-[34px]"
                    style={{ "--tint": tint } as CSSProperties}
                  >
                    <div className="mb-5 flex justify-center">
                      <BuddyBlob size={96} colors={c.colors} speed={speed} aria-label={`${c.name}, ${COMPANION_LINE[c.id]}`} />
                    </div>
                    <h3 className="font-display text-[20px] font-semibold" style={{ margin: "0 0 4px" }}>
                      {c.name}
                    </h3>
                    <p className="m-0 text-[14px] text-fog">{COMPANION_LINE[c.id]}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

      </main>

      <SiteFooter
        title="Put it down tonight."
        blurb="Create your buddy and sign up with Google. We're opening access in waves and will email you the moment yours is ready. Free while we build."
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
