import "./EducationCards.css";

const icons = {
  school: <><path d="M4 21V10l8-6 8 6v11M9 21v-6h6v6" /><circle cx="12" cy="10" r="1.5" /></>,
  trophy: <path d="M8 4h8v6a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 5M16 6h3a3 3 0 0 1-3 5M12 14v4M8 20h8" />,
  book: <path d="M12 6c-2-2-6-2-9-1v13c3-1 7-1 9 1 2-2 6-2 9-1V5c-3-1-7-1-9 1zM12 6v13" />,
  laptop: <><rect x="5" y="5" width="14" height="10" rx="1.5" /><path d="M3 19h18" /></>,
};

const DEFAULT_CARDS = [
  {
    id: "primary",
    icon: "school", status: "Completed", years: "2009 – 2015",
    title: "Primary Education", school: "Aditya Birla Public School", place: "Thummalapenta",
    text: "Built core skills in reading, writing and mathematics from KG through 5th grade.",
    score: "KG – 5th", detail: "Grades",
    tags: ["Foundation Skills", "Early Learning", "School Activities"],
    shortLabel: "Primary",
    backStats: [
      { label: "Grade", value: "5th" },
      { label: "Board", value: "CBSE" },
      { label: "Grades", value: "A+" },
    ],
    highlight: "Built foundational skills and early academic curiosity.",
  },
  {
    id: "secondary",
    icon: "trophy", status: "Completed", years: "2015 – 2019",
    title: "Secondary Education", school: "Viswabharathi High School", place: "Gudivada",
    text: "Earned a perfect GPA in board exams with strong basics in Maths, Science and English.",
    score: "10 / 10", detail: "GPA",
    tags: ["Perfect GPA", "Math & Science", "Extracurriculars"],
    shortLabel: "Secondary",
    backStats: [
      { label: "GPA", value: "10/10" },
      { label: "Board", value: "State" },
      { label: "Class", value: "1st" },
    ],
    highlight: "Achieved a perfect GPA in 10th grade board examinations.",
  },
  {
    id: "intermediate",
    icon: "book", status: "Completed", years: "2019 – 2022",
    title: "Intermediate (11th & 12th)", school: "Narayana Junior College", place: "Vijayawada",
    text: "Studied the MPC stream while preparing for the JEE and EAMCET entrance exams.",
    score: "92.7%", detail: "927 / 1000",
    tags: ["MPC Stream", "JEE / EAMCET", "Math & Physics"],
    shortLabel: "Intermediate",
    backStats: [
      { label: "Marks", value: "92.7%" },
      { label: "Stream", value: "MPC" },
      { label: "Board", value: "State" },
    ],
    highlight: "Maintained excellent academics while preparing for JEE and EAMCET.",
  },
  {
    id: "btech",
    icon: "laptop", status: "Pursuing", years: "2022 – 2026",
    title: "Bachelor of Technology", school: "VIT University", place: "Katpadi, Vellore",
    text: "B.Tech in Computer Science & Engineering, focused on DSA, software development and new technologies.",
    score: "8.7 / 10", detail: "CGPA",
    tags: ["CS & Engineering", "DSA & Dev", "Coding"],
    shortLabel: "B.Tech",
    backStats: [
      { label: "CGPA", value: "8.7" },
      { label: "Projects", value: "3" },
      { label: "Hackathons", value: "2" },
    ],
    highlight: "Actively involved in coding competitions and technical projects.",
  },
];

function resolveIconKey(raw) {
  if (raw.icon && icons[raw.icon]) return raw.icon;
  const cls = String(raw.icon_class || raw.id || "").toLowerCase();
  if (cls.includes("trophy")) return "trophy";
  if (cls.includes("book")) return "book";
  if (cls.includes("laptop") || cls.includes("btech")) return "laptop";
  return "school";
}

function splitScore(rawScore, raw) {
  const clean = String(rawScore || "").trim();
  if (!clean) {
    if (String(raw?.id || "").toLowerCase() === "primary" || /primary/i.test(raw?.title || "")) {
      return { score: "KG – 5th", detail: "Grades" };
    }
    return { score: "", detail: "" };
  }
  if (/^cbse\s+foundation$/i.test(clean)) return { score: "KG – 5th", detail: "Grades" };

  // Handle "92.7% — 927/1000" or "92.7% · 927/1000"
  const pairParts = clean.split(/\s*[·—–-]\s*(?=\d)/);
  if (pairParts.length === 2 && !/^\d{4}$/.test(pairParts[1].trim())) {
    return {
      score: pairParts[0].trim(),
      detail: pairParts[1].replace(/\s*\/\s*/, " / ").trim(),
    };
  }

  // Handle "CGPA: 8.7 / 10" or "GPA: 10/10"
  const prefixMatch = clean.match(/^([A-Za-z]+)\s*:\s*(.+)$/);
  if (prefixMatch) {
    return {
      score: prefixMatch[2].replace(/\.0(?=\s*\/)/, "").replace(/\s*\/\s*/, " / ").trim(),
      detail: prefixMatch[1].trim(),
    };
  }

  // Handle "10.0 / 10 GPA" or "8.7 / 10 CGPA"
  const gpaMatch = clean.match(/^([\d.]+\s*\/\s*[\d.]+)\s+(.+)$/);
  if (gpaMatch) {
    return {
      score: gpaMatch[1].replace(/\.0(?=\s*\/)/, "").replace(/\s*\/\s*/, " / ").trim(),
      detail: gpaMatch[2].trim(),
    };
  }

  return { score: clean, detail: "Standing" };
}

function normalizeItem(raw, i) {
  const isCurrent = raw.status === "Pursuing" || raw.id === "btech" || String(raw.year || raw.years || "").includes("2026");
  const tags = Array.isArray(raw.tags)
    ? raw.tags
    : Array.isArray(raw.highlights)
      ? raw.highlights
      : typeof raw.highlights === "string"
        ? raw.highlights.split(",").map((h) => h.trim()).filter(Boolean)
        : [];
  const parsed = raw.detail !== undefined
    ? { score: raw.score || "", detail: raw.detail || "" }
    : splitScore(raw.score, raw);

  return {
    key: raw.id || raw.title || i,
    icon: resolveIconKey(raw),
    status: isCurrent ? "Pursuing" : "Completed",
    years: raw.years || raw.year || "",
    title: raw.title || "",
    school: raw.school || raw.institution || "",
    place: raw.place || raw.location || "",
    text: raw.text || raw.description || "",
    score: parsed.score,
    detail: parsed.detail,
    tags: tags.slice(0, 3),
    shortLabel: raw.shortLabel || raw.short_label || "Milestone",
    backStats: raw.backStats || raw.back_stats || [],
    highlight: raw.highlight || raw.highlight_text || "",
  };
}

export default function EducationCards({
  items,
  activeIndex = 0,
  flippedIndex = null,
  onSelect,
  onStats,
  onCloseStats,
}) {
  const list = items && items.length > 0 ? items.map(normalizeItem) : DEFAULT_CARDS.map(normalizeItem);

  return (
    <div className="ec-grid">
      {list.map((e, i) => {
        const isActive = i === activeIndex;
        const isFlipped = i === flippedIndex;
        const hasBack = e.backStats.length > 0 || Boolean(e.highlight);

        return (
          <div key={e.key} className="ec-flip">
            <div className={isFlipped ? "ec-flip-inner is-flipped" : "ec-flip-inner"}>
              {/* FRONT FACE */}
              <article
                className={isActive ? "ec-card ec-face is-active" : "ec-card ec-face"}
                onClick={() => onSelect?.(i)}
              >
                <header className="ec-top">
                  <span className="ec-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
                      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icons[e.icon]}</svg>
                  </span>
                  <span className={e.status === "Pursuing" ? "ec-chip is-live" : "ec-chip"}>{e.status}</span>
                  <span className="ec-chip">{e.years}</span>
                </header>
                <h3>{e.title}</h3>
                <h4>{e.school}</h4>
                <small>{e.place}</small>
                <p className="ec-text">{e.text}</p>
                {e.score && (
                  <div className="ec-score"><b>{e.score}</b><span>{e.detail}</span></div>
                )}
                <ul className="ec-tags">{e.tags.map((t) => <li key={t}>{t}</li>)}</ul>
                <button
                  type="button"
                  className="ec-btn"
                  onClick={(ev) => {
                    ev.stopPropagation();
                    onStats?.(i);
                  }}
                >
                  Academic Stats ↻
                </button>
              </article>

              {/* BACK FACE */}
              {hasBack && (
                <div
                  className="ec-card ec-face ec-back"
                  onClick={() => onCloseStats?.()}
                  aria-hidden={!isFlipped}
                >
                  <header className="ec-back-head">
                    <div>
                      <span className="ec-back-kicker">{e.shortLabel}</span>
                      <h3>{e.title}</h3>
                      <small>{e.school}</small>
                    </div>
                    <button
                      type="button"
                      className="ec-close"
                      aria-label="Close academic stats"
                      onClick={(ev) => {
                        ev.stopPropagation();
                        onCloseStats?.();
                      }}
                    >
                      ×
                    </button>
                  </header>

                  {e.backStats.length > 0 && (
                    <div className="ec-stats">
                      {e.backStats.map((stat) => (
                        <div key={stat.label} className="ec-stat-cell">
                          <b>{stat.value}</b>
                          <span>{stat.label}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {e.highlight && <p className="ec-highlight">{e.highlight}</p>}

                  <button
                    type="button"
                    className="ec-btn ec-btn-return"
                    onClick={(ev) => {
                      ev.stopPropagation();
                      onCloseStats?.();
                    }}
                  >
                    Return to Overview ↺
                  </button>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
