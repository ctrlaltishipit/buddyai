/**
 * Shared footer for the public pages (Landing, Tour, About).
 *
 * Carries the early-access call to action on every page, so a visitor can sign
 * up from wherever they stopped reading, plus the care line that has to appear
 * anywhere we talk about feelings. The care line names Tele MANAS, India's
 * free 24x7 line, with both numbers as tap-to-call links. Sources: Press
 * Information Bureau, "Understanding Mental Health", 9 Nov 2025 (both
 * numbers); WHO Country Office for India, Rapid Assessment Report on Tele
 * MANAS, 2024, p.21 (toll-free, 24x7).
 */
import type { ReactNode } from "react";
import { Link } from "react-router";
import { ArrowRight } from "lucide-react";
import { Logo } from "./Logo";

/** Underlined, inherits the line's colour, and 44px tall to tap on phones. */
const TEL_LINK =
  "underline underline-offset-2 text-inherit hover:text-snow max-[720px]:inline-flex max-[720px]:min-h-[44px] max-[720px]:items-center";

export interface SiteFooterProps {
  /** Headline above the call to action. */
  title?: string;
  /** Supporting line. */
  blurb?: string;
  /** Where the call to action goes; the landing page adds ?buddy=<picked>. */
  signupTo?: string;
  /** Button label. */
  ctaLabel?: string;
  /** Optional art above the headline (the landing page shows the picked buddy). */
  art?: ReactNode;
  /** Small line under the button. */
  note?: string;
}

export function SiteFooter({
  title = "Ready when you are.",
  blurb = "Create your buddy, sign up with Google, and we will email you the moment app access opens.",
  signupTo = "/signup",
  ctaLabel = "Create your buddy for early access",
  art,
  note,
}: SiteFooterProps) {
  return (
    <>
      <section id="early-access" className="px-6 pb-[64px]" aria-labelledby="footer-cta-title" style={{ scrollMarginTop: 72 }}>
        <div
          className="panel-grad strong lp-cta-panel relative mx-auto max-w-[900px] overflow-hidden text-center"
          style={{ borderRadius: 30, padding: "60px 32px" }}
        >
          {art && <div className="relative mb-5 flex justify-center">{art}</div>}
          <h2
            id="footer-cta-title"
            className="h-display relative"
            style={{ margin: "0 0 12px", fontSize: "clamp(30px, 4.2vw, 44px)" }}
          >
            {title}
          </h2>
          <p
            className="relative text-[16.5px] leading-[1.6] text-fog"
            style={{ margin: "0 auto 30px", maxWidth: 470 }}
          >
            {blurb}
          </p>
          <div className="relative flex flex-wrap justify-center gap-[14px]">
            <Link to={signupTo} className="btn btn-grad btn-lg">
              {ctaLabel} <ArrowRight size={17} strokeWidth={2.4} aria-hidden="true" />
            </Link>
          </div>
          {note && <p className="relative m-0 mt-[18px] text-[13px] text-fog">{note}</p>}
        </div>
      </section>

      <footer className="px-6 pb-11 pt-9" style={{ borderTop: "1px solid rgba(255,255,255,.07)" }}>
        <div className="container-lg flex flex-col gap-[18px]">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Link
              to="/"
              className="flex items-center no-underline"
              style={{ color: "inherit" }}
              aria-label="buddy.ai home"
            >
              <Logo tone="dark" size={16} />
            </Link>
            <nav className="lp-footer-links flex flex-wrap gap-[22px] text-[13.5px]" aria-label="Footer">
              <Link to="/#buddies">Pick your buddy</Link>
              <Link to="/#how">How it works</Link>
              <Link to="/tour">Inside the app</Link>
              <Link to="/#privacy">Privacy</Link>
              <Link to="/about">About</Link>
              <Link to={signupTo}>Early access</Link>
            </nav>
          </div>
          <p className="m-0 text-[12px] leading-[1.6] text-fog">
            buddy is not a substitute for professional care. If you're in crisis, please reach out to a hotline.
            buddy can help you find one. In India, Tele MANAS is free and open 24x7 on{" "}
            <a href="tel:14416" className={TEL_LINK}>
              14416
            </a>{" "}
            or{" "}
            <a href="tel:18008914416" className={TEL_LINK}>
              1-800-891-4416
            </a>
            .
            <br />© 2026 buddy.ai. Yours alone.
          </p>
        </div>
      </footer>
    </>
  );
}

export default SiteFooter;
