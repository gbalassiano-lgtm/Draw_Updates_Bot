import { prompt } from "@grok/agent-sdk";
import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import {
  RESEARCH_SOURCES,
  stripHtml,
} from "../lib/research-sources.js";

const MAX_CHARS_PER_SOURCE = 6000;
const FETCH_TIMEOUT_MS = 20_000;

export default defineTool({
  description: prompt`
    Fetch official football federation pages for upcoming **draw** dates
    (not match results). Returns stripped text snippets for each source.
    Use this before apply_calendar_updates during weekly research.
  `,
  effect: "read",
  inputSchema: z.object({
    sourceIds: z.array(z.string().min(1)).max(20).optional(),
  }),
  async execute({ sourceIds }) {
    const selected = sourceIds?.length
      ? RESEARCH_SOURCES.filter((s) => sourceIds.includes(s.id))
      : RESEARCH_SOURCES;

    const pages: Array<{
      id: string;
      label: string;
      url: string;
      competitionIds: string[];
      ok: boolean;
      status?: number;
      error?: string;
      text?: string;
      fetchedAt: string;
    }> = [];

    for (const source of selected) {
      const fetchedAt = new Date().toISOString();
      try {
        const res = await fetch(source.url, {
          signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
          headers: {
            Accept: "text/html,application/xhtml+xml",
            "User-Agent": "DrawUpdatesBot/1.0 (+local research)",
          },
        });
        if (!res.ok) {
          pages.push({
            id: source.id,
            label: source.label,
            url: source.url,
            competitionIds: source.competitionIds,
            ok: false,
            status: res.status,
            error: `HTTP ${res.status}`,
            fetchedAt,
          });
          continue;
        }
        const html = await res.text();
        const text = stripHtml(html).slice(0, MAX_CHARS_PER_SOURCE);
        pages.push({
          id: source.id,
          label: source.label,
          url: source.url,
          competitionIds: source.competitionIds,
          ok: true,
          status: res.status,
          text,
          fetchedAt,
        });
      } catch (err) {
        pages.push({
          id: source.id,
          label: source.label,
          url: source.url,
          competitionIds: source.competitionIds,
          ok: false,
          error: err instanceof Error ? err.message : "fetch failed",
          fetchedAt,
        });
      }
    }

    return {
      fetchedAt: new Date().toISOString(),
      sourceCount: selected.length,
      okCount: pages.filter((p) => p.ok).length,
      pages,
      guidance: [
        "Extract only competition draw ceremonies (group/knockout/cup draws).",
        "Ignore match results, odds, and fixture kickoff lists unless they imply a new draw date.",
        "Prefer official federation wording; note uncertainty in notes.",
        "drawAt must be ISO-8601 UTC.",
      ],
    };
  },
});
