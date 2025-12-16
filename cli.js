#!/usr/bin/env node

const fs     = require("fs");
const path   = require("path");
const chrono = require("chrono-node");
const { format } = require("date-fns");

// Map simple repeats -> Tasks plugin syntax
function mkRecurrence(r) {
  r = r.toLowerCase();
  if (r.match(/daily|day/))   return "🔁 1d";
  if (r.match(/weekly|week/)) return "🔁 1w";
  if (r.match(/monthly|month/)) return "🔁 1M";
  if (r.match(/yearly|year/)) return "🔁 1y";
  // allow ISO style: 2w,3d,1M, etc.
  if (r.match(/^\d+[dMyw]$/))  return `🔁 ${r}`;
  return `🔁 ${r}`;
}

function formatDate(d) {
  return format(d, "yyyy-MM-dd");
}

// Take all tokens after “add” and split into keyed items or text
function parseSmartTokens(tokens) {
  const result = {
    textParts: [],
    due:       null,
    repeat:    null,
    tags:      [],
    priority:  null,
    list:      null,
    location:  null,
  };

  tokens.forEach(tok => {
    const [rawKey, ...rest] = tok.split(":");
    const key = rawKey.toLowerCase();
    const val = rest.join(":");
    switch (key) {
      case "due":
      case "d":
        // Natural language due date
        const dt = chrono.parseDate(val);
        if (dt) result.due = formatDate(dt);
        break;

      case "repeat":
      case "r":
        result.repeat = mkRecurrence(val);
        break;

      case "tag":
      case "tags":
      case "t":
        // allow multiple tags: comma or repeat key
        val.split(/,|\s+/).forEach(tag=>{
          if (tag) result.tags.push( tag.startsWith("#") ? tag : "#" + tag );
        });
        break;

      case "priority":
      case "p":
        const n = parseInt(val);
        if (n>=1 && n<=4) result.priority = `🔺${n}`;
        break;

      case "list":
      case "l":
        // we'll use this to pick file: e.g. inbox -> inbox.md
        result.list = val;
        break;

      case "location":
      case "loc":
      case "place":
        // optional free-form; prepend with 📍
        result.location = `📍 ${val}`;
        break;

      default:
        // if it wasn't key:val, treat as text
        if (rest.length>0) {
          // unknownKey:stuff → include literally in text
          result.textParts.push(tok);
        } else {
          // plain word → part of description
          result.textParts.push(tok);
        }
    }
  });

  return result;
}

async function main() {
  const argv = process.argv.slice(2);
  if (argv[0] !== "add") {
    console.error("Usage: otask add <smart syntax tokens>");
    process.exit(1);
  }

  // everything after “add”
  const tokens = argv.slice(1);
  const { textParts, due, repeat, tags, priority, list, location } =
    parseSmartTokens(tokens);

  if (textParts.length === 0) {
    console.error("Error: no task text provided.");
    process.exit(1);
  }

  // Build the one-liner
  const parts = ["- [ ]", textParts.join(" ")];
  if (due)      parts.push("📅", due);
  if (repeat)   parts.push(repeat);
  if (priority) parts.push(priority);
  if (location) parts.push(location);
  if (tags.length) parts.push(...tags);

  const line = parts.join(" ").trim() + "\n";

  // Decide file to append to
  // Default: tasks.md in CWD; if list:inbox → inbox.md
  const vaultRoot = process.cwd();
  const filename  = list ? `${list}.md` : "tasks.md";
  const filePath  = path.join(vaultRoot, filename);

  fs.appendFileSync(filePath, line, "utf8");
  console.log(`Appended to ${filename}: ${line.trim()}`);
}

main().catch(err=>{
  console.error(err);
  process.exit(1);
});
