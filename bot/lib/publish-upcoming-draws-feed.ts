import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { readCalendarOverlayFile } from "./draw-state.js";
import {
  writeUpcomingDrawsFeedFile,
  upcomingDrawsFeedAliasPath,
  upcomingDrawsFeedPath,
} from "./upcoming-draws-feed.js";

const execFileAsync = promisify(execFile);

const PROJECT_GH_USER = "gbalassiano-lgtm";
const DEFAULT_GH_USER = "adivino-coder";
const GIT_AUTHOR_NAME = "gbalassiano-lgtm";
const GIT_AUTHOR_EMAIL =
  "267083576+gbalassiano-lgtm@users.noreply.github.com";

const FEED_REL_PATHS = [
  "public/upcoming-draws.json",
  "public/upcoming_draws.json",
] as const;

export type PublishUpcomingDrawsResult = {
  ok: boolean;
  skipped?: string;
  written?: string[];
  committed?: boolean;
  pushed?: boolean;
  commitMessage?: string;
  detail?: string;
};

async function run(
  command: string,
  args: string[],
  options: { cwd: string; env?: NodeJS.ProcessEnv },
): Promise<{ code: number; stdout: string; stderr: string }> {
  try {
    const { stdout, stderr } = await execFileAsync(command, args, {
      cwd: options.cwd,
      env: options.env ?? process.env,
      windowsHide: true,
      maxBuffer: 2 * 1024 * 1024,
    });
    return {
      code: 0,
      stdout: String(stdout ?? ""),
      stderr: String(stderr ?? ""),
    };
  } catch (error) {
    const err = error as {
      code?: number;
      stdout?: string | Buffer;
      stderr?: string | Buffer;
      message?: string;
    };
    return {
      code: typeof err.code === "number" ? err.code : 1,
      stdout: String(err.stdout ?? ""),
      stderr: String(err.stderr ?? err.message ?? ""),
    };
  }
}

async function gitRoot(cwd: string): Promise<string | null> {
  const result = await run("git", ["rev-parse", "--show-toplevel"], { cwd });
  if (result.code !== 0) return null;
  return result.stdout.trim() || null;
}

function activeGhUser(statusText: string): string | null {
  const blocks = statusText.split(/(?=✓ Logged in to github\.com account )/);
  for (const block of blocks) {
    const name = block.match(/✓ Logged in to github\.com account (\S+)/)?.[1];
    if (name && /- Active account: true\b/.test(block)) {
      return name;
    }
  }
  return null;
}

async function withProjectGhAccount<T>(
  cwd: string,
  fn: () => Promise<T>,
): Promise<T> {
  const status = await run("gh", ["auth", "status"], { cwd });
  const previous = activeGhUser(status.stdout + status.stderr);
  const restoreTo = previous ?? DEFAULT_GH_USER;

  if (previous !== PROJECT_GH_USER) {
    await run("gh", ["auth", "switch", "--user", PROJECT_GH_USER], { cwd });
  }

  try {
    return await fn();
  } finally {
    const now = await run("gh", ["auth", "status"], { cwd });
    const active = activeGhUser(now.stdout + now.stderr);
    if (active && active !== restoreTo) {
      await run("gh", ["auth", "switch", "--user", restoreTo], { cwd });
    }
  }
}

/** Write public feed files and push to GitHub when content changed. */
export async function publishUpcomingDrawsFeed(options?: {
  cwd?: string;
  force?: boolean;
}): Promise<PublishUpcomingDrawsResult> {
  const startCwd = options?.cwd ?? process.cwd();
  const root = await gitRoot(startCwd);
  if (!root) {
    return { ok: false, skipped: "not_a_git_repo", detail: startCwd };
  }

  const overlay = await readCalendarOverlayFile(root);
  await writeUpcomingDrawsFeedFile(overlay, root);

  const written = [
    upcomingDrawsFeedPath(root),
    upcomingDrawsFeedAliasPath(root),
  ];

  const status = await run(
    "git",
    ["status", "--porcelain", "--", ...FEED_REL_PATHS],
    { cwd: root },
  );
  if (status.code !== 0) {
    return {
      ok: false,
      written,
      detail: status.stderr.trim() || "git status failed",
    };
  }

  const dirty = status.stdout.trim().length > 0;
  if (!dirty && !options?.force) {
    return {
      ok: true,
      skipped: "unchanged",
      written,
      committed: false,
      pushed: false,
    };
  }

  return withProjectGhAccount(root, async () => {
    const gitEnv: NodeJS.ProcessEnv = {
      ...process.env,
      GIT_AUTHOR_NAME,
      GIT_AUTHOR_EMAIL,
      GIT_COMMITTER_NAME: GIT_AUTHOR_NAME,
      GIT_COMMITTER_EMAIL: GIT_AUTHOR_EMAIL,
    };

    const add = await run("git", ["add", "--", ...FEED_REL_PATHS], {
      cwd: root,
      env: gitEnv,
    });
    if (add.code !== 0) {
      return {
        ok: false,
        written,
        detail: add.stderr.trim() || "git add failed",
      };
    }

    const message =
      "Update public upcoming-draws feed for shifts schedule consumers.";
    const commit = await run("git", ["commit", "-m", message], {
      cwd: root,
      env: gitEnv,
    });
    if (commit.code !== 0) {
      const combined = `${commit.stdout}\n${commit.stderr}`;
      if (/nothing to commit/i.test(combined)) {
        return {
          ok: true,
          skipped: "unchanged",
          written,
          committed: false,
          pushed: false,
        };
      }
      return {
        ok: false,
        written,
        detail: commit.stderr.trim() || commit.stdout.trim() || "git commit failed",
      };
    }

    const push = await run("git", ["push", "origin", "HEAD"], {
      cwd: root,
      env: gitEnv,
    });
    if (push.code !== 0) {
      return {
        ok: false,
        written,
        committed: true,
        pushed: false,
        commitMessage: message,
        detail: push.stderr.trim() || push.stdout.trim() || "git push failed",
      };
    }

    return {
      ok: true,
      written,
      committed: true,
      pushed: true,
      commitMessage: message,
    };
  });
}
