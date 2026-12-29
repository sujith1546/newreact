import { useEffect, useRef } from "react";
import "./HeaderActions.css";

const TOP_EXPAND_Y = 24;
const COLLAPSE_DELTA = 8;
const IDLE_EXPAND_MS = 280;
const SCROLLEND_EXPAND_MS = 110;

export default function HeaderActions({ theme, menuOpen, onSearch, onToggleTheme, onMenu }) {
  const dark = theme === "dark";
  const toolbarRef = useRef(null);

  useEffect(() => {
    const el = toolbarRef.current;
    if (!el || typeof window === "undefined") return undefined;

    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    let reduced = Boolean(mq?.matches);
    let collapsed = false;
    let anchorY = Math.max(0, window.scrollY || document.documentElement.scrollTop || 0);
    let expandTimer = 0;

    const clearExpandTimer = () => {
      if (expandTimer) {
        clearTimeout(expandTimer);
        expandTimer = 0;
      }
    };

    const setCollapsed = (next) => {
      if (collapsed === next) return;
      collapsed = next;
      el.classList.toggle("is-collapsed", next);
    };

    if (menuOpen || reduced) {
      el.classList.remove("is-collapsed");
      return undefined;
    }

    const scheduleExpand = (delayMs) => {
      clearExpandTimer();
      expandTimer = setTimeout(() => {
        expandTimer = 0;
        anchorY = Math.max(0, window.scrollY || document.documentElement.scrollTop || 0);
        setCollapsed(false);
      }, delayMs);
    };

    const onScroll = () => {
      const currentY = Math.max(0, window.scrollY || document.documentElement.scrollTop || 0);
      const maxScroll = Math.max(
        0,
        (document.documentElement.scrollHeight || 0) - (window.innerHeight || 0)
      );

      if (currentY <= TOP_EXPAND_Y) {
        clearExpandTimer();
        anchorY = currentY;
        setCollapsed(false);
        return;
      }

      if (el.matches(":focus-within")) {
        clearExpandTimer();
        anchorY = currentY;
        setCollapsed(false);
        return;
      }

      // Ignore bottom rubber-band bounce when deciding whether to collapse
      const atBottomBounce = maxScroll > 0 && currentY >= maxScroll - 2;
      if (!atBottomBounce && !collapsed && Math.abs(currentY - anchorY) >= COLLAPSE_DELTA) {
        setCollapsed(true);
        anchorY = currentY;
      } else if (collapsed) {
        anchorY = currentY;
      }

      scheduleExpand(IDLE_EXPAND_MS);
    };

    const onScrollEnd = () => {
      if (!collapsed) return;
      scheduleExpand(SCROLLEND_EXPAND_MS);
    };

    const onFocusIn = () => {
      clearExpandTimer();
      setCollapsed(false);
    };

    const onMotionChange = (e) => {
      reduced = e.matches;
      if (reduced) {
        clearExpandTimer();
        setCollapsed(false);
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    if ("onscrollend" in window) {
      window.addEventListener("scrollend", onScrollEnd, { passive: true });
    }
    el.addEventListener("focusin", onFocusIn);
    mq?.addEventListener?.("change", onMotionChange);

    return () => {
      clearExpandTimer();
      window.removeEventListener("scroll", onScroll);
      if ("onscrollend" in window) {
        window.removeEventListener("scrollend", onScrollEnd);
      }
      el.removeEventListener("focusin", onFocusIn);
      mq?.removeEventListener?.("change", onMotionChange);
    };
  }, [menuOpen]);

  const handleSearch = () => {
    window.dispatchEvent(new CustomEvent("toolbar:search"));
    onSearch?.();
  };

  const handleMenu = () => {
    const nextOpen = !menuOpen;
    window.dispatchEvent(new CustomEvent("toolbar:menu", { detail: { open: nextOpen } }));
    onMenu?.();
  };

  return (
    <div ref={toolbarRef} className="tb" role="toolbar" aria-label="Header actions">
      <div className="tb-extras">
        <div className="tb-extras-inner">
          <button
            type="button"
            id="tb-search"
            className="tb-btn tb-search"
            onClick={handleSearch}
            aria-label="Search"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="11" cy="11" r="6.25" />
              <path d="M15.75 15.75L19.5 19.5" />
            </svg>
          </button>

          <button
            type="button"
            className="tb-btn theme"
            id="tb-theme"
            onClick={onToggleTheme}
            aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
          >
            <svg className="moon" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M19.5 14.2A8 8 0 0 1 9.8 4.5a8 8 0 1 0 9.7 9.7z" />
            </svg>
            <svg className="sun" viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="3.75" />
              <path d="M12 3.25v2M12 18.75v2M3.25 12h2M18.75 12h2M5.8 5.8l1.45 1.45M16.75 16.75l1.45 1.45M5.8 18.2l1.45-1.45M16.75 7.25l1.45-1.45" />
            </svg>
          </button>

          <span className="sep" aria-hidden="true" />
        </div>
      </div>

      <button
        type="button"
        className={`tb-btn menu${menuOpen ? " is-open" : ""}`}
        id="tb-menu"
        onClick={handleMenu}
        aria-label={menuOpen ? "Close menu" : "Menu"}
        aria-expanded={Boolean(menuOpen)}
      >
        <svg className="menu-glyph" viewBox="0 0 24 24" aria-hidden="true">
          <line className="m-top" x1="6" y1="8.75" x2="18" y2="8.75" />
          <line className="m-bot" x1="6" y1="15.25" x2="18" y2="15.25" />
        </svg>
      </button>
    </div>
  );
}
