import type { HostKvApi } from "@grok/agent-sdk/kv";
import type { DrawAlert } from "./draw-calendar.js";

const SEEN_PREFIX = "draw-alerts:seen:";
const FIXTURE_FP_KEY = "draw-alerts:fixture-fingerprints";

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
