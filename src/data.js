import { SHEET_ID, TABS, OPTIONAL_TABS } from "./config.js";

const CACHE_KEY = "sec202-tracker-cache-v1";

// Google's visualization endpoint returns a tab as CSV for any sheet shared
// "anyone with the link can view", and it allows cross-site requests.
function tabUrl(tabName) {
  const params = new URLSearchParams({ tqx: "out:csv", headers: "1", sheet: tabName });
  return `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?${params}`;
}

// Small RFC 4180 CSV parser: quoted fields, doubled quotes, newlines in quotes.
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }
  if (field !== "" || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

// Turn CSV rows into objects keyed by the header text, dropping blank rows.
function toRecords(rows) {
  if (!rows.length) return [];
  const headers = rows[0].map((h) => h.trim());
  return rows
    .slice(1)
    .filter((r) => r.some((c) => c.trim() !== ""))
    .map((r) => Object.fromEntries(headers.map((h, i) => [h, (r[i] ?? "").trim()])));
}

async function fetchTab(tabName) {
  const res = await fetch(tabUrl(tabName), { cache: "no-store" });
  if (!res.ok) throw new Error(`${tabName}: HTTP ${res.status}`);
  const text = await res.text();
  // A sheet that is not shared returns a Google sign-in page, not CSV.
  if (/^\s*<!doctype html|<html/i.test(text)) {
    throw new Error(`${tabName}: the Sheet is not readable (is link sharing on?)`);
  }
  return toRecords(parseCsv(text));
}

// An optional tab that fails to load comes back empty rather than failing the page.
async function fetchEntry(key, name) {
  try {
    return [key, await fetchTab(name)];
  } catch (error) {
    if (OPTIONAL_TABS.includes(key)) {
      console.warn(error);
      return [key, []];
    }
    throw error;
  }
}

function readCache() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeCache(data) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(data));
  } catch {
    /* storage unavailable: the app still works without it */
  }
}

// Loads every tab. On failure, returns the last copy this browser saw (if any)
// and marks it stale so the page can say so.
export async function loadAll() {
  try {
    const entries = await Promise.all(Object.entries(TABS).map(([key, name]) => fetchEntry(key, name)));
    const data = { ...Object.fromEntries(entries), fetchedAt: new Date().toISOString() };
    writeCache(data);
    return { data, stale: false, error: null };
  } catch (error) {
    const cached = readCache();
    if (cached) return { data: cached, stale: true, error };
    throw error;
  }
}
