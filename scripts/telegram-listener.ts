/**
 * Long-polling Telegram bot for group commands.
 * Commands: /proximos, /sorteios, /ajuda, /start
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { listCalendarDraws } from "../bot/lib/draw-calendar.js";
import { readCalendarOverlayFile } from "../bot/lib/draw-state.js";
import { formatUpcomingMessage } from "../bot/lib/message-format.js";
import { sendTelegramMessage } from "../bot/lib/telegram.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, "..");

type TelegramUpdate = {
  update_id: number;
  message?: {
    message_id: number;
    text?: string;
    chat: { id: number; type: string; title?: string };
  };
};

function loadEnvFiles(): void {
  for (const name of [".env", ".env.local"]) {
    const file = path.join(PROJECT_ROOT, name);
    try {
      const text = readFileSync(file, "utf8");
      for (const line of text.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith("#")) continue;
        const eq = trimmed.indexOf("=");
        if (eq < 1) continue;
        const key = trimmed.slice(0, eq).trim();
        let value = trimmed.slice(eq + 1).trim();
        if (
          (value.startsWith('"') && value.endsWith('"')) ||
          (value.startsWith("'") && value.endsWith("'"))
        ) {
          value = value.slice(1, -1);
        }
        if (!process.env[key]) {
          process.env[key] = value;
        }
      }
    } catch {
      // optional file
    }
  }
}

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`${name} is not set`);
  }
  return value;
}

async function api<T>(
  token: string,
  method: string,
  body?: Record<string, unknown>,
): Promise<T> {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = (await res.json()) as {
    ok?: boolean;
    result?: T;
    description?: string;
  };
  if (!res.ok || !json.ok) {
    throw new Error(json.description ?? `Telegram ${method} failed`);
  }
  return json.result as T;
}

function parseCommand(text: string): string | null {
  const raw = text.trim();
  if (!raw.startsWith("/")) return null;
  const first = raw.split(/\s+/)[0] ?? "";
  // /proximos@MyBot -> proximos
  const base = first.slice(1).split("@")[0]?.toLowerCase() ?? "";
  return base || null;
}

async function handleUpcoming(chatId: string): Promise<void> {
  const overlay = await readCalendarOverlayFile(PROJECT_ROOT);
  const draws = listCalendarDraws(new Date(), overlay);
  const text = formatUpcomingMessage(draws, { limit: 8 });
  const result = await sendTelegramMessage(text, {
    parseMode: "HTML",
    chatId,
  });
  if (!result.ok) {
    throw new Error(result.error ?? "send failed");
  }
}

async function handleHelp(chatId: string): Promise<void> {
  const text = [
    "🤖 <b>Draw Updates Bot</b>",
    "",
    "Comandos:",
    "• /proximos — lista os próximos sorteios",
    "• /sorteios — mesmo que /proximos",
    "• /ajuda — esta mensagem",
    "",
    "Automático:",
    "• Todo dia ~09:00 — alerta se tiver sorteio <b>amanhã</b>",
    "• Segunda e quinta ~12:00 — pesquisa fontes oficiais e atualiza o calendário",
    "• Feed JSON: /v1/channels/upcoming-draws (para o shifts schedule)",
  ].join("\n");
  await sendTelegramMessage(text, { parseMode: "HTML", chatId });
}

async function main(): Promise<void> {
  process.chdir(PROJECT_ROOT);
  loadEnvFiles();

  const token = requireEnv("TELEGRAM_BOT_TOKEN");
  const allowedChatId = requireEnv("TELEGRAM_CHAT_ID");

  await api(token, "deleteWebhook", { drop_pending_updates: false });
  await api(token, "setMyCommands", {
    commands: [
      { command: "proximos", description: "Ver próximos sorteios" },
      { command: "sorteios", description: "Ver próximos sorteios" },
      { command: "ajuda", description: "Como usar o bot" },
      { command: "start", description: "Boas-vindas" },
    ],
  });

  console.log(
    `[telegram-listener] online — only chat ${allowedChatId}. Ctrl+C to stop.`,
  );

  let offset = 0;
  for (;;) {
    try {
      const updates = await api<TelegramUpdate[]>(token, "getUpdates", {
        offset,
        timeout: 30,
        allowed_updates: ["message"],
      });

      for (const update of updates) {
        offset = update.update_id + 1;
        const message = update.message;
        if (!message?.text) continue;

        const chatId = String(message.chat.id);
        if (chatId !== allowedChatId) {
          console.log(
            `[telegram-listener] ignore chat ${chatId} (allowed ${allowedChatId})`,
          );
          continue;
        }

        const command = parseCommand(message.text);
        if (!command) continue;

        console.log(`[telegram-listener] /${command} from ${chatId}`);
        try {
          if (command === "proximos" || command === "sorteios") {
            await handleUpcoming(chatId);
          } else if (command === "ajuda" || command === "help" || command === "start") {
            await handleHelp(chatId);
          }
        } catch (err) {
          console.error(`[telegram-listener] command failed:`, err);
          await sendTelegramMessage(
            "Não consegui montar a lista agora. Tenta de novo em instantes.",
            { chatId },
          ).catch(() => undefined);
        }
      }
    } catch (err) {
      console.error(`[telegram-listener] poll error:`, err);
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
