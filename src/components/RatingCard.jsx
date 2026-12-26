import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import usePortfolioRating from "../hooks/usePortfolioRating";
import RatingCardView from "./RatingCardView";
import RatingModal from "./RatingModal";

export default function RatingCard() {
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

  return (
    <>
      <RatingCardView
        average={average}
        total={total}
        mine={mine}
        loading={loading}
        error={loadError}
        onOpen={() => {
          setOpen(true);
          refreshSummary();
        }}
        onRetry={reloadRatings}
      />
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
