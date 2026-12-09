import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { competitionById } from "./competitions.js";
import { listCalendarDraws, type CalendarDraw } from "./draw-calendar.js";

const ALERT_TZ = "America/Sao_Paulo";

const STAGE_PT: Record<string, string> = {
  "Quarter-final draw": "sorteio das quartas de final",
  "Round of 16 draw": "sorteio das oitavas de final",
  "Knockout play-off draw": "sorteio do playoff do mata-mata",
  "Knockout draw": "sorteio do mata-mata",
  "Group stage draw": "sorteio da fase de grupos",
  "Tournament draw": "sorteio do torneio",
  "Final tournament draw": "sorteio do torneio final",
  "Preliminary rounds draw (phases 1–3)": "sorteio das fases preliminares (1–3)",
};

export type UpcomingDrawFeedItem = {
  id: string;
  competitionId: string;
  competitionName: string;
  flag: string;
  region: string;
  stage: string;
  stagePt: string;
  drawAt: string;
  drawAtLocal: string;
  source: string;
  notes?: string;
};

export type UpcomingDrawsFeed = {
  ok: true;
  generatedAt: string;
  timezone: string;
  count: number;
  total: number;
  draws: UpcomingDrawFeedItem[];
};

function stagePt(stage: string): string {
  return STAGE_PT[stage] ?? stage;
}

function formatWhenLocal(iso: string): string {
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return "horário a confirmar";
  const d = new Date(ms);
  const date = new Intl.DateTimeFormat("pt-BR", {
    timeZone: ALERT_TZ,
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(d);
  const time = new Intl.DateTimeFormat("pt-BR", {
    timeZone: ALERT_TZ,
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
  return `${date} · ${time} (Brasília)`;
}

/** JSON feed for external apps (e.g. shifts schedule UI). */
export function buildUpcomingDrawsFeed(
  overlay: CalendarDraw[] = [],
  options?: { limit?: number; now?: Date },
): UpcomingDrawsFeed {
  const limit = options?.limit ?? 20;
  const now = options?.now ?? new Date();
  const all = listCalendarDraws(now, overlay);
  const slice = all.slice(0, limit);

  return {
    ok: true,
    generatedAt: now.toISOString(),
    timezone: ALERT_TZ,
    count: slice.length,
    total: all.length,
    draws: slice.map((draw) => {
      const competition = competitionById(draw.competitionId);
      return {
        id: draw.id,
        competitionId: draw.competitionId,
        competitionName: competition?.name ?? draw.competitionId,
        flag: competition?.flag ?? "🏳️",
        region: competition?.region ?? "Unknown",
        stage: draw.stage,
        stagePt: stagePt(draw.stage),
        drawAt: draw.drawAt,
        drawAtLocal: formatWhenLocal(draw.drawAt),
        source: draw.source,
        ...(draw.notes ? { notes: draw.notes } : {}),
      };
    }),
  };
}

export function upcomingDrawsFeedPath(root = process.cwd()): string {
  return path.join(root, "public", "upcoming-draws.json");
}

/** Underscore alias — some consumers typo the hyphenated name. */
export function upcomingDrawsFeedAliasPath(root = process.cwd()): string {
  return path.join(root, "public", "upcoming_draws.json");
}

/** Persist feed for GitHub raw / static hosting consumers. */
export async function writeUpcomingDrawsFeedFile(
  overlay: CalendarDraw[],
  root = process.cwd(),
  options?: { limit?: number; now?: Date },
): Promise<string> {
  const feed = buildUpcomingDrawsFeed(overlay, options);
  const body = `${JSON.stringify(feed, null, 2)}\n`;
  const file = upcomingDrawsFeedPath(root);
  const alias = upcomingDrawsFeedAliasPath(root);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, body, "utf8");
  await writeFile(alias, body, "utf8");
  return file;
}
