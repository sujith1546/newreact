import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  IconCheck,
  IconRefresh,
  IconStar,
  IconStarFilled,
} from "@tabler/icons-react";
import usePortfolioRating from "../../hooks/usePortfolioRating";
import RatingModal from "../RatingModal";
import "./StatsBand.css";

const STATS = [
  { value: "8.7", label: "CGPA" },
  { value: "15+", label: "Certifications" },
  { value: "10+", label: "Apps built" },
];

export default function StatsBand() {
  const {
    average,
    total,
    mine,
    loading,
    loadError,
    reloadRatings,
    refreshSummary,
    saveRating,
  } = usePortfolioRating();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  const valueText = loadError || !total ? "–" : average.toFixed(1);
  const hasRating = !loading && !loadError && total > 0;
  const subLabel = loading
    ? "Rating"
    : loadError
      ? "Retry"
      : mine
        ? `You · ${mine}`
        : total
          ? "Rate now"
          : "Rate";
  const subTone = loading
    ? "is-loading"
    : loadError
      ? "is-error"
      : mine
        ? "is-done"
        : "is-cta";

  const ariaLabel = loading
    ? "Loading visitor rating"
    : loadError
      ? "Ratings unavailable. Tap to retry."
      : total
        ? `Visitor rating ${average.toFixed(1)} out of 5 from ${total} ${total === 1 ? "rating" : "ratings"}. ${mine ? `You rated ${mine} stars. Tap for details.` : "Tap to rate."}`
        : "No ratings yet. Tap to be the first to rate.";

  const handleClick = () => {
    if (loadError) {
      reloadRatings();
      return;
    }
    setOpen(true);
    refreshSummary();
  };

  return (
    <>
      <div className="stats-band" role="group" aria-label="Portfolio highlights and rating">
        <dl className="stats-band-list">
          {STATS.map((stat) => (
            <div className="stats-band-item" key={stat.label}>
              <dt className="stats-band-label">{stat.label}</dt>
              <dd className="stats-band-value">{stat.value}</dd>
            </div>
          ))}
        </dl>

        <button
          type="button"
          className={`stats-band-rating ${subTone}`}
          onClick={handleClick}
          disabled={loading}
          aria-busy={loading || undefined}
          aria-label={ariaLabel}
        >
          {loading ? (
            <span className="stats-band-skel is-pill" aria-hidden="true" />
          ) : (
            <span className={`stats-band-pill ${subTone}`}>
              {loadError ? (
                <IconRefresh size={10} stroke={2.4} aria-hidden="true" />
              ) : mine ? (
                <IconCheck size={10} stroke={2.8} aria-hidden="true" />
              ) : null}
              <span>{subLabel}</span>
            </span>
          )}
          <span className="stats-band-value">
            {loading ? (
              <span className="stats-band-skel" aria-hidden="true" />
            ) : (
              <>
                <span className="tnum">{valueText}</span>
                {!loadError &&
                  (hasRating ? (
                    <IconStarFilled
                      size={14}
                      className="stats-band-star is-filled"
                      aria-hidden="true"
                    />
                  ) : (
                    <IconStar
                      size={14}
                      stroke={2}
                      className="stats-band-star is-empty"
                      aria-hidden="true"
                    />
                  ))}
              </>
            )}
          </span>
        </button>
      </div>

      {open && typeof document !== "undefined" && createPortal(
        <RatingModal
          mine={mine}
          average={average}
          total={total}
          onSubmit={saveRating}
          onClose={() => setOpen(false)}
        />,
        document.body
      )}
    </>
  );
}
