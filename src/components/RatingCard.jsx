import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { supabase } from "../lib/supabaseClient";
import RatingCardView from "./RatingCardView";
import RatingModal from "./RatingModal";

const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const save = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } };

async function getSummary() {
  const { data, error } = await supabase.rpc("rating_summary");
  if (error) throw error;
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) throw new Error("Missing rating summary");
  return { average: Number(row.average) || 0, total: Number(row.total) || 0 };
}

export default function RatingCard() {
  const [average, setAverage] = useState(0);
  const [total, setTotal] = useState(0);
  const [mine, setMine] = useState(() => Number(read("myRating")) || 0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [open, setOpen] = useState(false);

  const reloadRatings = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const summary = await getSummary();
      setAverage(summary.average);
      setTotal(summary.total);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reloadRatings();
  }, [reloadRatings]);

  useEffect(() => {
    if (!open) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  const saveRating = useCallback(async (stars) => {
    let id = read("voterId");
    if (!id) {
      id = crypto.randomUUID();
      save("voterId", id);
    }
    const { error: saveError } = await supabase.from("ratings").insert({ voter_id: id, stars });
    if (saveError) {
      if (saveError.code === "23505") {
        // Browser already has a vote on record; refresh summary and surface error
        getSummary()
          .then((s) => { setAverage(s.average); setTotal(s.total); })
          .catch(() => {});
      }
      throw saveError;
    }
    save("myRating", String(stars));
    setMine(stars);
    try {
      const summary = await getSummary();
      setAverage(summary.average);
      setTotal(summary.total);
    } catch {
      // Keep vote confirmation visible even if immediate summary refresh fails
      setTotal((prev) => prev + 1);
      setAverage((prev) => (total > 0 ? ((prev * total) + stars) / (total + 1) : stars));
    }
  }, [total]);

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
          getSummary()
            .then((s) => { setAverage(s.average); setTotal(s.total); setLoadError(false); })
            .catch(() => {});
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
