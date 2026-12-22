const css = `
.rv{box-sizing:border-box;display:flex;flex-direction:column;gap:9px;width:100%;height:100%;min-height:124px;padding:16px 17px 14px;text-align:left;font:inherit;color:#111827;background:#fff;border:1px solid #e5e7eb;border-radius:12px;cursor:pointer;transition:border-color .2s,box-shadow .2s,transform .2s}
.rv:hover,.rv:focus-visible{border-color:#93b4f8;box-shadow:0 8px 20px rgba(17,24,39,.08);transform:translateY(-2px)}
.rv-row{display:flex;justify-content:space-between;align-items:center;gap:8px;width:100%}
.rv-title{font-size:14px;font-weight:700}
.rv-badge{font-size:11px;font-weight:600;border-radius:99px;padding:3px 9px;background:#f3f4f6;color:#4b5563;white-space:nowrap}
.rv-badge.done{background:#ecfdf5;color:#047857}
.rv-badge.new{background:#eff6ff;color:#1d4ed8}
.rv-score{display:flex;align-items:center;gap:10px}
.rv-score b{font-size:28px;line-height:1;letter-spacing:-.02em}
.rv-stars{position:relative;font-size:17px;letter-spacing:2px;line-height:1;color:#e5e7eb;white-space:nowrap}
.rv-stars i{position:absolute;left:0;top:0;overflow:hidden;font-style:normal;color:#f59e0b}
.rv-meta{font-size:12px;color:#6b7280}
.rv-cta{font-size:12px;font-weight:600;color:#2563eb;white-space:nowrap}
.rv:hover .rv-cta span{display:inline-block;transform:translateX(3px)}
.rv-cta span{transition:transform .2s}
.rv-sk{display:block;height:12px;border-radius:6px;background:#eef0f3;animation:rv-p 1.2s ease-in-out infinite}
.dark .rv,[data-theme="dark"] .rv{background:#111318;color:#f3f4f6;border-color:#272a33}
@keyframes rv-p{50%{opacity:.45}}
@media(prefers-reduced-motion:reduce){.rv,.rv *{animation:none!important;transition:none!important}}
`;

export default function RatingCardView({ average = 0, total = 0, mine = 0, loading, error, onOpen, onRetry }) {
  if (loading)
    return (
      <div className="rv" aria-busy="true" aria-label="Loading ratings"><style>{css}</style>
        <i className="rv-sk" style={{ width: "40%" }} />
        <i className="rv-sk" style={{ width: "70%", height: 26 }} />
        <i className="rv-sk" style={{ width: "55%", marginTop: "auto" }} />
      </div>
    );

  const badge = error ? ["Offline", ""] : mine ? [`✓ You: ${mine}★`, "done"] : total ? ["Not rated", ""] : ["New", "new"];
  const meta = error ? "Couldn't load ratings" : total ? `${total} ${total === 1 ? "rating" : "ratings"}` : "No ratings yet";
  const action = error ? "Retry" : mine ? "View details" : total ? "Rate now" : "Be the first";

  return (
    <button type="button" className="rv" onClick={error ? onRetry : onOpen}>
      <style>{css}</style>
      <span className="rv-row">
        <span className="rv-title">Visitor rating</span>
        <span className={`rv-badge ${badge[1]}`}>{badge[0]}</span>
      </span>
      <span className="rv-score">
        <b>{!error && total ? average.toFixed(1) : "–"}</b>
        <span className="rv-stars" aria-hidden="true">★★★★★
          <i style={{ width: `${!error && total ? (average / 5) * 100 : 0}%` }}>★★★★★</i>
        </span>
      </span>
      <span className="rv-row" style={{ marginTop: "auto" }}>
        <span className="rv-meta">{meta}</span>
        <span className="rv-cta">{action} <span>→</span></span>
      </span>
    </button>
  );
}
