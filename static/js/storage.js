const DB_NAME = "ai-chat-interface";
const DB_VERSION = 1;
const LEGACY_STORE_KEY = "ai-chat-store-v1";
const LEGACY_HISTORY_KEY = "ai-chat-history-v1";

let db = null;
export let store = { activeId: null, chats: [] };

export function genChatId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function sanitizeMessages(list) {
  if (!Array.isArray(list)) return [];
  return list.filter(
    (m) =>
      m &&
      typeof m.content === "string" &&
      ["system", "user", "assistant"].includes(m.role),
  );
}

export function sanitizeChat(c) {
  const msgs = sanitizeMessages(c?.messages);
  if (!msgs.length) return null;
  const chat = {
    id: String(c.id || genChatId()),
    createdAt: c.createdAt || Date.now(),
    updatedAt: c.updatedAt || c.createdAt || Date.now(),
    messages: msgs,
  };
  if (typeof c.title === "string" && c.title.trim()) {
    chat.title = c.title.trim();
  }
  return chat;
}

function idbRequest(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function idbOpen() {
  const req = indexedDB.open(DB_NAME, DB_VERSION);
  req.onupgradeneeded = () => {
    const d = req.result;
    if (!d.objectStoreNames.contains("chats")) {
      d.createObjectStore("chats", { keyPath: "id" });
    }
    if (!d.objectStoreNames.contains("meta")) {
      d.createObjectStore("meta");
    }
  };
  return idbRequest(req);
}

function idbChats(mode) {
  return db.transaction("chats", mode).objectStore("chats");
}

function idbMeta(mode) {
  return db.transaction("meta", mode).objectStore("meta");
}

function warnStorage(e) {
  console.warn("Chat storage write failed:", e);
}

export function idbPutChat(chat) {
  if (!db) return;
  idbRequest(idbChats("readwrite").put(chat)).catch(warnStorage);
}

export function idbDeleteChat(id) {
  if (!db) return;
  idbRequest(idbChats("readwrite").delete(id)).catch(warnStorage);
}

export function idbPutActiveId(id) {
  if (!db) return;
  idbRequest(idbMeta("readwrite").put(id, "activeId")).catch(warnStorage);
}

function readLegacyData() {
  const out = { chats: [], activeId: null };
  try {
    const storeRaw = localStorage.getItem(LEGACY_STORE_KEY);
    if (storeRaw) {
      const parsed = JSON.parse(storeRaw);
      for (const c of Array.isArray(parsed?.chats) ? parsed.chats : []) {
        const chat = sanitizeChat(c);
        if (chat) out.chats.push(chat);
      }
      if (out.chats.some((c) => c.id === parsed?.activeId)) {
        out.activeId = parsed.activeId;
      }
    }
    const historyRaw = localStorage.getItem(LEGACY_HISTORY_KEY);
    if (historyRaw) {
      const msgs = sanitizeMessages(JSON.parse(historyRaw));
      if (msgs.length) {
        const chat = {
          id: genChatId(),
          createdAt: Date.now(),
          updatedAt: Date.now(),
          messages: msgs,
        };
        out.chats.push(chat);
        if (!out.activeId) out.activeId = chat.id;
      }
    }
  } catch (e) {}
  return out;
}

export async function initStore() {
  db = await idbOpen();
  const [rawChats, savedActiveId] = await Promise.all([
    idbRequest(idbChats("readonly").getAll()),
    idbRequest(idbMeta("readonly").get("activeId")),
  ]);
  store.chats = (rawChats || []).map(sanitizeChat).filter(Boolean);
  store.activeId = savedActiveId || null;

  const legacy = readLegacyData();
  if (legacy.chats.length) {
    const known = new Set(store.chats.map((c) => c.id));
    const imported = legacy.chats.filter((c) => !known.has(c.id));
    if (imported.length) {
      const tx = db.transaction("chats", "readwrite");
      for (const c of imported) tx.objectStore("chats").put(c);
      await new Promise((resolve, reject) => {
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      });
      store.chats.push(...imported);
    }
    if (!currentChat() && legacy.activeId) {
      store.activeId = legacy.activeId;
      idbPutActiveId(store.activeId);
    }
  }
  try {
    localStorage.removeItem(LEGACY_STORE_KEY);
    localStorage.removeItem(LEGACY_HISTORY_KEY);
  } catch (e) {}

  if (!currentChat()) store.activeId = null;
}

export function currentChat() {
  return store.chats.find((c) => c.id === store.activeId) || null;
}

export function chatTitle(chat) {
  if (chat.title) return chat.title;
  const firstUser = chat.messages.find((m) => m.role === "user");
  const text = (firstUser?.content || "Untitled chat")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > 60 ? text.slice(0, 60) + "…" : text;
}
