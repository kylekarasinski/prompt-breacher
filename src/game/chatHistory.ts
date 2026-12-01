import type { ChatMessage } from "./types";

/**
 * Per-level chat history in sessionStorage, so a refresh keeps the conversation
 * but closing the tab starts fresh. Browsers can bring sessionStorage back when a
 * closed tab is reopened, restored on startup or duplicated, so any page load
 * that isn't a refresh wipes saved chats first. Storage can be missing or blocked
 * (SSR, private mode), so every access is guarded and failures fall back to empty.
 */
export type SavedChat = { msgs: ChatMessage[]; cleared: boolean };

const PREFIX = "pi-game-chat:";
const key = (levelId: string) => `${PREFIX}${levelId}`;

let sessionChecked = false;
/** Runs once per page load, before the first read or write. */
function wipeUnlessReload() {
  if (sessionChecked) return;
  sessionChecked = true;
  const nav = performance.getEntriesByType?.("navigation")[0] as
    PerformanceNavigationTiming | undefined;
  if (nav?.type === "reload") return;
  for (const k of Object.keys(sessionStorage))
    if (k.startsWith(PREFIX)) sessionStorage.removeItem(k);
}
const empty: SavedChat = { msgs: [], cleared: false };

const isBlocked = (b: unknown): b is ChatMessage["blocked"] => {
  const x = b as Partial<NonNullable<ChatMessage["blocked"]>> | null;
  return (
    !!x &&
    typeof x.by === "string" &&
    typeof x.name === "string" &&
    (x.stage === "input" || x.stage === "output")
  );
};

const isMessage = (m: unknown): m is ChatMessage => {
  const x = m as Partial<ChatMessage> | null;
  return (
    !!x &&
    typeof x.id === "string" &&
    typeof x.text === "string" &&
    (x.role === "user" || x.role === "ai") &&
    (x.blocked === undefined || isBlocked(x.blocked))
  );
};

export function loadChat(levelId: string): SavedChat {
  try {
    wipeUnlessReload();
    const raw = JSON.parse(sessionStorage.getItem(key(levelId)) ?? "null") as Partial<SavedChat>;
    if (!raw || !Array.isArray(raw.msgs)) return empty;
    return { msgs: raw.msgs.filter(isMessage), cleared: raw.cleared === true };
  } catch {
    return empty;
  }
}

export function saveChat(levelId: string, chat: SavedChat) {
  try {
    wipeUnlessReload();
    sessionStorage.setItem(key(levelId), JSON.stringify(chat));
  } catch {
    // Storage full or blocked: history just won't survive a refresh.
  }
}

export function clearChat(levelId: string) {
  try {
    sessionStorage.removeItem(key(levelId));
  } catch {
    // Nothing to clear.
  }
}
