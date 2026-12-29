import "./HeaderActions.css";

export default function HeaderActions({ theme, menuOpen, onSearch, onToggleTheme, onMenu }) {
  const dark = theme === "dark";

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
    <div className="tb" role="toolbar" aria-label="Header actions">
      <button
        type="button"
        id="tb-search"
        onClick={handleSearch}
        aria-label="Search"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="11" cy="11" r="6.5" />
          <path d="M16 16l4 4" />
        </svg>
      </button>

      <button
        type="button"
        className="theme"
        id="tb-theme"
        onClick={onToggleTheme}
        aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      >
        <svg className="moon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" />
        </svg>
        <svg className="sun" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4" />
        </svg>
      </button>

      <span className="sep" aria-hidden="true" />

      <button
        type="button"
        className={`menu${menuOpen ? " is-open" : ""}`}
        id="tb-menu"
        onClick={handleMenu}
        aria-label={menuOpen ? "Close menu" : "Menu"}
        aria-expanded={Boolean(menuOpen)}
      >
        <svg className="menu-glyph" viewBox="0 0 24 24" aria-hidden="true">
          <line className="m-top" x1="4.5" y1="8.5" x2="19.5" y2="8.5" />
          <line className="m-bot" x1="4.5" y1="15.5" x2="19.5" y2="15.5" />
        </svg>
      </button>
    </div>
  );
}
