import { IconSearch, IconSun, IconMoon, IconMenu2, IconX } from "@tabler/icons-react";
import "./HeaderActions.css";

export default function HeaderActions({ theme, menuOpen, onSearch, onToggleTheme, onMenu }) {
  const dark = theme === "dark";
  const icon = { size: 19, stroke: 1.75, "aria-hidden": true };

  return (
    <div className="hdr-actions">
      <button type="button" onClick={onSearch} aria-label="Search">
        <IconSearch {...icon} />
      </button>
      <button type="button" onClick={onToggleTheme}
        aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}>
        {dark ? <IconSun {...icon} /> : <IconMoon {...icon} />}
      </button>
      <button type="button" onClick={onMenu} className={menuOpen ? "is-active" : ""}
        aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen}>
        {menuOpen ? <IconX {...icon} /> : <IconMenu2 {...icon} />}
      </button>
    </div>
  );
}
