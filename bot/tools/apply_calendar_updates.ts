import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { competitionById } from "../lib/competitions.js";
import {
  listCalendarDraws,
  mergeCalendarDraws,
  type CalendarDraw,
} from "../lib/draw-calendar.js";
import {
  loadCalendarOverlay,
  saveCalendarOverlay,
} from "../lib/draw-state.js";
import { publishUpcomingDrawsFeed } from "../lib/publish-upcoming-draws-feed.js";

const drawSchema = z.object({
  id: z.string().min(1).max(120),
  competitionId: z.string().min(1).max(40),
  stage: z.string().min(1).max(200),
  drawAt: z.string().min(10).max(40),
  source: z.string().min(1).max(200),
  notes: z.string().max(500).optional(),
});

export default defineTool({
  description: prompt`
    Upsert researched draw dates into the durable calendar overlay (host kv).
    Same id replaces the previous entry. Overlay wins over the seed calendar.
    Call after research_draw_sources when dates change or new draws appear.
  `,
  effect: "write",
  inputSchema: z.object({
    upserts: z.array(drawSchema).max(50).default([]),
    removeIds: z.array(z.string().min(1)).max(50).default([]),
  }),
  dryRunResult: ({ upserts, removeIds }) => ({
    ok: true,
    dryRun: true,
    wouldUpsert: upserts.length,
    wouldRemove: removeIds.length,
  }),
  async execute({ upserts, removeIds }, ctx) {
    if (ctx.session.purpose === "eval") {
      return {
        ok: true,
        skipped: "eval",
        wouldUpsert: upserts.length,
        wouldRemove: removeIds.length,
      };
    }

    const before = await loadCalendarOverlay(ctx.host.kv);
    const byId = new Map(before.map((d) => [d.id, d]));

    const rejected: Array<{ id: string; reason: string }> = [];
    const applied: CalendarDraw[] = [];

    for (const id of removeIds) {
      byId.delete(id);
    }

    for (const row of upserts) {
      if (!competitionById(row.competitionId)) {
        rejected.push({
          id: row.id,
          reason: `unknown competitionId: ${row.competitionId}`,
        });
        continue;
      }
      const at = Date.parse(row.drawAt);
      if (Number.isNaN(at)) {
        rejected.push({ id: row.id, reason: "drawAt is not a valid date" });
        continue;
      }
      const next: CalendarDraw = {
        id: row.id,
        competitionId: row.competitionId,
        stage: row.stage,
        drawAt: new Date(at).toISOString(),
        source: row.source,
        ...(row.notes ? { notes: row.notes } : {}),
      };
      byId.set(next.id, next);
      applied.push(next);
    }

    const overlay = [...byId.values()].sort(
      (a, b) => Date.parse(a.drawAt) - Date.parse(b.drawAt),
    );
    await saveCalendarOverlay(ctx.host.kv, overlay);

    const published = await publishUpcomingDrawsFeed();
    const merged = listCalendarDraws(new Date(), overlay);
    return {
      ok: true,
      appliedCount: applied.length,
      removedCount: removeIds.length,
      rejected,
      overlayCount: overlay.length,
      upcomingPreview: mergeCalendarDraws(overlay)
        .filter((d) => Date.parse(d.drawAt) >= Date.now() - 86_400_000)
        .slice(0, 12),
      upcomingCount: merged.length,
      published,
    };
  },
});
