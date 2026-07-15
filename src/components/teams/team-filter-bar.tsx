"use client";

import * as React from "react";
import {
  CaretDown,
  Check,
  GearSix,
  Sparkle,
  Tray,
  UsersThree,
} from "@phosphor-icons/react/dist/ssr";

import { cn } from "@/lib/utils";
import { IdAvatar } from "@/components/profile/id-avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

// Sentinel "team" values usable inside ChatFilters.teams alongside real slugs.
export const OTHERS_TAB = "__others__";
export const OBSERVING_TAB = "__observing__";

export interface ChatFilters {
  unread: boolean;
  kinds: ("carbon" | "silicon")[];
  /** Exactly one selected team slug (or OTHERS_TAB / OBSERVING_TAB). */
  teams: string[];
}

export const EMPTY_FILTERS: ChatFilters = { unread: false, kinds: [], teams: [] };

export interface TeamChip {
  slug: string;
  name: string;
  logo_url?: string | null;
}

/** Kind filter row (Unread / Carbons / Silicons). Renders below the search. */
export function TeamFilterBar({
  filters,
  onChange,
}: {
  filters: ChatFilters;
  onChange: (f: ChatFilters) => void;
}) {
  const toggleKind = (k: "carbon" | "silicon") =>
    onChange({
      ...filters,
      kinds: filters.kinds.includes(k)
        ? filters.kinds.filter((x) => x !== k)
        : [...filters.kinds, k],
    });

  return (
    <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto border-b px-4 py-2">
      <Chip active={filters.unread} onClick={() => onChange({ ...filters, unread: !filters.unread })}>
        <Tray className="h-3.5 w-3.5" /> Unread
      </Chip>
      <Chip active={filters.kinds.includes("carbon")} onClick={() => toggleKind("carbon")}>
        <UsersThree className="h-3.5 w-3.5" /> Carbons
      </Chip>
      <Chip active={filters.kinds.includes("silicon")} onClick={() => toggleKind("silicon")}>
        <Sparkle className="h-3.5 w-3.5" /> Silicons
      </Chip>
    </div>
  );
}

/**
 * Single-team switcher for the sidebar header (right-aligned). Picking a row
 * replaces the current selection — one team (or Others / Observing) at a time.
 */
export function TeamSlider({
  filters,
  onChange,
  teams,
  hasOthers,
  hasObserving,
  unread,
  onOpenTeamSettings,
}: {
  filters: ChatFilters;
  onChange: (f: ChatFilters) => void;
  teams: TeamChip[];
  hasOthers: boolean;
  hasObserving: boolean;
  unread?: { teams: Record<string, number>; others: number; observing: number };
  onOpenTeamSettings?: (slug: string) => void;
}) {
  if (!(teams.length > 0 || hasOthers || hasObserving)) return null;

  const selectTeam = (slug: string) => onChange({ ...filters, teams: [slug] });

  const activeSlug = filters.teams[0] ?? null;
  const activeTeam = activeSlug ? teams.find((t) => t.slug === activeSlug) : null;
  const isOthers = activeSlug === OTHERS_TAB;
  const isObserving = activeSlug === OBSERVING_TAB;

  const orderedTeams = teams
    .map((t, i) => ({ t, i, u: (unread?.teams[t.slug] ?? 0) > 0 }))
    .sort((a, b) => (a.u === b.u ? a.i - b.i : a.u ? -1 : 1))
    .map((x) => x.t);

  const label = isOthers
    ? "Others"
    : isObserving
      ? "Observing"
      : (activeTeam?.name ?? teams[0]?.name ?? "Team");

  const leadTeam = activeTeam ?? teams[0] ?? null;
  const settingsSlug = activeTeam?.slug ?? (teams.length === 1 ? teams[0].slug : null);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="flex max-w-[46%] shrink-0 items-center gap-2 rounded-md border border-border bg-background px-2.5 py-1.5 text-left transition-colors hover:bg-card"
        >
          {leadTeam && !isOthers && !isObserving ? (
            <IdAvatar
              seed={`team:${leadTeam.slug}`}
              src={leadTeam.logo_url}
              size={28}
              family="team"
              className="shrink-0 border-0 bg-muted"
            />
          ) : null}
          <span className="min-w-0 truncate text-sm font-semibold">{label}</span>
          <CaretDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel>Switch team</DropdownMenuLabel>
        {orderedTeams.map((team) => {
          const active = activeSlug === team.slug;
          const n = unread?.teams[team.slug] ?? 0;
          return (
            <DropdownMenuItem
              key={team.slug}
              onSelect={() => selectTeam(team.slug)}
              className="gap-2"
            >
              <IdAvatar
                seed={`team:${team.slug}`}
                src={team.logo_url}
                size={22}
                family="team"
                className="shrink-0 border-0 bg-muted"
              />
              <span className="min-w-0 flex-1 truncate">{team.name}</span>
              {n > 0 ? (
                <span className="rounded-full bg-primary px-1.5 text-[10px] font-semibold text-primary-foreground">
                  {n > 99 ? "99+" : n}
                </span>
              ) : null}
              {active ? <Check className="h-3.5 w-3.5 shrink-0" weight="bold" /> : <span className="w-3.5" />}
            </DropdownMenuItem>
          );
        })}
        {(hasOthers || hasObserving) && <DropdownMenuSeparator />}
        {hasOthers && (
          <DropdownMenuItem onSelect={() => selectTeam(OTHERS_TAB)} className="gap-2">
            <span className="min-w-0 flex-1">Others</span>
            {(unread?.others ?? 0) > 0 ? (
              <span className="rounded-full bg-primary px-1.5 text-[10px] font-semibold text-primary-foreground">
                {(unread?.others ?? 0) > 99 ? "99+" : unread?.others}
              </span>
            ) : null}
            {isOthers ? <Check className="h-3.5 w-3.5 shrink-0" weight="bold" /> : <span className="w-3.5" />}
          </DropdownMenuItem>
        )}
        {hasObserving && (
          <DropdownMenuItem onSelect={() => selectTeam(OBSERVING_TAB)} className="gap-2">
            <span className="min-w-0 flex-1">Observing</span>
            {(unread?.observing ?? 0) > 0 ? (
              <span className="rounded-full bg-primary px-1.5 text-[10px] font-semibold text-primary-foreground">
                {(unread?.observing ?? 0) > 99 ? "99+" : unread?.observing}
              </span>
            ) : null}
            {isObserving ? (
              <Check className="h-3.5 w-3.5 shrink-0" weight="bold" />
            ) : (
              <span className="w-3.5" />
            )}
          </DropdownMenuItem>
        )}
        {onOpenTeamSettings && settingsSlug ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => onOpenTeamSettings(settingsSlug)} className="gap-2">
              <GearSix className="h-4 w-4" />
              Open workspace
            </DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Alias kept for any call sites that imported the newer name. */
export const TeamMenu = TeamSlider;

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
        active
          ? "border-transparent bg-nav-active text-foreground"
          : "border-transparent bg-transparent text-muted-foreground hover:bg-accent hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}
