import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, "..", "data");
const DB_FILE = path.join(DATA_DIR, "db.json");

const DEFAULT_DATA = { rooms: {}, feedbacks: {} };

function ensureDataFile() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(DEFAULT_DATA, null, 2));
  }
}

function load() {
  ensureDataFile();
  try {
    const raw = fs.readFileSync(DB_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return {
      rooms: parsed.rooms || {},
      feedbacks: parsed.feedbacks || {},
    };
  } catch (err) {
    console.error("Failed to read db.json, starting fresh:", err.message);
    return { ...DEFAULT_DATA };
  }
}

// In-memory cache, flushed to disk (debounced) on every write.
let cache = load();
let saveTimer = null;

function persist() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    fs.writeFile(DB_FILE, JSON.stringify(cache, null, 2), (err) => {
      if (err) console.error("Failed to persist db.json:", err.message);
    });
  }, 150);
}

export const db = {
  get raw() {
    return cache;
  },
  save() {
    persist();
  },
  reset() {
    cache = { ...DEFAULT_DATA };
    persist();
  },
};
