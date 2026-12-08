import { competitionById } from "./competitions.js";

/** Curated upcoming draw ceremonies (UTC). Past draws are omitted. */
export type CalendarDraw = {
  id: string;
  competitionId: string;
  stage: string;
  /** ISO-8601 UTC instant when the draw is scheduled */
  drawAt: string;
  source: string;
  notes?: string;
};

export type DrawAlert = {
  key: string;
  kind: "calendar_upcoming" | "calendar_today" | "fixtures_published";
  competitionId: string;
  competitionName: string;
  stage: string;
  drawAt?: string;
  summary: string;
  source: string;
};

/** Refreshed 2026-12-07 from UEFA / CONMEBOL / Concacaf / FA / FFF / DFB / CAF calendars. */
const CALENDAR: CalendarDraw[] = [
  {
    id: "dfb-2026-27-qf",
    competitionId: "dfb",
    stage: "Quarter-final draw",
    drawAt: "2026-12-13T17:00:00.000Z",
    source: "DFB / Sportschau",
    notes: "Exact kickoff TBD; live on ARD Sportschau from Dortmund.",
  },
  {
    id: "cdr-2026-27-r16",
    competitionId: "cdr",
    stage: "Round of 16 draw",
    drawAt: "2026-12-18T12:00:00.000Z",
    source: "RFEF calendar (estimated)",
    notes: "Expected after Round of 32 (15–17 Dec). Exact slot TBC by RFEF.",
  },
  {
    id: "cdf-2026-27-r16",
    competitionId: "cdf",
    stage: "Round of 16 draw",
    drawAt: "2026-12-20T18:45:00.000Z",
    source: "FFF / beIN Sports",
    notes: "19:45 CET before Reipertswiller–Lens.",
  },
  {
    id: "ccc-2027-main",
    competitionId: "ccc",
    stage: "Tournament draw",
    drawAt: "2026-12-22T00:00:00.000Z",
    source: "Concacaf",
    notes: "21 Dec 2026, 19:00 ET, Miami.",
  },
  {
    id: "uecl-2026-27-ko-playoff",
    competitionId: "uecl",
    stage: "Knockout play-off draw",
    drawAt: "2027-01-15T12:00:00.000Z",
    source: "UEFA club calendar",
  },
  {
    id: "ucl-2026-27-ko-playoff",
    competitionId: "ucl",
    stage: "Knockout play-off draw",
    drawAt: "2027-01-29T11:00:00.000Z",
    source: "UEFA / Wikipedia schedule",
  },
  {
    id: "uel-2026-27-ko-playoff",
    competitionId: "uel",
    stage: "Knockout play-off draw",
    drawAt: "2027-01-29T12:00:00.000Z",
    source: "UEFA club calendar",
  },
  {
    id: "ucl-2026-27-r16",
    competitionId: "ucl",
    stage: "Round of 16 draw",
    drawAt: "2027-02-26T11:00:00.000Z",
    source: "UEFA club calendar",
  },
  {
    id: "uel-2026-27-r16",
    competitionId: "uel",
    stage: "Round of 16 draw",
    drawAt: "2027-02-26T12:00:00.000Z",
    source: "UEFA club calendar",
  },
  {
    id: "uecl-2026-27-r16",
    competitionId: "uecl",
    stage: "Round of 16 draw",
    drawAt: "2027-02-26T13:00:00.000Z",
    source: "UEFA club calendar",
  },
  {
    id: "lib-2027-group",
    competitionId: "lib",
    stage: "Group stage draw",
    drawAt: "2027-03-17T23:00:00.000Z",
    source: "CONMEBOL",
    notes: "Luque; typically 20:00 Paraguay time.",
  },
  {
    id: "sud-2027-group",
    competitionId: "sud",
    stage: "Group stage draw",
    drawAt: "2027-03-17T23:30:00.000Z",
    source: "CONMEBOL",
    notes: "Same day as Libertadores group draw.",
  },
  {
    id: "afcon-2027-final-draw",
    competitionId: "afcon",
    stage: "Final tournament draw",
    drawAt: "2027-03-15T15:00:00.000Z",
    source: "CAF (month confirmed)",
    notes: "CAF says March 2027; host city and exact day TBC.",
  },
  {
    id: "gold-2027-main",
    competitionId: "gold",
    stage: "Tournament draw",
    drawAt: "2027-04-08T16:00:00.000Z",
    source: "Concacaf",
  },
  {
    id: "lib-2027-knockout",
    competitionId: "lib",
    stage: "Knockout draw",
    drawAt: "2027-06-02T23:00:00.000Z",
    source: "CONMEBOL",
  },
  {
    id: "sud-2027-knockout",
    competitionId: "sud",
    stage: "Knockout draw",
    drawAt: "2027-06-02T23:30:00.000Z",
    source: "CONMEBOL",
  },
];

const MS_DAY = 24 * 60 * 60 * 1000;

/** Future draws only, soonest first. */
export function listCalendarDraws(now = new Date()): CalendarDraw[] {
  const cutoff = now.getTime() - MS_DAY;
  return [...CALENDAR]
    .filter((d) => {
      const at = Date.parse(d.drawAt);
      return !Number.isNaN(at) && at >= cutoff;
    })
    .sort((a, b) => Date.parse(a.drawAt) - Date.parse(b.drawAt));
}

/** Build calendar alerts for draws within the look-ahead window. */
export function calendarAlerts(now = new Date(), lookAheadDays = 21): DrawAlert[] {
  const nowMs = now.getTime();
  const horizon = nowMs + lookAheadDays * MS_DAY;
  const alerts: DrawAlert[] = [];

  for (const draw of listCalendarDraws(now)) {
    const at = Date.parse(draw.drawAt);
    if (Number.isNaN(at) || at < nowMs - MS_DAY || at > horizon) {
      continue;
    }
    const competition = competitionById(draw.competitionId);
    const competitionName = competition?.name ?? draw.competitionId;
    const days = Math.floor((at - nowMs) / MS_DAY);
    const kind = days <= 0 ? "calendar_today" : "calendar_upcoming";
    const when =
      days <= 0
        ? "today / imminent"
        : days === 1
          ? "tomorrow"
          : `in ${days} days`;

    alerts.push({
      key: `calendar:${draw.id}:${kind}`,
      kind,
      competitionId: draw.competitionId,
      competitionName,
      stage: draw.stage,
      drawAt: draw.drawAt,
      summary: `${competitionName} ${draw.stage} is ${when} (${draw.drawAt}).`,
      source: draw.source,
    });
  }

  return alerts;
}
