import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { IconSun, IconMoon, IconHome, IconArrowLeft } from "@tabler/icons-react";
import ErrorPage from "../components/error/ErrorPage";

const ROUTES = [
  { path: "/home", label: "Home" },
  { path: "/about", label: "About" },
  { path: "/skills", label: "Skills" },
  { path: "/projects", label: "Projects" },
  { path: "/education", label: "Education" },
  { path: "/experience", label: "Experience" },
  { path: "/certifications", label: "Certifications" },
  { path: "/moments", label: "Moments" },
  { path: "/contact", label: "Contact" },
];

function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, (_, i) =>
    Array.from({ length: n + 1 }, (__, j) => (i === 0 ? j : j === 0 ? i : 0))
  );
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] =
        a[i - 1] === b[j - 1]
          ? dp[i - 1][j - 1]
          : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[m][n];
}

function getSuggestions(brokenPath) {
  const clean = brokenPath.toLowerCase().replace(/\/$/, "") || "/";
  return ROUTES.map((route) => {
    const dist = levenshtein(clean, route.path.toLowerCase());
    const longest = Math.max(clean.length, route.path.length, 1);
    return { ...route, score: Math.round((1 - dist / longest) * 100) };
  })
    .filter((r) => r.score >= 30)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2);
}

export default function NotFound() {
  const navigate = useNavigate();
  const brokenPath = typeof window !== "undefined" ? window.location.pathname : "/";
  const suggestions = getSuggestions(brokenPath);

  const [theme, setTheme] = useState(
    () => (typeof document !== "undefined" && document.documentElement.getAttribute("data-theme")) ||
      localStorage.getItem("theme") ||
      "light"
  );

  useEffect(() => {
    document.title = "404 · Page not found | Sujith Thota";
    localStorage.setItem("theme", theme);
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  const toggleTheme = () => setTheme((t) => (t === "light" ? "dark" : "light"));

  return (
    <ErrorPage
      variant="404"
      code={`404 · ${brokenPath}`}
      topRight={
        <button
          type="button"
          className="err-icon-btn"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
        >
          {theme === "light" ? <IconMoon size={18} aria-hidden="true" /> : <IconSun size={18} aria-hidden="true" />}
        </button>
      }
      extra={
        suggestions.length > 0 ? (
          <>
            <span className="err-suggest-label">Did you mean</span>
            {suggestions.map((s) => (
              <button
                key={s.path}
                type="button"
                className="err-chip"
                onClick={() => navigate(s.path)}
              >
                {s.path}
              </button>
            ))}
          </>
        ) : null
      }
      primaryAction={{
        label: "Go home",
        icon: IconHome,
        onClick: () => navigate("/home"),
      }}
      secondaryAction={{
        label: "Go back",
        icon: IconArrowLeft,
        onClick: () => (window.history.length > 1 ? navigate(-1) : navigate("/home")),
      }}
    />
  );
}
