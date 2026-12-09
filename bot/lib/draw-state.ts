import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { HostKvApi } from "@grok/agent-sdk/kv";
import type { CalendarDraw, DrawAlert } from "./draw-calendar.js";
import { writeUpcomingDrawsFeedFile } from "./upcoming-draws-feed.js";

const SEEN_PREFIX = "draw-alerts:seen:";
const FIXTURE_FP_KEY = "draw-alerts:fixture-fingerprints";
const CALENDAR_OVERLAY_KEY = "draw-calendar:overlay";

export function calendarOverlayPath(
  root = process.cwd(),
): string {
  return path.join(root, ".agent-serve", "calendar-overlay.json");
}

export async function readCalendarOverlayFile(
  root = process.cwd(),
): Promise<CalendarDraw[]> {
  try {
    const raw = await readFile(calendarOverlayPath(root), "utf8");
    const parsed = JSON.parse(raw) as { draws?: unknown };
    if (!Array.isArray(parsed.draws)) {
      return [];
    }
    return parsed.draws.filter(isCalendarDraw);
  } catch {
    return [];
  }
}

async function writeCalendarOverlayFile(
  draws: CalendarDraw[],
  root = process.cwd(),
): Promise<void> {
  const file = calendarOverlayPath(root);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(
    file,
    JSON.stringify({ updatedAt: new Date().toISOString(), draws }, null, 2),
    "utf8",
  );
}

function isCalendarDraw(value: unknown): value is CalendarDraw {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }
  const row = value as Record<string, unknown>;
  return (
    typeof row.id === "string" &&
    typeof row.competitionId === "string" &&
    typeof row.stage === "string" &&
    typeof row.drawAt === "string" &&
    typeof row.source === "string" &&
    (row.notes === undefined || typeof row.notes === "string")
  );
}

export async function loadCalendarOverlay(
  kv: HostKvApi,
): Promise<CalendarDraw[]> {
  const raw = await kv.get(CALENDAR_OVERLAY_KEY);
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    const draws = (raw as { draws?: unknown }).draws;
    if (Array.isArray(draws)) {
      return draws.filter(isCalendarDraw);
    }
  }
  return readCalendarOverlayFile();
}

export async function saveCalendarOverlay(
  kv: HostKvApi,
  draws: CalendarDraw[],
): Promise<void> {
  await kv.put(CALENDAR_OVERLAY_KEY, {
    updatedAt: new Date().toISOString(),
    draws,
  });
  await writeCalendarOverlayFile(draws);
  await writeUpcomingDrawsFeedFile(draws);
}

export async function filterUnseenAlerts(
  kv: HostKvApi,
  alerts: DrawAlert[],
): Promise<DrawAlert[]> {
  const fresh: DrawAlert[] = [];
  for (const alert of alerts) {
    const key = `${SEEN_PREFIX}${alert.key}`;
    const existing = await kv.get(key);
    if (existing) {
      continue;
    }
    fresh.push(alert);
  }
  return fresh;
}

export async function markAlertsSeen(
  kv: HostKvApi,
  alerts: DrawAlert[],
): Promise<void> {
  const now = new Date().toISOString();
  for (const alert of alerts) {
    await kv.put(`${SEEN_PREFIX}${alert.key}`, {
      seenAt: now,
      summary: alert.summary,
    });
  }
}

export async function loadFixtureFingerprints(
  kv: HostKvApi,
): Promise<Record<string, number[]>> {
  const raw = await kv.get(FIXTURE_FP_KEY);
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {};
  }
  return raw as Record<string, number[]>;
}

export async function saveFixtureFingerprints(
  kv: HostKvApi,
  fingerprints: Record<string, number[]>,
): Promise<void> {
  await kv.put(FIXTURE_FP_KEY, fingerprints);
}
