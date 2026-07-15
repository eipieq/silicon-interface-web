"use client";

import * as React from "react";

import {
  api,
  type ReactivityBucket,
  type ReactivityPoint,
  type ReactivitySeries,
} from "@/lib/api";
import { cn } from "@/lib/utils";

import { Sparkline } from "@/components/dither-kit/sparkline";

const BUCKETS: { id: ReactivityBucket; label: string }[] = [
  { id: "hour", label: "Hour" },
  { id: "day", label: "Date" },
  { id: "month", label: "Month" },
];

const REFRESH_MS = 15000;

/** Bucket switcher — rendered top-right of the KPI card. */
export function ReactivityBucketToggle({
  bucket,
  onChange,
  className,
}: {
  bucket: ReactivityBucket;
  onChange: (b: ReactivityBucket) => void;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-0.5", className)}>
      {BUCKETS.map((b) => (
        <button
          key={b.id}
          type="button"
          onClick={() => onChange(b.id)}
          className={cn(
            "rounded-md px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.04em] transition-colors",
            bucket === b.id
              ? "bg-blue text-white"
              : "text-blue-soft opacity-70 hover:bg-blue/5 hover:opacity-100",
          )}
        >
          {b.label}
        </button>
      ))}
    </div>
  );
}

function fmtTick(iso: string, bucket: ReactivityBucket): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  if (bucket === "hour") return d.toLocaleTimeString([], { hour: "numeric" });
  if (bucket === "day") return d.toLocaleDateString([], { month: "short", day: "numeric" });
  return d.toLocaleDateString([], { month: "short" });
}

/** Up to four evenly spaced x-axis time labels from real bucket timestamps. */
function tickLabels(points: ReactivityPoint[], bucket: ReactivityBucket): string[] {
  if (points.length < 2) return [];
  const last = points.length - 1;
  const idx = [...new Set([0, Math.round(last / 3), Math.round((2 * last) / 3), last])];
  return idx.map((i) => fmtTick(points[i].t, bucket));
}

function rangeLabel(bucket: ReactivityBucket): string {
  if (bucket === "hour") return "Last 24 hours";
  if (bucket === "day") return "Last 30 days";
  return "Last 12 months";
}

/**
 * Y values for the chart: growth inside the window, not absolute lifetime totals.
 *
 * Glass returns `cumulative` as a running grand total and `baseline` as the
 * total before the window. Dither-kit always floors at 0 — feeding raw
 * cumulatives when baseline is large flattens the line against the top and
 * misrepresents the window. Subtracting baseline makes 0 = start of window.
 */
function windowDeltas(series: ReactivitySeries): number[] {
  const floor = Number.isFinite(series.baseline) ? series.baseline : 0;
  return series.points.map((p) => {
    const c = typeof p.cumulative === "number" && Number.isFinite(p.cumulative) ? p.cumulative : floor;
    return Math.max(0, c - floor);
  });
}

/** Keep the same array reference when the numeric series hasn't changed. */
function useStableNumbers(next: number[]): number[] {
  const prev = React.useRef(next);
  if (
    prev.current.length !== next.length ||
    prev.current.some((v, i) => v !== next[i])
  ) {
    prev.current = next;
  }
  return prev.current;
}

/**
 * Cumulative reactivity over the selected window — dither-kit sparkline.
 * Shape is baseline-relative so the y-scale matches window growth.
 * @see https://www.tripwire.sh/dither-kit
 */
export const ReactivityGraph = React.memo(function ReactivityGraph({
  slug,
  bucket,
  className,
}: {
  slug: string;
  bucket: ReactivityBucket;
  className?: string;
}) {
  const [series, setSeries] = React.useState<ReactivitySeries | null>(null);
  const [animateKey, setAnimateKey] = React.useState(0);
  const grownBucket = React.useRef<ReactivityBucket | null>(null);

  React.useEffect(() => {
    let alive = true;
    const tick = async () => {
      try {
        const r = await api.teamReactivitySeries(slug, bucket);
        if (!alive) return;
        setSeries(r);
        if (grownBucket.current !== bucket) {
          grownBucket.current = bucket;
          setAnimateKey((k) => k + 1);
        }
      } catch {
        /* keep whatever we last drew */
      }
    };
    void tick();
    const id = setInterval(tick, REFRESH_MS);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [slug, bucket]);

  const rawValues = React.useMemo(
    () => (series && series.points.length >= 2 ? windowDeltas(series) : []),
    [series],
  );
  const values = useStableNumbers(rawValues);
  const points = series?.points ?? [];
  const ticks = React.useMemo(() => tickLabels(points, bucket), [points, bucket]);
  const ready = values.length >= 2;
  // Flat window (no growth) still needs a non-zero domain so the floor reads.
  const hasRise = ready && values.some((v) => v > 0);

  return (
    <div className={cn("flex flex-col", className)}>
      <div
        className="relative h-28 w-full overflow-hidden"
        role="img"
        aria-label="Cumulative reactivity over time"
      >
        {ready && hasRise ? (
          <Sparkline
            key={animateKey}
            data={values}
            color="blue"
            variant="gradient"
            bloom="low"
            animate
            hovered
            className="absolute inset-0 h-full w-full"
          />
        ) : (
          // Empty, loading, or flat window — honest baseline, not a fake curve.
          <div className="flex h-full items-end border-b border-blue/35">
            <div className="h-px w-full bg-blue/45" />
          </div>
        )}
      </div>

      <div className="flex justify-between px-4 pb-3 pt-1.5 font-mono text-[10px] text-blue-soft opacity-80">
        {ticks.length ? (
          ticks.map((label, i) => <span key={`${label}-${i}`}>{label}</span>)
        ) : (
          <>
            <span>{rangeLabel(bucket)}</span>
            <span>Now</span>
          </>
        )}
      </div>
    </div>
  );
});
