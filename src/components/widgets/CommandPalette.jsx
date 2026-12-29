import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useNavigate, useLocation } from "react-router-dom";
import {
  Atom,
  ArrowUpRight,
  Award,
  Briefcase,
  ChevronRight,
  Code2,
  FileText,
  FolderKanban,
  GitBranch,
  GraduationCap,
  Home,
  Link2,
  Mail,
  Search,
  Sparkles,
  SunMoon,
  User,
  X,
  Zap,
} from "lucide-react";
import { useTheme } from "../../context/ThemeContext";
import { useIsland } from "../../context/IslandContext";
import useModuleStatus from "../../hooks/useModuleStatus";
import { acquireBodyScrollLock } from "../../lib/bodyScrollLock";
import { useReducedMotion } from "../../styles/motion";
import haptic from "../../lib/haptics";

const GITHUB_USERNAME = "sujith1546";

const NAV_ITEMS = [
  { id: "home", label: "Home", section: "home", icon: "home", num: "00" },
  { id: "about", label: "About Me", section: "about", icon: "user", num: "01" },
  { id: "skills", label: "Skills & Stack", section: "skills", icon: "bolt", num: "02" },
  { id: "projects", label: "Projects", section: "projects", icon: "folder", num: "03" },
  { id: "experience", label: "Experience", section: "experience", icon: "briefcase", num: "04" },
  { id: "education", label: "Education", section: "education", icon: "book", num: "05" },
  { id: "certifications", label: "Certifications", section: "certifications", icon: "badge", num: "06" },
  { id: "moments", label: "Moments", section: "moments", icon: "spark", num: "07" },
  { id: "contact", label: "Contact", section: "contact", icon: "mail", num: "08" },
].map((i) => ({ ...i, group: "Navigation" }));

const STATIC_PROJECTS = [
  {
    id: "sms-finance",
    label: "SMS Finance Analyzer",
    meta: "RAG · Gemini",
    detail: "Privacy-first RAG pipeline using Gemini 2.5 Flash and ChromaDB to analyze financial SMS patterns.",
    tags: ["Python", "ChromaDB", "Gemini API", "Streamlit", "FastAPI"],
    section: "projects",
    icon: "folder",
  },
  {
    id: "financial-sentiment",
    label: "Financial Sentiment Analysis",
    meta: "FinBERT · 87%",
    detail: "Fine-tuned a pre-trained FinBERT model on 20,000+ financial news articles to achieve 87% accuracy.",
    tags: ["Python", "TensorFlow", "FinBERT", "NLP", "Machine Learning"],
    section: "projects",
    icon: "folder",
  },
  {
    id: "retail-spend-prediction",
    label: "Online Retail Spend Prediction",
    meta: "ML · 0.883 R²",
    detail: "Engineered ML pipeline on 397k+ transactions to predict customer spend, achieving R2 of 0.883.",
    tags: ["Python", "Scikit-learn", "XGBoost", "LightGBM"],
    section: "projects",
    icon: "folder",
  },
].map((i) => ({ ...i, group: "Projects" }));

const ACTIONS = [
  { id: "resume", label: "Resume", meta: "PDF", run: "resume", icon: "file", toast: "Opening resume…" },
  { id: "email", label: "Copy email", meta: "Clipboard", run: "copy-email", icon: "mail", toast: "Email copied" },
  { id: "theme", label: "Switch theme", meta: "Light / Dark", run: "theme", icon: "moon", toast: "Theme updated" },
  { id: "github", label: "GitHub profile", meta: `@${GITHUB_USERNAME}`, run: "open-github", icon: "code", toast: "Opening GitHub…" },
  { id: "link", label: "Copy page link", meta: "Share URL", run: "copy-link", icon: "link", toast: "Link copied" },
].map((i) => ({ ...i, group: "Quick Actions" }));

const AI_PRESETS = [
  { id: "ai-best-project", label: "What's your best project?", meta: "Atom AI", query: "What's your best project?", icon: "atom" },
  { id: "ai-contact", label: "How can I contact you?", meta: "Atom AI", query: "How can I contact you?", icon: "atom" },
  { id: "ai-internship", label: "Are you open to full-time roles?", meta: "Atom AI", query: "Are you open to internships?", icon: "atom" },
].map((i) => ({ ...i, group: "Ask AI" }));

const FILTER_TABS = [
  { id: "all", label: "All" },
  { id: "nav", label: "Pages" },
  { id: "project", label: "Projects" },
  { id: "actions", label: "Actions" },
  { id: "ai", label: "AI" },
];

const ICON_COMPONENTS = {
  home: Home,
  user: User,
  bolt: Zap,
  folder: FolderKanban,
  book: GraduationCap,
  briefcase: Briefcase,
  badge: Award,
  mail: Mail,
  file: FileText,
  moon: SunMoon,
  code: Code2,
  link: Link2,
  spark: Sparkles,
  atom: Atom,
  repo: GitBranch,
};

function ItemIcon({ name, size = 14 }) {
  const Icon = ICON_COMPONENTS[name] || Sparkles;
  return <Icon size={size} strokeWidth={1.75} aria-hidden="true" />;
}

function fuzzyScore(query, target) {
  const q = query.toLowerCase();
  const t = target.toLowerCase();
  let qi = 0;
  let score = 0;
  let lastMatch = -1;
  const matchedIndices = [];
  for (let ti = 0; ti < t.length && qi < q.length; ti++) {
    if (t[ti] === q[qi]) {
      score += lastMatch === ti - 1 ? 3 : 1;
      matchedIndices.push(ti);
      lastMatch = ti;
      qi++;
    }
  }
  if (qi < q.length) return null;
  return { score, matchedIndices };
}

function Highlighted({ text, indices }) {
  if (!indices || indices.length === 0) return <>{text}</>;
  const set = new Set(indices);
  return (
    <>
      {text.split("").map((ch, i) =>
        set.has(i) ? (
          <mark key={i} className="cmdk-mark">{ch}</mark>
        ) : (
          <span key={i}>{ch}</span>
        )
      )}
    </>
  );
}

function logAnalytics(action, detail) {
  window.dispatchEvent(new CustomEvent("cmdk-analytics", { detail: { action, detail, at: Date.now() } }));
}

function askAI(query) {
  window.dispatchEvent(new CustomEvent("trigger-chatbot", { detail: { query } }));
  try {
    const history = JSON.parse(localStorage.getItem("cmdk_ai_history") || "[]");
    localStorage.setItem(
      "cmdk_ai_history",
      JSON.stringify([query, ...history.filter((q) => q !== query)].slice(0, 5))
    );
  } catch {
    // Ignore storage restrictions
  }
}

function getRecents() {
  try { return JSON.parse(localStorage.getItem("cmdk_recents") || "[]"); } catch { return []; }
}

function addRecent(id) {
  try {
    const recents = getRecents().filter((r) => r !== id);
    recents.unshift(id);
    localStorage.setItem("cmdk_recents", JSON.stringify(recents.slice(0, 5)));
  } catch {
    // Ignore storage restrictions
  }
}

function useDebouncedGithubRepos(term, active) {
  const [repos, setRepos] = useState([]);
  const cache = useRef({});

  useEffect(() => {
    if (!active || !term || term.length < 2) {
      if (!active) setRepos([]);
      return undefined;
    }
    if (cache.current[term]) {
      setRepos(cache.current[term]);
      return undefined;
    }
    const handle = setTimeout(async () => {
      try {
        const res = await fetch(
          `https://api.github.com/search/repositories?q=${encodeURIComponent(term)}+user:${GITHUB_USERNAME}&per_page=5`
        );
        if (!res.ok) return;
        const data = await res.json();
        const mapped = (data.items || []).map((r) => ({
          id: `gh-${r.id}`,
          label: r.name,
          meta: r.language || "Repo",
          detail: r.description || "No description provided.",
          tags: [r.language, `★ ${r.stargazers_count}`].filter(Boolean),
          section: "projects",
          icon: "repo",
          group: "Repositories",
          externalUrl: r.html_url,
        }));
        cache.current[term] = mapped;
        setRepos(mapped);
      } catch {
        // Fail silently
      }
    }, 350);
    return () => clearTimeout(handle);
  }, [term, active]);

  return repos;
}

export default function CommandPalette() {
  const { toggleTheme } = useTheme();
  const { triggerIsland, triggerStepProgress } = useIsland();
  const { isModuleEnabled, notifyModuleDisabled } = useModuleStatus();
  const reduced = useReducedMotion();
  const navigate = useNavigate();
  const location = useLocation();
  const publicPaths = [
    "/", "/home", "/about", "/skills", "/projects",
    "/education", "/experience", "/certifications", "/moments", "/contact",
  ];
  const isMainPage = publicPaths.includes(location.pathname);
  const currentSection = location.pathname === "/" ? "home" : location.pathname.replace(/^\//, "").split("/")[0];

  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState("all");
  const [selected, setSelected] = useState(0);
  const [toast, setToast] = useState(null);
  const inputRef = useRef(null);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsOpen((o) => !o);
      }
      if (e.key === "Escape" && isOpen) setIsOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen]);

  useEffect(() => {
    const handleToggle = () => setIsOpen((o) => !o);
    window.addEventListener("toggle-command-palette", handleToggle);
    return () => window.removeEventListener("toggle-command-palette", handleToggle);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      setQuery("");
      setTab("all");
      return undefined;
    }
    logAnalytics("open", "cmd-k");
    const releaseScroll = acquireBodyScrollLock();
    const focusTimer = setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 60);
    return () => {
      clearTimeout(focusTimer);
      releaseScroll();
    };
  }, [isOpen]);

  useEffect(() => {
    if (!toast) return undefined;
    const handle = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(handle);
  }, [toast]);

  const prefixMode = query.startsWith(">") ? "nav"
    : query.startsWith("#") ? "project"
    : query.startsWith("?") ? "ai-raw"
    : query.startsWith("/") ? "help"
    : null;

  const mode = prefixMode || tab;
  const searchText = prefixMode ? query.slice(1).trimStart() : query.trimStart();
  const ghRepos = useDebouncedGithubRepos(searchText, mode === "project");

  const results = useMemo(() => {
    if (mode === "help" || mode === "ai-raw") return [];

    const ALL_ITEMS = [...NAV_ITEMS, ...STATIC_PROJECTS, ...ACTIONS, ...AI_PRESETS];

    if (!searchText) {
      if (mode === "nav") return NAV_ITEMS.map((r) => ({ ...r, matchedIndices: [] }));
      if (mode === "project") return STATIC_PROJECTS.map((r) => ({ ...r, matchedIndices: [] }));
      if (mode === "actions") return ACTIONS.map((r) => ({ ...r, matchedIndices: [] }));
      if (mode === "ai") return AI_PRESETS.map((r) => ({ ...r, matchedIndices: [] }));
      return [...NAV_ITEMS, ACTIONS[0], ACTIONS[1], ACTIONS[2]].map((r) => ({ ...r, matchedIndices: [] }));
    }

    const pool = mode === "nav" ? NAV_ITEMS
      : mode === "project" ? [...STATIC_PROJECTS, ...ghRepos]
      : mode === "actions" ? ACTIONS
      : mode === "ai" ? AI_PRESETS
      : ALL_ITEMS;

    const scored = pool
      .map((item) => {
        const m = fuzzyScore(searchText, item.label);
        if (m) return { ...item, score: m.score + 2, matchedIndices: m.matchedIndices };
        const metaMatch = item.meta && fuzzyScore(searchText, item.meta);
        if (metaMatch) return { ...item, score: metaMatch.score, matchedIndices: [] };
        return null;
      })
      .filter(Boolean)
      .sort((a, b) => b.score - a.score)
      .slice(0, 9);

    if ((mode === "all" || mode === "ai") && searchText.trim().length > 0) {
      scored.push({
        id: "ask-ai-live",
        label: `Ask Atom AI: “${searchText.trim()}”`,
        meta: "Chat",
        query: searchText.trim(),
        icon: "atom",
        group: "Ask AI",
        matchedIndices: [],
        isAiLive: true,
      });
    }

    return scored;
  }, [searchText, mode, ghRepos]);

  useEffect(() => setSelected(0), [query, tab]);

  const runAction = (action) => {
    switch (action) {
      case "resume":
        triggerIsland({
          title: "Downloading Resume...",
          subtitle: "Sujith_Thota_Resume.pdf",
          color: "#10b981",
          duration: 3000,
        });
        window.dispatchEvent(new CustomEvent("open-resume"));
        break;
      case "theme":
        toggleTheme();
        triggerIsland({
          title: "System Theme Toggled",
          subtitle: "Updated dark/light preference",
          color: "#3b82f6",
          duration: 2500,
        });
        break;
      case "copy-email":
        navigator.clipboard?.writeText("sujithreddy1546@gmail.com");
        triggerStepProgress([
          { title: "Copying Email...", subtitle: "sujithreddy1546@gmail.com", color: "#3b82f6", duration: 1000, progress: 50 },
          { title: "Copied to Clipboard!", subtitle: "Ready to paste in your email client", color: "#10b981", duration: 2500, progress: 100 },
        ]);
        break;
      case "open-github":
        window.open(`https://github.com/${GITHUB_USERNAME}`, "_blank", "noopener");
        triggerIsland({
          title: "Opening GitHub Profile",
          subtitle: `github.com/${GITHUB_USERNAME}`,
          color: "#8b5cf6",
          duration: 2500,
        });
        break;
      case "copy-link":
        navigator.clipboard?.writeText(window.location.href);
        triggerIsland({
          title: "Section Link Copied!",
          subtitle: "Copied URL to clipboard",
          color: "#10b981",
          duration: 2500,
        });
        break;
      default:
        break;
    }
  };

  const handleRun = (item) => {
    haptic.light();
    addRecent(item.id);
    logAnalytics("run", item.label);
    if (item.externalUrl) {
      window.open(item.externalUrl, "_blank", "noopener");
    } else if (item.section) {
      if (!isModuleEnabled(item.section)) {
        notifyModuleDisabled(item.section);
        setIsOpen(false);
        return;
      }
      if (isMainPage) {
        window.dispatchEvent(new CustomEvent("navigate-section", { detail: { section: item.section } }));
      } else {
        navigate("/");
        setTimeout(() => {
          window.dispatchEvent(new CustomEvent("navigate-section", { detail: { section: item.section } }));
        }, 150);
      }
    }
    if (item.run) runAction(item.run);
    if (item.query) askAI(item.query);
    if (item.toast) setToast(item.toast);
    setIsOpen(false);
  };

  const handleKeyDown = (e) => {
    if (mode === "ai-raw") {
      if (e.key === "Enter" && searchText.trim()) {
        logAnalytics("ask-ai-raw", searchText.trim());
        askAI(searchText.trim());
        setIsOpen(false);
      }
      return;
    }
    if (mode === "help") return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelected((s) => Math.min(s + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelected((s) => Math.max(s - 1, 0));
    } else if (e.key === "Enter" && results[selected]) {
      handleRun(results[selected]);
    } else if (/^[1-9]$/.test(e.key) && !e.metaKey && !e.ctrlKey && !query) {
      const idx = parseInt(e.key, 10) - 1;
      if (results[idx]) {
        e.preventDefault();
        handleRun(results[idx]);
      }
    }
  };

  const handleTabClick = (id) => {
    haptic.light();
    setTab(id);
    if (prefixMode) setQuery(searchText);
    inputRef.current?.focus({ preventScroll: true });
  };

  const grouped = Object.entries(
    results.reduce((acc, item) => {
      (acc[item.group] = acc[item.group] || []).push(item);
      return acc;
    }, {})
  );

  const activeItem = results[selected];

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: reduced ? { duration: 0.01 } : { duration: 0.2, ease: [0.22, 1, 0.36, 1] } }}
            exit={{ opacity: 0, transition: reduced ? { duration: 0.01 } : { duration: 0.16, ease: [0.4, 0, 1, 1] } }}
            onClick={() => setIsOpen(false)}
            className="cmdk-overlay"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Search portfolio"
              onClick={(e) => e.stopPropagation()}
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: -10, scale: 0.98 }}
              animate={reduced ? { opacity: 1, transition: { duration: 0.01 } } : { opacity: 1, y: 0, scale: 1, transition: { duration: 0.26, ease: [0.22, 1, 0.36, 1] } }}
              exit={reduced ? { opacity: 0, transition: { duration: 0.01 } } : { opacity: 0, y: -8, scale: 0.985, transition: { duration: 0.16, ease: [0.4, 0, 1, 1] } }}
              className="cmdk-card"
              style={{ maxWidth: activeItem?.detail ? 740 : 540 }}
            >
              <div className="cmdk-left">
                <div className="cmdk-header">
                  <span className="cmdk-search-icon" aria-hidden="true">
                    <Search size={16} strokeWidth={1.9} />
                  </span>
                  <input
                    ref={inputRef}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Search portfolio"
                    className="cmdk-input"
                    enterKeyHint="go"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                  />
                  {query && (
                    <button
                      type="button"
                      className="cmdk-clear-btn"
                      onClick={() => {
                        setQuery("");
                        inputRef.current?.focus({ preventScroll: true });
                      }}
                      aria-label="Clear search"
                    >
                      <X size={13} strokeWidth={2} />
                    </button>
                  )}
                  <button
                    type="button"
                    className="cmdk-close-kbd"
                    onClick={() => setIsOpen(false)}
                    aria-label="Close search"
                  >
                    ESC
                  </button>
                  <button
                    type="button"
                    className="cmdk-close-btn"
                    onClick={() => setIsOpen(false)}
                    aria-label="Close search"
                  >
                    <X size={16} strokeWidth={1.85} />
                  </button>
                </div>

                <div className="cmdk-tabs" role="tablist" aria-label="Filter results">
                  {FILTER_TABS.map((t) => {
                    const isActive = mode === t.id || (t.id === "ai" && mode === "ai-raw");
                    return (
                      <button
                        key={t.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        className={`cmdk-tab${isActive ? " is-active" : ""}`}
                        onClick={() => handleTabClick(t.id)}
                      >
                        {t.label}
                        {isActive && (
                          <motion.span
                            layoutId="cmdk-tab-line"
                            className="cmdk-tab-line"
                            transition={reduced ? { duration: 0.01 } : { type: "spring", stiffness: 480, damping: 38 }}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="cmdk-list">
                  {mode === "help" ? (
                    <div className="cmdk-help">
                      <div><kbd>&gt;</kbd><span>Filter to pages</span></div>
                      <div><kbd>#</kbd><span>Search projects &amp; GitHub</span></div>
                      <div><kbd>?</kbd><span>Ask Atom AI directly</span></div>
                      <div><kbd>1–9</kbd><span>Jump to result when empty</span></div>
                      <div><kbd>esc</kbd><span>Close palette</span></div>
                    </div>
                  ) : mode === "ai-raw" ? (
                    <button
                      type="button"
                      className="cmdk-row is-selected"
                      onClick={() => {
                        if (!searchText.trim()) return;
                        logAnalytics("ask-ai-raw", searchText.trim());
                        askAI(searchText.trim());
                        setIsOpen(false);
                      }}
                    >
                      <span className="cmdk-ico">
                        <ItemIcon name="atom" size={14} />
                      </span>
                      <span className="cmdk-label">
                        {searchText.trim() ? `Ask Atom AI: “${searchText.trim()}”` : "Type a question for Atom AI"}
                      </span>
                      <ChevronRight size={14} className="cmdk-chev" aria-hidden="true" />
                    </button>
                  ) : results.length === 0 ? (
                    <div className="cmdk-empty">No results for “{query}”</div>
                  ) : (
                    grouped.map(([group, items]) => (
                      <div key={group} className="cmdk-group">
                        <p className="cmdk-group-title">{group}</p>
                        {items.map((item) => {
                          const idx = results.indexOf(item);
                          const isSelected = idx === selected;
                          const isCurrent = item.group === "Navigation" && item.section === currentSection;
                          return (
                            <button
                              type="button"
                              key={item.id}
                              onMouseEnter={() => setSelected(idx)}
                              onClick={() => handleRun(item)}
                              className={`cmdk-row${isSelected ? " is-selected" : ""}${isCurrent ? " is-current" : ""}`}
                            >
                              <span className="cmdk-ico">
                                <ItemIcon name={item.icon} size={14} />
                              </span>
                              <span className="cmdk-label">
                                <Highlighted text={item.label} indices={item.matchedIndices} />
                              </span>
                              {item.meta && !isCurrent && (
                                <span className="cmdk-meta">{item.meta}</span>
                              )}
                              {isCurrent && (
                                <span className="cmdk-current">
                                  <span className="cmdk-current-dot" aria-hidden="true" />
                                  Current
                                </span>
                              )}
                              {item.externalUrl ? (
                                <ArrowUpRight size={14} className="cmdk-chev" aria-hidden="true" />
                              ) : item.num ? (
                                <span className="cmdk-num">{item.num}</span>
                              ) : (
                                <ChevronRight size={14} className="cmdk-chev" aria-hidden="true" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    ))
                  )}
                </div>

                <div className="cmdk-footer">
                  <span><kbd>↑↓</kbd> move</span>
                  <span><kbd>↵</kbd> open</span>
                  <span><kbd>1–9</kbd> jump</span>
                  <span className="cmdk-footer-sep" aria-hidden="true" />
                  <span><kbd>&gt;</kbd> pages</span>
                  <span><kbd>#</kbd> projects</span>
                  <span><kbd>?</kbd> AI</span>
                </div>
              </div>

              {activeItem?.detail && (
                <aside className="cmdk-preview" aria-label="Result preview">
                  <span className="cmdk-preview-ico">
                    <ItemIcon name={activeItem.icon} size={16} />
                  </span>
                  <p className="cmdk-preview-title">{activeItem.label}</p>
                  <p className="cmdk-preview-detail">{activeItem.detail}</p>
                  {activeItem.tags && (
                    <div className="cmdk-preview-tags">
                      {activeItem.tags.map((t) => (
                        <span key={t} className="cmdk-preview-tag">{t}</span>
                      ))}
                    </div>
                  )}
                </aside>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 14 }}
            className="cmdk-toast"
            role="status"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>

      <style>{`
        .cmdk-overlay {
          --cp-accent: var(--primary-blue, var(--pcms-accent, #2563eb));
          --cp-surface: var(--bg-secondary, #ffffff);
          --cp-subtle: rgba(15, 23, 42, 0.04);
          --cp-hover: rgba(15, 23, 42, 0.045);
          --cp-line: var(--border-color, rgba(15, 23, 42, 0.09));
          --cp-hairline: rgba(15, 23, 42, 0.065);
          --cp-fg: var(--text-primary, #0f172a);
          --cp-sec: var(--text-secondary, #475569);
          --cp-mute: var(--text-muted, #64748b);

          position: fixed;
          inset: 0;
          z-index: 10000002;
          background: rgba(15, 23, 42, 0.28);
          backdrop-filter: blur(8px);
          -webkit-backdrop-filter: blur(8px);
          display: flex;
          align-items: flex-start;
          justify-content: center;
          padding: 13vh 16px 24px;
          box-sizing: border-box;
          font-family: var(--app-font, var(--font-sans, 'Inter', system-ui, sans-serif));
        }

        [data-theme="dark"] .cmdk-overlay,
        .dark .cmdk-overlay {
          --cp-surface: var(--bg-secondary, #16171b);
          --cp-subtle: rgba(255, 255, 255, 0.055);
          --cp-hover: rgba(255, 255, 255, 0.06);
          --cp-line: var(--border-color, rgba(255, 255, 255, 0.1));
          --cp-hairline: rgba(255, 255, 255, 0.07);
          --cp-fg: var(--text-primary, #f4f4f5);
          --cp-sec: var(--text-secondary, #cbd5e1);
          --cp-mute: var(--text-muted, #94a3b8);
          background: rgba(0, 0, 0, 0.52);
        }

        .cmdk-card {
          width: 100%;
          max-height: min(600px, calc(100dvh - 16vh));
          display: flex;
          background: var(--cp-surface);
          color: var(--cp-fg);
          border: 1px solid var(--cp-line);
          border-radius: 18px;
          box-shadow: 0 20px 56px -14px rgba(15, 23, 42, 0.2), 0 2px 6px rgba(15, 23, 42, 0.05);
          overflow: hidden;
          transition: max-width 0.22s cubic-bezier(0.22, 1, 0.36, 1);
          box-sizing: border-box;
        }

        [data-theme="dark"] .cmdk-card,
        .dark .cmdk-card {
          box-shadow: 0 24px 64px -12px rgba(0, 0, 0, 0.65), 0 1px 0 rgba(255, 255, 255, 0.05) inset;
        }

        .cmdk-left {
          flex: 1;
          display: flex;
          flex-direction: column;
          min-width: 0;
          min-height: 0;
        }

        .cmdk-header {
          display: flex;
          align-items: center;
          gap: 10px;
          height: 50px;
          padding: 0 12px 0 16px;
          flex-shrink: 0;
        }

        .cmdk-search-icon {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          color: var(--cp-mute);
          flex-shrink: 0;
        }

        .cmdk-input {
          flex: 1;
          min-width: 0;
          height: 100%;
          border: none;
          outline: none;
          background: transparent;
          color: var(--cp-fg);
          font: inherit;
          font-size: 14.5px;
          font-weight: 500;
          letter-spacing: -0.01em;
        }

        .cmdk-input::placeholder {
          color: var(--cp-mute);
          font-weight: 400;
        }

        .cmdk-clear-btn {
          width: 22px;
          height: 22px;
          border: 0;
          border-radius: 50%;
          background: var(--cp-subtle);
          color: var(--cp-mute);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          flex-shrink: 0;
          padding: 0;
          transition: color 0.15s ease, background-color 0.15s ease;
        }

        .cmdk-clear-btn:hover {
          color: var(--cp-fg);
          background: var(--cp-hover);
        }

        .cmdk-close-kbd {
          font-family: var(--font-mono, ui-monospace, monospace);
          font-size: 10px;
          font-weight: 600;
          letter-spacing: 0.04em;
          color: var(--cp-mute);
          border: 1px solid var(--cp-line);
          border-radius: 6px;
          padding: 3px 6px;
          background: transparent;
          cursor: pointer;
          flex-shrink: 0;
          line-height: 1.2;
          transition: color 0.15s ease, border-color 0.15s ease;
        }

        .cmdk-close-kbd:hover {
          color: var(--cp-fg);
          border-color: var(--cp-mute);
        }

        .cmdk-close-btn {
          display: none;
          width: 32px;
          height: 32px;
          border: 0;
          border-radius: 999px;
          background: transparent;
          color: var(--cp-sec);
          align-items: center;
          justify-content: center;
          cursor: pointer;
          flex-shrink: 0;
          padding: 0;
          -webkit-tap-highlight-color: transparent;
          transition: background-color 0.15s ease, color 0.15s ease;
        }

        .cmdk-close-btn:active {
          background: var(--cp-hover);
          color: var(--cp-fg);
        }

        /* Editorial underline filter bar */
        .cmdk-tabs {
          display: flex;
          align-items: center;
          gap: 18px;
          padding: 0 16px;
          border-bottom: 1px solid var(--cp-hairline);
          overflow-x: auto;
          scrollbar-width: none;
          flex-shrink: 0;
          -webkit-overflow-scrolling: touch;
        }

        .cmdk-tabs::-webkit-scrollbar {
          display: none;
        }

        .cmdk-tab {
          position: relative;
          flex-shrink: 0;
          height: 34px;
          padding: 0 1px;
          border: 0;
          background: transparent;
          color: var(--cp-mute);
          font: inherit;
          font-size: 12.5px;
          font-weight: 500;
          letter-spacing: -0.005em;
          cursor: pointer;
          white-space: nowrap;
          -webkit-tap-highlight-color: transparent;
          transition: color 0.16s ease;
        }

        .cmdk-tab:hover {
          color: var(--cp-sec);
        }

        .cmdk-tab.is-active {
          color: var(--cp-fg);
          font-weight: 600;
        }

        .cmdk-tab-line {
          position: absolute;
          left: 0;
          right: 0;
          bottom: 0;
          height: 1.5px;
          border-radius: 2px;
          background: var(--cp-fg);
        }

        /* Crisp single-line results list */
        .cmdk-list {
          flex: 1;
          min-height: 0;
          overflow-y: auto;
          overscroll-behavior: contain;
          -webkit-overflow-scrolling: touch;
          padding: 6px 8px 10px;
          display: flex;
          flex-direction: column;
        }

        .cmdk-group + .cmdk-group {
          margin-top: 6px;
          padding-top: 6px;
          border-top: 1px solid var(--cp-hairline);
        }

        .cmdk-group-title {
          font-size: 10px;
          font-weight: 600;
          margin: 4px 10px 4px;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          color: var(--cp-mute);
        }

        .cmdk-row {
          width: 100%;
          min-height: 40px;
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 6px 10px;
          border: 0;
          border-radius: 10px;
          background: transparent;
          color: var(--cp-fg);
          font: inherit;
          text-align: left;
          cursor: pointer;
          -webkit-tap-highlight-color: transparent;
          transition: background-color 0.14s ease, transform 0.12s ease;
        }

        .cmdk-row:active {
          transform: scale(0.99);
          background: var(--cp-hover);
        }

        .cmdk-row.is-selected {
          background: var(--cp-hover);
        }

        .cmdk-ico {
          width: 28px;
          height: 28px;
          border-radius: 8px;
          background: var(--cp-subtle);
          border: 1px solid var(--cp-hairline);
          color: var(--cp-sec);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          transition: color 0.14s ease, border-color 0.14s ease;
        }

        .cmdk-row.is-selected .cmdk-ico,
        .cmdk-row.is-current .cmdk-ico {
          color: var(--cp-accent);
          border-color: color-mix(in srgb, var(--cp-accent) 28%, transparent);
        }

        .cmdk-label {
          flex: 1;
          min-width: 0;
          font-size: 13.5px;
          font-weight: 500;
          letter-spacing: -0.01em;
          color: var(--cp-fg);
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .cmdk-row.is-current .cmdk-label {
          font-weight: 600;
        }

        .cmdk-mark {
          background: transparent;
          color: var(--cp-accent);
          font-weight: 600;
        }

        .cmdk-meta {
          font-size: 11.5px;
          font-weight: 400;
          color: var(--cp-mute);
          white-space: nowrap;
          flex-shrink: 0;
        }

        .cmdk-current {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          font-size: 11px;
          font-weight: 500;
          color: var(--cp-mute);
          white-space: nowrap;
          flex-shrink: 0;
        }

        .cmdk-current-dot {
          width: 5px;
          height: 5px;
          border-radius: 50%;
          background: var(--cp-accent);
        }

        .cmdk-num {
          font-family: var(--font-mono, ui-monospace, monospace);
          font-size: 11px;
          font-weight: 500;
          color: var(--cp-mute);
          opacity: 0.7;
          flex-shrink: 0;
          font-variant-numeric: tabular-nums;
        }

        .cmdk-chev {
          color: var(--cp-mute);
          opacity: 0.65;
          flex-shrink: 0;
        }

        .cmdk-footer {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 9px 16px;
          border-top: 1px solid var(--cp-hairline);
          font-size: 11px;
          color: var(--cp-mute);
          flex-shrink: 0;
        }

        .cmdk-footer-sep {
          width: 1px;
          height: 11px;
          background: var(--cp-line);
          margin: 0 2px;
        }

        .cmdk-footer kbd {
          font-family: var(--font-mono, ui-monospace, monospace);
          font-size: 10px;
          font-weight: 600;
          border: 1px solid var(--cp-line);
          border-radius: 4px;
          padding: 1px 4px;
          color: var(--cp-sec);
          margin-right: 4px;
        }

        .cmdk-preview {
          width: 236px;
          flex-shrink: 0;
          border-left: 1px solid var(--cp-hairline);
          padding: 20px 18px;
          display: flex;
          flex-direction: column;
          gap: 11px;
          background: var(--cp-subtle);
        }

        .cmdk-preview-ico {
          width: 32px;
          height: 32px;
          border-radius: 8px;
          border: 1px solid var(--cp-line);
          background: var(--cp-surface);
          color: var(--cp-sec);
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }

        .cmdk-preview-title {
          font-size: 14px;
          font-weight: 600;
          color: var(--cp-fg);
          letter-spacing: -0.015em;
          margin: 0;
        }

        .cmdk-preview-detail {
          font-size: 12.5px;
          color: var(--cp-sec);
          line-height: 1.55;
          margin: 0;
        }

        .cmdk-preview-tags {
          display: flex;
          flex-wrap: wrap;
          gap: 5px;
        }

        .cmdk-preview-tag {
          font-size: 10.5px;
          font-weight: 500;
          padding: 2px 8px;
          border-radius: 6px;
          background: var(--cp-surface);
          border: 1px solid var(--cp-line);
          color: var(--cp-sec);
        }

        .cmdk-empty {
          padding: 28px 16px;
          font-size: 13px;
          color: var(--cp-mute);
          text-align: center;
        }

        .cmdk-help {
          padding: 12px 10px;
          display: flex;
          flex-direction: column;
          gap: 8px;
          font-size: 12.5px;
          color: var(--cp-sec);
        }

        .cmdk-help > div {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .cmdk-help kbd {
          font-family: var(--font-mono, ui-monospace, monospace);
          font-size: 11px;
          font-weight: 600;
          min-width: 34px;
          text-align: center;
          color: var(--cp-fg);
          background: var(--cp-subtle);
          border: 1px solid var(--cp-line);
          border-radius: 6px;
          padding: 2px 6px;
        }

        .cmdk-toast {
          position: fixed;
          bottom: max(22px, env(safe-area-inset-bottom, 0px));
          left: 50%;
          transform: translateX(-50%);
          z-index: 10000003;
          background: var(--cp-fg, #0f172a);
          color: var(--cp-surface, #ffffff);
          border-radius: 999px;
          padding: 8px 16px;
          font-size: 12.5px;
          font-weight: 500;
          box-shadow: 0 8px 24px rgba(15, 23, 42, 0.22);
          white-space: nowrap;
        }

        @media (max-width: 900px) {
          .cmdk-overlay {
            padding: calc(12px + env(safe-area-inset-top, 0px)) 12px max(16px, env(safe-area-inset-bottom, 0px));
          }

          .cmdk-card {
            max-width: none !important;
            max-height: calc(100dvh - 28px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px));
            flex-direction: column;
            border-radius: 18px;
          }

          .cmdk-input {
            font-size: 16px;
          }

          .cmdk-close-kbd,
          .cmdk-footer,
          .cmdk-preview {
            display: none;
          }

          .cmdk-close-btn {
            display: inline-flex;
          }

          .cmdk-row {
            min-height: 42px;
          }

          /* Keep rows calm on touch without a stuck desktop hover row */
          .cmdk-row.is-selected {
            background: transparent;
          }

          .cmdk-row.is-selected:not(.is-current) .cmdk-ico {
            color: var(--cp-sec);
            border-color: var(--cp-hairline);
          }

          .cmdk-row:active {
            background: var(--cp-hover);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .cmdk-card,
          .cmdk-tab,
          .cmdk-row,
          .cmdk-ico {
            transition: none;
          }
        }
      `}</style>
    </>
  );
}
