import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { calendarAlerts } from "../lib/draw-calendar.js";
import {
  filterUnseenAlerts,
  loadFixtureFingerprints,
  markAlertsSeen,
  saveFixtureFingerprints,
} from "../lib/draw-state.js";
import {
  fixturePublicationAlerts,
  snapshotScheduledFixtures,
} from "../lib/football-data.js";

export default defineTool({
  description: prompt`
    Poll the curated draw calendar and (when FOOTBALL_DATA_API_TOKEN is set)
    football-data.org for newly published fixtures. Returns only alerts that
    have not been seen before. Marks returned alerts as seen in host kv.
  `,
  effect: "idempotent",
  inputSchema: z.object({
    lookAheadDays: z.number().int().min(1).max(90).optional(),
  }),
  async execute({ lookAheadDays }, ctx) {
    const lookAhead = lookAheadDays ?? 21;
    const calendar = calendarAlerts(new Date(), lookAhead);

    const fixturePoll = await snapshotScheduledFixtures();
    let fixtureAlerts = [] as ReturnType<typeof fixturePublicationAlerts>["alerts"];
    if (fixturePoll.available) {
      const previous = await loadFixtureFingerprints(ctx.host.kv);
      const { alerts, nextFingerprints } = fixturePublicationAlerts(
        previous,
        fixturePoll.snapshots,
      );
      fixtureAlerts = alerts;
      await saveFixtureFingerprints(ctx.host.kv, nextFingerprints);
    }

    const candidates = [...calendar, ...fixtureAlerts];
    const newAlerts = await filterUnseenAlerts(ctx.host.kv, candidates);
    await markAlertsSeen(ctx.host.kv, newAlerts);

    return {
      checkedAt: new Date().toISOString(),
      lookAheadDays: lookAhead,
      footballDataEnabled: fixturePoll.available,
      footballDataErrors: fixturePoll.errors,
      candidateCount: candidates.length,
      newAlertCount: newAlerts.length,
      newAlerts,
    };
  },
});
