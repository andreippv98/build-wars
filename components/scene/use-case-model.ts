"use client";

import { useEffect, useMemo, useState } from "react";
import type { Object3D } from "three";
import { loadGlb } from "@/lib/models/loader";
import { findCaseModel, modelUrl } from "@/lib/models/lookup";
import { buildCaseModel } from "@/lib/models/parametric";
import type { ModelEntry } from "@/lib/schemas";

const MODELS_BASE_URL = process.env.NEXT_PUBLIC_MODELS_BASE_URL ?? "/models";

/**
 * The showcase case the build sits in: the parametric case at once, replaced by the manifest's
 * showcase case model when that has loaded; a file that fails to load leaves the parametric one.
 * Parts are placed through the case's `mount_*` nodes, so they follow whichever case is shown.
 */
export function useCaseModel(
  manifest: readonly ModelEntry[],
  options: { lowDetail?: boolean } = {},
): { object: Object3D; source: "model" | "parametric" } {
  const { lowDetail = false } = options;
  const parametric = useMemo(() => buildCaseModel(), []);
  const entry = useMemo(() => findCaseModel(manifest), [manifest]);
  const url = useMemo(() => {
    if (!entry) return null;
    const file = (lowDetail && entry.lod?.[0]?.file) || entry.file;
    return modelUrl(file, MODELS_BASE_URL);
  }, [entry, lowDetail]);

  const [loaded, setLoaded] = useState<{ url: string; object: Object3D } | null>(null);
  useEffect(() => {
    if (!url) return;
    let cancelled = false;
    loadGlb(url).then(
      (object) => {
        if (!cancelled) setLoaded({ url, object });
      },
      () => {
        // Keep the parametric case; nothing else to do.
      },
    );
    return () => {
      cancelled = true;
    };
  }, [url]);

  return url && loaded?.url === url
    ? { object: loaded.object, source: "model" }
    : { object: parametric, source: "parametric" };
}
