// sync.js
const { TableClient } = require("@azure/data-tables");
const glob = require("glob");
const fs = require("fs");
const path = require("path");
const dayjs = require("dayjs");
const crypto = require("crypto");

// CONFIG (via env or edit here)
const connectionString = process.env.AZURE_STORAGE_CONNECTION_STRING;
const tableName        = process.env.AZURE_TABLE_NAME     || "Tasks";
const vaultDir         = process.env.OBSIDIAN_VAULT_PATH   || "./YourVault";
if (!connectionString) throw Error("Set AZURE_STORAGE_CONNECTION_STRING");

const client = TableClient.fromConnectionString(connectionString, tableName);

async function ensureTable() {
  try { await client.createTable(); }
  catch (e) { if (e.statusCode !== 409) throw e; }
}

function hashId(filePath, lineNum) {
  return crypto
    .createHash("md5")
    .update(filePath + ":" + lineNum)
    .digest("hex");
}

function parseTaskLine(line) {
  // matches: - [ ] Task text 📅 2024-06-15 🔁 1w #work #urgent
  const m = line.match(
    /^\s*[-*]\s+\[ \]\s+(.*?)             # task text
      (?:\s+📅\s*(\d{4}-\d{2}-\d{2}))?    # optional due date
      (.*)$/x);
  if (!m) return null;

  let [_, text, due, rest] = m;
  // Extract tags (#tag) & recurrence (🔁 something) from rest
  const tags = (rest.match(/#\w+/g) || []).map(t=>t.slice(1));
  const recur = (rest.match(/🔁\s*([^#\s]+)/) || [])[1] || null;

  return { text: text.trim(), due, tags, recur };
}

async function upsertTasks() {
  await ensureTable();
  // Walk .md files
  const files = glob.sync("**/*.md", { cwd: vaultDir, absolute: true });
  for (let file of files) {
    const lines = fs.readFileSync(file, "utf8").split("\n");
    for (let i = 0; i < lines.length; i++) {
      const parsed = parseTaskLine(lines[i]);
      if (!parsed) continue;
      // skip if no due date or due is in future?
      if (!parsed.due) continue;
      const dueDate = dayjs(parsed.due);
      if (!dueDate.isValid()) continue;

      const id = hashId(path.relative(vaultDir, file), i);
      const entity = {
        partitionKey: dueDate.format("YYYYMMDD"),
        rowKey:       id,
        Text:         parsed.text,
        File:         path.relative(vaultDir, file),
        Line:         i,
        Tags:         JSON.stringify(parsed.tags),
        Recur:        parsed.recur || "",
        Due:          parsed.due,
        Notified:     false
      };
      await client.upsertEntity(entity, "Merge");
    }
  }
}

upsertTasks()
  .then(()=>console.log("Sync complete"))
  .catch(err=>console.error(err));
