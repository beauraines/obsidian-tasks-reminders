#!/usr/bin/env node

const fs     = require("fs");
const path   = require("path");
const chrono = require("chrono-node");
const { format } = require("date-fns");

/**
 * Map simple repeats -> Tasks plugin syntax
 */
function mkRecurrence(r) {
  r = r.toLowerCase();
  if (r.match(/daily|day/))    return "🔁 1d";
  if (r.match(/weekly|week/))  return "🔁 1w";
  if (r.match(/monthly|month/))return "🔁 1M";
  if (r.match(/yearly|year/))  return "🔁 1y";
  // allow ISO style: 2w,3d,1M, etc.
  if (r.match(/^\d+[dMyw]$/))  return `🔁 ${r}`;
  return `🔁 ${r}`;
}

function formatDate(d) {
  return format(d, "yyyy-MM-dd");
}

/**
 * Parse tokens based on RTM smart add syntax and our CLI extensions
 */
function parseSmartTokens(tokens) {
  const result = {
    textParts: [],
    due:       null,
    start:     null,
    repeat:    null,
    tags:      [],
    priority:  null,
    list:      null,
    location:  null
  };

  tokens.forEach(tok => {
    // Priority via !n (e.g. !1)
    if (/^![1-4]$/.test(tok)) {
      result.priority = `🔺${tok.slice(1)}`;
      return;
    }
    // Due date via ^token (e.g. ^tomorrow or ^2024-06-15)
    if (/^\^.+/.test(tok)) {
      const val = tok.slice(1);
      const dt = chrono.parseDate(val);
      if (dt) result.due = formatDate(dt);
      return;
    }
    // Start date via ~token (e.g. ~next Monday)
    if (/^~.+/.test(tok)) {
      const val = tok.slice(1);
      const dt = chrono.parseDate(val);
      if (dt) result.start = formatDate(dt);
      return;
    }
    // Recurrence via *token (e.g. *weekly or *2w)
    if (/^\*.+/.test(tok)) {
      const val = tok.slice(1);
      result.repeat = mkRecurrence(val);
      return;
    }
    // Tag via #tag
    if (/^#\w+/.test(tok)) {
      result.tags.push(tok);
      return;
    }
    // location via @place
    if (/^@.+/.test(tok)) {
      result.location = `📍 ${tok.slice(1)}`;
      return;
    }
    // key:value syntax
    const [rawKey, ...rest] = tok.split(":");
    const key = rawKey.toLowerCase();
    const val = rest.join(":");
    switch (key) {
      case "due": // fallback due syntax
      case "d":
        if (val) {
          const dt = chrono.parseDate(val);
          if (dt) result.due = formatDate(dt);
        }
        return;
      case "start":
      case "s":
        if (val) {
          const dt = chrono.parseDate(val);
          if (dt) result.start = formatDate(dt);
        }
        return;
      case "repeat": // fallback repeat
      case "r":
        if (val) result.repeat = mkRecurrence(val);
        return;
      case "tag":
      case "tags":
      case "t":
        val.split(/,|\s+/).forEach(tag => {
          if (tag) result.tags.push(tag.startsWith("#") ? tag : `#${tag}`);
        });
        return;
      case "priority":
      case "p":
        const n = parseInt(val, 10);
        if (n >= 1 && n <= 4) result.priority = `🔺${n}`;
        return;
      case "list":
      case "l":
        if (val) result.list = val;
        return;
      case "location":
      case "loc":
        if (val) result.location = `📍 ${val}`;
        return;
      default:
        // no recognized key, treat as text
        result.textParts.push(tok);
        return;
    }
  });

  return result;
}

async function main() {
  const argv = process.argv.slice(2);
  if (argv[0] !== "add") {
    console.error("Usage: otask add <smart tokens>");
    process.exit(1);
  }

  const tokens = argv.slice(1);
  const { textParts, due, start, repeat, tags, priority, list, location } = parseSmartTokens(tokens);

  if (textParts.length === 0) {
    console.error("Error: no task text provided.");
    process.exit(1);
  }

  // Build the one-liner
  const parts = ["- [ ]", textParts.join(" ")];
  if (start)    parts.push("⏳", start);
  if (due)      parts.push("📅", due);
  if (repeat)   parts.push(repeat);
  if (priority) parts.push(priority);
  if (location) parts.push(location);
  if (tags.length) parts.push(...tags);

  const line = parts.join(" ").trim() + "\n";

  // Determine file to append to
  const vaultRoot = process.cwd();
  const filename  = list ? `${list}.md` : "tasks.md";
  const filePath  = path.join(vaultRoot, filename);

  fs.appendFileSync(filePath, line, "utf8");
  console.log(`Appended to ${filename}: ${line.trim()}`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});

// Export for testing
module.exports = {
  mkRecurrence,
  formatDate,
  parseSmartTokens
};
