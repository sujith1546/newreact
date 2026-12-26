import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";

const read = (k) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};

const save = (k, v) => {
  try {
    localStorage.setItem(k, v);
  } catch {
    // Private browsing mode
  }
};

const RATING_SYNC_EVENT = "portfolio-rating-updated";

async function getSummary() {
  const { data, error } = await supabase.rpc("rating_summary");
  if (error) throw error;
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) throw new Error("Missing rating summary");
  return { average: Number(row.average) || 0, total: Number(row.total) || 0 };
}

export default function usePortfolioRating() {
  const [average, setAverage] = useState(0);
  const [total, setTotal] = useState(0);
  const [mine, setMine] = useState(() => Number(read("myRating")) || 0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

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

  const refreshSummary = useCallback(() => {
    getSummary()
      .then((summary) => {
        setAverage(summary.average);
        setTotal(summary.total);
        setLoadError(false);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    reloadRatings();
  }, [reloadRatings]);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const onSync = (e) => {
      const detail = e?.detail;
      if (!detail) return;
      if (typeof detail.mine === "number") setMine(detail.mine);
      if (typeof detail.average === "number") setAverage(detail.average);
      if (typeof detail.total === "number") setTotal(detail.total);
      setLoadError(false);
    };
    window.addEventListener(RATING_SYNC_EVENT, onSync);
    return () => window.removeEventListener(RATING_SYNC_EVENT, onSync);
  }, []);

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
        refreshSummary();
      }
      throw saveError;
    }

    save("myRating", String(stars));
    setMine(stars);

    let nextAverage = stars;
    let nextTotal = total + 1;
    try {
      const summary = await getSummary();
      nextAverage = summary.average;
      nextTotal = summary.total;
    } catch {
      // Keep vote confirmation visible even if immediate summary refresh fails
      nextAverage = total > 0 ? ((average * total) + stars) / (total + 1) : stars;
    }

    setAverage(nextAverage);
    setTotal(nextTotal);
    setLoadError(false);
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent(RATING_SYNC_EVENT, {
          detail: { mine: stars, average: nextAverage, total: nextTotal },
        })
      );
    }
  }, [average, total, refreshSummary]);

  return {
    average,
    total,
    mine,
    loading,
    loadError,
    reloadRatings,
    refreshSummary,
    saveRating,
  };
}
