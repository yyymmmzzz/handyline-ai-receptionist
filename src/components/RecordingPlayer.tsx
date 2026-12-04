"use client";

import { useEffect, useState } from "react";

type State = "loading" | "ready" | "error" | "none";

/**
 * Plays one call recording.
 *
 * The bucket is private, so the stored URL cannot be used as an `src`. The
 * signed URL is fetched from /api/recordings/[orderId], which checks the
 * session and the tenant before signing.
 */
export default function RecordingPlayer({
  orderId,
  hasRecording,
}: {
  orderId: string;
  hasRecording: boolean;
}) {
  const [url, setUrl] = useState<string | null>(null);
  const [state, setState] = useState<State>(hasRecording ? "loading" : "none");

  useEffect(() => {
    if (!hasRecording) {
      setState("none");
      return;
    }

    let cancelled = false;
    setState("loading");

    fetch(`/api/recordings/${encodeURIComponent(orderId)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return (await res.json()) as { url: string | null };
      })
      .then((data) => {
        if (cancelled) return;
        if (data.url) {
          setUrl(data.url);
          setState("ready");
        } else {
          setState("none");
        }
      })
      .catch((err) => {
        if (cancelled) return;
        console.error("[recording] failed to load:", err);
        setState("error");
      });

    return () => {
      cancelled = true;
    };
  }, [orderId, hasRecording]);

  if (state === "loading") {
    return <div className="text-sm text-gray-400">Loading recording…</div>;
  }
  if (state === "ready" && url) {
    return <audio controls src={url} className="w-full" />;
  }
  if (state === "error") {
    return <div className="text-sm text-red-600">Recording could not be loaded.</div>;
  }
  return <div className="text-sm text-gray-400">No recording file for this call.</div>;
}
