/**
 * SiteNav: the sticky header shared by the public pages (Landing, Tour, About).
 *
 * Order: Pick your buddy, How it works, Inside the app, Privacy, About, with
 * "Get early access" set apart on the right. On the landing page the section
 * links are plain in-page anchors (#buddies); elsewhere they go to "/#buddies",
 * which Landing scrolls to on mount. Below 860px the links fold into a menu.
 */
import { useEffect, useId, useState } from "react";
import { Link, useLocation } from "react-router";
import { Menu, X } from "lucide-react";
import { Logo } from "./Logo";

interface NavItem {
  label: string;
  /** In-page anchor on the landing page. */
  hash?: string;
  /** Route on every other page (and on the landing page when there is no hash). */
  to: string;
}

const ITEMS: NavItem[] = [
  { label: "Pick your buddy", hash: "buddies", to: "/#buddies" },
  { label: "How it works", hash: "how", to: "/#how" },
  { label: "Inside the app", hash: "inside", to: "/tour" },
  { label: "Privacy", hash: "privacy", to: "/#privacy" },
  { label: "About", to: "/about" },
];

const CSS = `
.sn-inner { max-width: 1180px; margin: 0 auto; padding: 14px 28px; display: flex; align-items: center; gap: 24px; }
.sn-links { display: flex; align-items: center; gap: 26px; margin-left: auto; font-size: 14px; }
.sn-links a, .sn-menu a { color: #B9B1A3; text-decoration: none; transition: color .15s ease; }
.sn-links a { min-height: 44px; display: inline-flex; align-items: center; }
.sn-links a:hover, .sn-links a[aria-current="page"], .sn-menu a:hover, .sn-menu a[aria-current="page"] { color: #F7F3EA; }
.sn-right { display: flex; align-items: center; gap: 10px; padding-left: 22px; border-left: 1px solid rgba(255,255,255,.1); }
.sn-toggle { display: none; width: 44px; height: 44px; place-items: center; border-radius: 12px; border: 1px solid rgba(255,255,255,.12); background: transparent; color: #F7F3EA; cursor: pointer; }
.sn-menu { display: none; }
@media (max-width: 859px) {
  .sn-inner { padding: 12px 18px; gap: 12px; }
  .sn-links { display: none; }
  .sn-right { margin-left: auto; padding-left: 0; border-left: none; }
  .sn-toggle { display: grid; }
  .sn-menu[data-open="true"] { display: flex; flex-direction: column; padding: 6px 18px 16px; border-top: 1px solid rgba(255,255,255,.07); }
  .sn-menu a { min-height: 48px; display: flex; align-items: center; font-size: 16px; font-weight: 600; border-bottom: 1px solid rgba(255,255,255,.05); }
  .sn-menu a:last-child { border-bottom: none; }
}
`;

export function SiteNav({ home = false, signupTo = "/signup" }: { home?: boolean; signupTo?: string }) {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const menuId = useId();

  // Close the menu on navigation and on Escape.
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const links = (onPick?: () => void) =>
    ITEMS.map((item) =>
      home && item.hash ? (
        <a key={item.label} href={`#${item.hash}`} onClick={onPick}>
          {item.label}
        </a>
      ) : (
        <Link
          key={item.label}
          to={item.to}
          onClick={onPick}
          aria-current={pathname === item.to ? "page" : undefined}
        >
          {item.label}
        </Link>
      ),
    );

  return (
    <header
      className="sticky top-0 z-50"
      style={{
        backdropFilter: "blur(14px)",
        WebkitBackdropFilter: "blur(14px)",
        background: "rgba(10,9,8,.72)",
        borderBottom: "1px solid rgba(255,255,255,.07)",
      }}
    >
      <style>{CSS}</style>
      <nav className="sn-inner" aria-label="Primary">
        <Logo tone="dark" to="/" />
        <div className="sn-links">{links()}</div>
        <div className="sn-right">
          <Link to={signupTo} className="btn btn-grad btn-sm" data-tour="cta">
            Get early access
          </Link>
          <button
            type="button"
            className="sn-toggle"
            aria-expanded={open}
            aria-controls={menuId}
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>
        </div>
      </nav>
      <div id={menuId} className="sn-menu" data-open={open ? "true" : "false"}>
        {links(() => setOpen(false))}
      </div>
    </header>
  );
}

export default SiteNav;
