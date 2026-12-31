"use client";

import { useEffect, useState } from "react";
import type { TraitDetails } from "@/lib/neurodiversity/traitMap/explore";
import { TraitBody } from "./TraitBody";

/** Everything on a trait's page, fetched when it's asked for. */
export function PanelDetails({ id }: { id: string }) {
  const [details, setDetails] = useState<TraitDetails | "failed" | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    fetch(`/neurodiversity/trait-map/${id}/details`, { signal })
      .then((response) =>
        response.ok ? response.json() : Promise.reject(response),
      )
      .then(setDetails)
      .catch(() => {
        if (!signal.aborted) setDetails("failed");
      });
    return () => controller.abort();
  }, [id]);

  if (details === "failed") {
    return (
      <p role="alert">
        The details couldn’t be loaded. Check your connection, or try the full
        page.
      </p>
    );
  }
  if (!details) return <output>Loading…</output>;
  return <TraitBody details={details} isInPanel />;
}
