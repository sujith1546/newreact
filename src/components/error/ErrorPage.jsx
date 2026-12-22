import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { motion, useReducedMotion } from "framer-motion";
import {
  IconRefresh,
  IconHome,
  IconArrowLeft,
  IconChevronDown,
} from "@tabler/icons-react";
import "./ErrorPage.css";

function detectVariant(error, explicitVariant) {
  if (explicitVariant) return explicitVariant;
  if (typeof navigator !== "undefined" && navigator.onLine === false) return "offline";
  const msg = String(error?.message || error || "");
  if (/ChunkLoadError|Failed to fetch dynamically imported module|Loading chunk|Importing a module script failed/i.test(msg)) {
    return "chunk";
  }
  if (/Failed to fetch|NetworkError|Load failed|ERR_INTERNET_DISCONNECTED/i.test(msg)) {
    return "offline";
  }
  if (/\b403\b|forbidden|unauthorized|access denied/i.test(msg)) {
    return "forbidden";
  }
  if (/\b500\b|internal server error/i.test(msg)) {
    return "server";
  }
  return "render";
}

const COPY = {
  render: {
    label: "render error",
    title: "A layer slipped out of place.",
    text: "Something on this page failed to load. Try again, or head back home.",
    primary: "reloadOrReset",
    secondary: "home",
  },
  "404": {
    label: "404",
    title: "This layer doesn't exist.",
    text: "The page you're looking for moved, was removed, or never existed.",
    primary: "home",
    secondary: "back",
  },
  chunk: {
    label: "chunk error",
    title: "A newer version is ready.",
    text: "This page couldn't load an updated file. Reload to grab the latest version.",
    primary: "reload",
    secondary: "home",
  },
  offline: {
    label: "offline",
    title: "You're offline.",
    text: "Check your internet connection and try again once you're back online.",
    primary: "reloadOrReset",
    secondary: "home",
  },
  forbidden: {
    label: "403",
    title: "This layer is locked.",
    text: "You don't have permission to view this page. Head back home or go back.",
    primary: "home",
    secondary: "back",
  },
  server: {
    label: "500",
    title: "Something broke on our side.",
    text: "The server hit an unexpected snag. Give it another try in a moment.",
    primary: "reloadOrReset",
    secondary: "home",
  },
  disabled: {
    label: "unavailable",
    title: "This layer is hidden.",
    text: "This section is temporarily unavailable. Head back home or get in touch.",
    primary: "home",
    secondary: "back",
  },
};

export default function ErrorPage({
  error,
  variant,
  code,
  title,
  text,
  primaryAction,
  secondaryAction,
  extra,
  topRight,
  resetErrorBoundary,
  fullscreen = true,
}) {
  const [open, setOpen] = useState(false);
  const still = useReducedMotion();
  const path = typeof window !== "undefined" ? window.location.pathname : "/";
  const kind = detectVariant(error, variant);
  const preset = COPY[kind] || COPY.render;

  useEffect(() => {
    if (!fullscreen || typeof document === "undefined") return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [fullscreen]);

  const rise = (delay) => ({
    initial: still ? false : { opacity: 0, y: 14 },
    animate: { opacity: 1, y: 0 },
    transition: { delay, duration: 0.45, ease: "easeOut" },
  });

  const handleReloadOrReset = () => {
    if (typeof resetErrorBoundary === "function") {
      resetErrorBoundary();
      return;
    }
    window.location.reload();
  };

  const handleGoHome = () => {
    window.location.assign("/home");
  };

  const handleGoBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      window.history.back();
    } else {
      window.location.assign("/home");
    }
  };

  const makeAction = (spec) => {
    if (spec === "reload") {
      return { label: "Reload page", icon: IconRefresh, onClick: () => window.location.reload() };
    }
    if (spec === "reloadOrReset") {
      return { label: "Try again", icon: IconRefresh, onClick: handleReloadOrReset };
    }
    if (spec === "back") {
      return { label: "Go back", icon: IconArrowLeft, onClick: handleGoBack };
    }
    return { label: "Go home", icon: IconHome, onClick: handleGoHome };
  };

  const primary = primaryAction || makeAction(preset.primary);
  const secondary = secondaryAction || makeAction(preset.secondary);
  const PrimaryIcon = primary.icon || IconHome;
  const SecondaryIcon = secondary.icon || IconArrowLeft;

  const page = (
    <main className={fullscreen ? "err" : "err err-inline"} role={kind === "404" ? "main" : "alert"}>
      {topRight && <div className="err-top-right">{topRight}</div>}
      <div className="err-inner">
        <motion.svg {...rise(0)} className="err-art" viewBox="0 0 180 150" aria-hidden="true">
          <path d="M30 100L90 70L150 100L90 130Z" />
          <path d="M30 100V110L90 140L150 110V100L90 130Z" />
          <g transform="translate(14 0)">
            <motion.path
              className="err-loose"
              d="M30 70L90 40L150 70L90 100Z"
              animate={still ? undefined : { y: [0, -7, 0] }}
              transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
            />
          </g>
          <path d="M30 42L90 12L150 42L90 72Z" />
          <path d="M30 42V50L90 80L150 50V42L90 72Z" />
          <circle className="err-dot" cx="90" cy="42" r="5" />
        </motion.svg>

        <motion.p {...rise(0.08)} className="err-code">
          {code || `${preset.label} · ${path}`}
        </motion.p>
        <motion.h1 {...rise(0.14)}>{title || preset.title}</motion.h1>
        <motion.p {...rise(0.2)} className="err-text">{text || preset.text}</motion.p>

        {extra && (
          <motion.div {...rise(0.23)} className="err-extra">
            {extra}
          </motion.div>
        )}

        <motion.div {...rise(0.26)} className="err-actions">
          <button type="button" className="err-btn primary" onClick={primary.onClick}>
            <PrimaryIcon size={16} aria-hidden="true" /> {primary.label}
          </button>
          <button type="button" className="err-btn" onClick={secondary.onClick}>
            <SecondaryIcon size={16} aria-hidden="true" /> {secondary.label}
          </button>
        </motion.div>

        {import.meta.env.DEV && error && (
          <div className="err-details">
            <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
              <IconChevronDown size={16} className={open ? "flip" : ""} aria-hidden="true" />
              {open ? "Hide" : "Show"} error details
            </button>
            {open && <pre>{error.stack || String(error)}</pre>}
          </div>
        )}
      </div>
    </main>
  );

  if (!fullscreen) return page;
  return typeof document !== "undefined" ? createPortal(page, document.body) : page;
}
