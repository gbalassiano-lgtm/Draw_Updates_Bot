import { competitionById, type Competition } from "./competitions.js";
import type { CalendarDraw, DrawAlert } from "./draw-calendar.js";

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

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function flagFor(competition: Competition | undefined): string {
  return competition?.flag ?? "🏳️";
}

function stagePt(stage: string): string {
  return STAGE_PT[stage] ?? stage;
}

function formatWhen(iso: string | undefined): string {
  if (!iso) return "horário a confirmar";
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

/** Day-before alert for Telegram (HTML). */
export function formatDayBeforeMessage(alerts: DrawAlert[]): string {
  const lines: string[] = [
    "🚨 <b>Alerta de sorteio</b>",
    "⏰ <b>Amanhã</b> tem sorteio de competição!",
    "",
  ];

  for (const alert of alerts) {
    const competition = competitionById(alert.competitionId);
    const flag = flagFor(competition);
    const name = escapeHtml(alert.competitionName);
    const stage = escapeHtml(stagePt(alert.stage));
    lines.push(`${flag} <b>${name}</b>`);
    lines.push(`🎯 ${stage}`);
    lines.push(`📅 ${escapeHtml(formatWhen(alert.drawAt))}`);
    if (alert.source) {
      lines.push(`📰 Fonte: ${escapeHtml(alert.source)}`);
    }
    lines.push("");
  }

  lines.push("Boa sorte nos palpites ⚽");
  return lines.join("\n").trim();
}

/** Upcoming draws digest for Telegram (HTML). */
export function formatUpcomingMessage(
  draws: CalendarDraw[],
  options?: { limit?: number; title?: string },
): string {
  const limit = options?.limit ?? 8;
  const title = options?.title ?? "Próximos sorteios";
  const slice = draws.slice(0, limit);

  if (slice.length === 0) {
    return [
      "📋 <b>Próximos sorteios</b>",
      "",
      "Nenhum sorteio futuro no calendário agora.",
    ].join("\n");
  }

  const lines: string[] = [
    `📋 <b>${escapeHtml(title)}</b>`,
    `Aqui estão os próximos ${slice.length}:`,
    "",
  ];

  for (const draw of slice) {
    const competition = competitionById(draw.competitionId);
    const flag = flagFor(competition);
    const name = escapeHtml(competition?.name ?? draw.competitionId);
    lines.push(`${flag} <b>${name}</b>`);
    lines.push(`🎯 ${escapeHtml(stagePt(draw.stage))}`);
    lines.push(`📅 ${escapeHtml(formatWhen(draw.drawAt))}`);
    lines.push("");
  }

  if (draws.length > limit) {
    lines.push(`…e mais ${draws.length - limit} no calendário.`);
  }

  lines.push("Quer o alerta de véspera? O bot avisa no dia anterior 🔔");
  return lines.join("\n").trim();
}
