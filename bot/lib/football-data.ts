import { COMPETITIONS } from "./competitions.js";
import type { DrawAlert } from "./draw-calendar.js";

const API_BASE = "https://api.football-data.org/v4";

type MatchLite = {
  id: number;
  utcDate: string;
  stage?: string;
  status?: string;
  homeTeam?: { name?: string };
  awayTeam?: { name?: string };
};

type MatchesResponse = {
  matches?: MatchLite[];
};

export type FixtureSnapshot = {
  competitionId: string;
  competitionName: string;
  footballDataId: number;
  matchIds: number[];
  sample: Array<{
    id: number;
    utcDate: string;
    stage?: string;
    home?: string;
    away?: string;
  }>;
};

function apiToken(): string | undefined {
  const token = process.env.FOOTBALL_DATA_API_TOKEN?.trim();
  return token || undefined;
}

async function fetchMatches(competitionFdId: number): Promise<MatchLite[]> {
  const token = apiToken();
  if (!token) {
    return [];
  }

  const url = `${API_BASE}/competitions/${competitionFdId}/matches?status=SCHEDULED`;
  const res = await fetch(url, {
    headers: {
      "X-Auth-Token": token,
      Accept: "application/json",
    },
  });

  if (!res.ok) {
    throw new Error(
      `football-data.org ${competitionFdId} failed: HTTP ${res.status}`,
    );
  }

  const body = (await res.json()) as MatchesResponse;
  return body.matches ?? [];
}

export async function snapshotScheduledFixtures(): Promise<{
  available: boolean;
  snapshots: FixtureSnapshot[];
  errors: string[];
}> {
  if (!apiToken()) {
    return { available: false, snapshots: [], errors: [] };
  }

  const snapshots: FixtureSnapshot[] = [];
  const errors: string[] = [];

  for (const competition of COMPETITIONS) {
    if (competition.footballDataId === undefined) {
      continue;
    }
    try {
      const matches = await fetchMatches(competition.footballDataId);
      const sorted = [...matches].sort((a, b) => a.id - b.id);
      snapshots.push({
        competitionId: competition.id,
        competitionName: competition.name,
        footballDataId: competition.footballDataId,
        matchIds: sorted.map((m) => m.id),
        sample: sorted.slice(0, 8).map((m) => ({
          id: m.id,
          utcDate: m.utcDate,
          stage: m.stage,
          home: m.homeTeam?.name,
          away: m.awayTeam?.name,
        })),
      });
    } catch (err) {
      errors.push(
        err instanceof Error ? err.message : `Unknown error for ${competition.id}`,
      );
    }
  }

  return { available: true, snapshots, errors };
}

/** Diff previous match-id fingerprints; new ids mean fixtures (often post-draw) appeared. */
export function fixturePublicationAlerts(
  previous: Record<string, number[]>,
  snapshots: FixtureSnapshot[],
): { alerts: DrawAlert[]; nextFingerprints: Record<string, number[]> } {
  const nextFingerprints: Record<string, number[]> = { ...previous };
  const alerts: DrawAlert[] = [];

  for (const snap of snapshots) {
    const prev = new Set(previous[snap.competitionId] ?? []);
    const added = snap.matchIds.filter((id) => !prev.has(id));
    nextFingerprints[snap.competitionId] = snap.matchIds;

    // First successful poll seeds kv without alerting.
    if (!(snap.competitionId in previous)) {
      continue;
    }
    if (added.length === 0) {
      continue;
    }

    const addedSample = snap.sample.filter((m) => added.includes(m.id)).slice(0, 5);
    const stages = [
      ...new Set(addedSample.map((m) => m.stage).filter(Boolean)),
    ] as string[];
    const stageLabel = stages.length > 0 ? stages.join(", ") : "new fixtures";

    alerts.push({
      key: `fixtures:${snap.competitionId}:${added.slice(0, 12).join("-")}`,
      kind: "fixtures_published",
      competitionId: snap.competitionId,
      competitionName: snap.competitionName,
      stage: stageLabel,
      summary: `${snap.competitionName}: ${added.length} new scheduled fixture(s) published (${stageLabel}). Likely after a draw.`,
      source: "football-data.org",
    });
  }

  return { alerts, nextFingerprints };
}
