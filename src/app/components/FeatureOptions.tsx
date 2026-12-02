/**
 * "What you can do here": the last section on Home, below "Recent".
 *
 * Five rows for what buddy does today, each a link to where it lives, and one
 * row for what is coming. The Coming soon row is plain text with a chip: no
 * link and no button, so nothing unbuilt looks usable. Fixed copy, no network,
 * so the list shows even when Home's data fails to load.
 * Copy: 11-Value-Propositions-Prompt, Block B.
 */
import type { MouseEvent, ReactNode } from "react";
import { Link } from "react-router";
import { ChevronRight } from "lucide-react";

interface Row {
  label: string;
  line: string;
  /** Route to open, or "#checkin" to scroll to the check-in on Home. */
  to: string;
}

const ROWS: Row[] = [
  {
    label: "See your weeks on a map",
    line: "The feelings you confirm become threads, so you can tell a bad night from a bad month.",
    to: "/app/map",
  },
  {
    label: "One tap still counts",
    line: "Tap how you feel, or write a line. Miss a day and nothing turns red.",
    to: "#checkin",
  },
  {
    label: "Private to your account",
    line: "No one else will read it. Export everything, or delete your account.",
    to: "/app/settings",
  },
  {
    label: "A buddy that listens and asks",
    line: "It never tells you what to do. The chat is never saved.",
    to: "/app/reflector",
  },
  {
    label: "Name your own feelings",
    line: "buddy suggests the feelings it hears. You tick or cross each one.",
    to: "/app/journal",
  },
];

const ROW_CLASS = "flex items-center gap-4 no-underline transition-colors hover:bg-[#FAF7F1]";
const ROW_STYLE = { padding: "14px 20px", minHeight: 56, color: "inherit" } as const;

function RowText({ label, line, muted }: { label: string; line: string; muted?: boolean }) {
  return (
    <span className="min-w-0 flex-1">
      <span className={muted ? "block text-[15px] font-semibold text-app-sub" : "block text-[15px] font-semibold"}>
        {label}
      </span>
      <span className="block text-[13.5px] leading-[1.5] text-app-sub">{line}</span>
    </span>
  );
}

/** Scroll to the check-in and move focus there, so keyboard and screen-reader users land on it too. */
function goToCheckIn(e: MouseEvent<HTMLAnchorElement>) {
  const target = document.getElementById("checkin");
  if (!target) return;
  e.preventDefault();
  const smooth = !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  target.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "center" });
  target.focus({ preventScroll: true });
}

function RowLink({ row, children }: { row: Row; children: ReactNode }) {
  if (row.to.startsWith("#")) {
    return (
      <a href={row.to} onClick={goToCheckIn} className={ROW_CLASS} style={ROW_STYLE}>
        {children}
      </a>
    );
  }
  return (
    <Link to={row.to} className={ROW_CLASS} style={ROW_STYLE}>
      {children}
    </Link>
  );
}

export function FeatureOptions({ empty = false }: { empty?: boolean }) {
  return (
    <section style={{ marginTop: 40 }} aria-labelledby="home-features-heading">
      <h2 id="home-features-heading" className="font-display m-0" style={{ fontSize: 20, fontWeight: 600 }}>
        What you can do here
      </h2>
      <p className="m-0 text-[14px] text-app-sub" style={{ marginTop: 4, marginBottom: 16 }}>
        Put it down tonight. See what your weeks add up to.
        {empty && " One tap or one line is enough to start."}
      </p>

      <ul className="card-light list-none m-0 p-0" style={{ overflow: "hidden" }}>
        {ROWS.map((row, i) => (
          <li key={row.label} style={{ borderTop: i ? "1px solid var(--color-app-line)" : "none" }}>
            <RowLink row={row}>
              <RowText label={row.label} line={row.line} />
              <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-app-faint" />
            </RowLink>
          </li>
        ))}
        <li style={{ borderTop: "1px solid var(--color-app-line)" }}>
          <div className="flex items-center gap-4" style={ROW_STYLE}>
            <RowText
              label="Lonely, as a feeling you can tap"
              line="You'll be able to tap it, keep it and see it on your map."
              muted
            />
            <span className="chip-light shrink-0" style={{ cursor: "default", padding: "4px 11px", fontSize: 12, minHeight: 0 }}>
              Coming soon
            </span>
          </div>
        </li>
      </ul>

      <p className="m-0 text-[12px] text-app-sub" style={{ marginTop: 10 }}>
        buddy is not a substitute for professional care.
      </p>
    </section>
  );
}

export default FeatureOptions;
