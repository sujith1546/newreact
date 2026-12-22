import { useCallback, useEffect, useState } from "react";
import { supabase, safeRemoveChannel } from "../lib/supabaseClient";

function normalizeType(rawCategory) {
  const value = String(rawCategory || "").trim().toLowerCase();
  if (value === "fix" || value === "bugfix" || value === "bug") return "Fix";
  if (value === "design" || value === "improvement" || value === "ui" || value === "polish") {
    return "Design";
  }
  return "Feature";
}

function normalizeRow(row) {
  return {
    id: row.id,
    type: normalizeType(row.type || row.category),
    title: row.title || row.label || row.version || "Website update",
    body: row.body || row.description || "",
    created_at: row.created_at || row.date || new Date().toISOString(),
  };
}

export default function useUpdates() {
  const [items, setItems] = useState([]);
  const [live, setLive] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from("updates")
      .select("id, category, title, description, published, created_at, version, label")
      .eq("published", true)
      .order("created_at", { ascending: false })
      .limit(100);

    if (!error && Array.isArray(data)) {
      setItems(data.map(normalizeRow));
    }
  }, []);

  useEffect(() => {
    let active = true;
    load();
    // Unique channel name prevents React StrictMode remounts from colliding with a joining channel
    const channelName = `whats-new-updates-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const channel = supabase
      .channel(channelName)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "updates" },
        () => { if (active) load(); }
      )
      .subscribe((status) => {
        if (!active) return;
        setLive(status === "SUBSCRIBED");
        if (status === "SUBSCRIBED") load();
      });

    return () => {
      active = false;
      safeRemoveChannel(channel);
    };
  }, [load]);

  return { items, live };
}
