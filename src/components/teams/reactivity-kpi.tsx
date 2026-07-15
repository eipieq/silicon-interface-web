"use client";

import * as React from "react";
import { Info } from "@phosphor-icons/react/dist/ssr";

import { api, type ReactivityBucket } from "@/lib/api";
import { loadLastReactivity, saveLastReactivity } from "@/lib/reactivity-cache";
import { cn } from "@/lib/utils";

import { ReactivityBucketToggle, ReactivityGraph } from "./reactivity-graph";

const REACTIVITY_INFO =
  "Total Silicon triggers for this team. The count updates live; the chart shows growth over the selected window.";

/**
 * The Reactivity KPI — a Silicon-trigger count Glass returns, polled every 2s.
 * The number eases toward each new value so it reads as live progress. On open
 * it seeds from the last value we showed (localStorage) and climbs from there,
 * so reactivity feels like it's continuing rather than restarting at zero.
 */
export function ReactivityKpi({ slug, className }: { slug: string; className?: string }) {
  const [target, setTarget] = React.useState(() => loadLastReactivity(slug) ?? 0);
  const [display, setDisplay] = React.useState(() => loadLastReactivity(slug) ?? 0);
  const displayRef = React.useRef(display);
  const [bucket, setBucket] = React.useState<ReactivityBucket>("hour");

  // Poll Glass every 2 seconds.
  React.useEffect(() => {
    let alive = true;
    const tick = async () => {
      try {
        const r = await api.teamReactivity(slug);
        if (!alive) return;
        setTarget(r.value);
        saveLastReactivity(slug, r.value);
      } catch {
        /* keep the last value */
      }
    };
    void tick();
    const id = setInterval(tick, 2000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [slug]);

  // Ease the displayed number toward the latest target.
  React.useEffect(() => {
    let raf = 0;
    const animate = () => {
      const cur = displayRef.current;
      const diff = target - cur;
      if (Math.abs(diff) < 0.5) {
        displayRef.current = target;
        setDisplay(target);
        return;
      }
      const next = cur + diff * 0.18;
      displayRef.current = next;
      setDisplay(next);
      raf = requestAnimationFrame(animate);
    };
    raf = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(raf);
  }, [target]);

  const shown = Math.round(display);
  const climbing = target - display > 0.5;

  return (
    <div
      className={cn(
        "surface overflow-hidden border bg-background text-foreground",
        className,
      )}
    >
      <div className="px-4 pt-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-1.5">
            <span className="text-sm font-semibold uppercase tracking-[0.06em] text-blue">
              Reactivity
            </span>
            <span className="group/info relative inline-flex">
              <button
                type="button"
                className="inline-flex size-[18px] items-center justify-center text-blue-soft transition-colors hover:text-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label="About reactivity"
              >
                <Info className="size-4" weight="bold" aria-hidden />
              </button>
              <span
                role="tooltip"
                className="pointer-events-none absolute left-0 top-full z-10 mt-1.5 w-52 rounded-md border bg-popover px-2.5 py-2 text-xs normal-case leading-snug tracking-normal text-popover-foreground opacity-0 shadow-sm transition-opacity group-hover/info:opacity-100 group-focus-within/info:opacity-100"
              >
                {REACTIVITY_INFO}
              </span>
            </span>
          </div>
          <ReactivityBucketToggle bucket={bucket} onChange={setBucket} />
        </div>
        <div className="mt-3 flex items-baseline gap-1.5">
          <span
            data-reactivity-count
            className="font-mono text-4xl font-bold tabular-nums tracking-[-0.03em] text-foreground"
          >
            {shown.toLocaleString()}
          </span>
          <span
            className={cn(
              "text-sm text-blue transition-opacity",
              climbing ? "opacity-100" : "opacity-0",
            )}
            aria-hidden={!climbing}
          >
            ▲
          </span>
        </div>
      </div>
      {/* Full-bleed chart — no side padding so the series reads edge to edge. */}
      <ReactivityGraph slug={slug} bucket={bucket} className="mt-4" />
    </div>
  );
}
