# obsidian-tasks-cli

A lightweight, self-hosted task management pipeline for Obsidian that mimics Remember The Milk (RTM) functionality:

1. A Node.js **CLI** (`otask`) to _add tasks_ via RTM-style smart syntax directly into your vault.
2. A **sync script** (`sync.js`) that parses Obsidian Tasks items and upserts open tasks into an Azure Table.
3. An **Azure Function** (`function/`) that reads due/overdue tasks from the Table and sends push notifications (Pushover or IFTTT), marking them as `Notified`.

All your data remains in plaintext Markdown, Git-synced across devices, with recurrence handled in-vault by the Obsidian Tasks plugin.

---

## Features

**CLI (`otask`)**
- Smart-add syntax (`due:`, `repeat:`, `tag:`, `priority:`, `list:`) just like RTM Smart Add
- Emits a single-line Obsidian Tasks Markdown checkbox
- Append tasks into any file (e.g. `tasks.md`, `inbox.md`, or daily note)

**Sync Script (`sync.js`)**
- Walks your vault Markdown files
- Parses unchecked Tasks items (`- [ ] ... 📅 YYYY-MM-DD 🔁 ...`)
- Upserts each task into an Azure Table (partitioned by date)

**Azure Function**
- Timer-triggered (e.g. hourly)
- Queries Azure Table for due or overdue tasks not yet notified
- Sends Pushover or IFTTT push alerts
- Marks tasks as `Notified` to avoid duplicates

---

## Repo Structure

```
obsidian-tasks-cli/
├── cli.js           # Node.js smart-add CLI
├── sync.js          # Vault → Azure Table sync script
├── function/        # Azure Function to send reminders
│   ├── index.js
│   └── function.json
├── ARCHITECTURE.md  # Mermaid diagram and notes
└── SETUP.md         # Step-by-step setup instructions
```

---

## Prerequisites

- Node.js (>= 16)
- Azure Storage account (Table API)
- Pushover account (or IFTTT webhook)
- Git (for vault syncing)
- Obsidian with the Tasks plugin installed

---

## Getting Started

### 1. Install dependencies

```bash
cd ~/projects/obsidian-tasks-cli
npm install chrono-node date-fns @azure/data-tables glob dayjs crypto node-fetch yargs
```

### 2. Install CLI globally

```bash
npm link
```

This exposes the `otask` command in your shell.

### 3. Configure environment variables

Create a `.env` file or set in your CI/VM:

```
AZURE_STORAGE_CONNECTION_STRING=...   # from Azure portal
AZURE_TABLE_NAME=Tasks
PUSHOVER_USER_KEY=...                # from Pushover settings
PUSHOVER_API_TOKEN=...               # from Pushover app
OBSIDIAN_VAULT_PATH=/path/to/vault
```

### 4. Add tasks via CLI

```bash
# Example: Smart-add
otask add "Finish report" due:tomorrow repeat:weekly tag:work priority:1 list:inbox
```

### 5. Sync script (Vault → Azure)

- **Manual run:**
  ```bash
  node sync.js
  ```
- **Automated:** Schedule via cron or GitHub Actions (daily or at your desired cadence).

### 6. Deploy Azure Function (Reminders)

- Deploy the `function/` folder to your Function App
- Ensure environment variables from step 3 are set in the Function’s Settings
- The timer trigger in `function.json` runs hourly by default

---

## Usage

- Keep writing tasks in your vault using Obsidian Tasks plugin syntax or the `otask` CLI.
- The sync job upserts tasks to Azure Table, respecting recurrence handled by the plugin.
- The Azure Function sends timely push reminders for due / overdue tasks.

All data remains in your Markdown vault, versioned by Git.

---

## Note on Task Sync Script

The `sync.js` script deliberately filters which tasks get uploaded to Azure Table Storage, so you won’t see _every_ checkbox in your vault. By default it:

- Only matches unchecked Tasks-plugin style checkboxes (`- [ ]`). Completed tasks (`- [x]`) are ignored.
- Only upserts tasks that include a `📅 YYYY-MM-DD` due date tag. Undated tasks are skipped.
- Uses a unique key derived from the file path and line number (`hashId(file, line)`) to upsert rather than duplicate entries.

This design keeps your table focused on actionable, due-dated, open tasks.

### Potential Future Enhancements

- Loosen the regex in `parseTaskLine()` to include undated tasks (or tasks with a `⏳` start date) and store them in a separate partition/table.
- Add support for `⏳` (start dates) and other inline metadata like locations, contexts, or URLs.
- Generate more stable row keys (e.g. based on a persistent task ID) to handle moved or reordered tasks without creating “new” entries.
- Extend metadata parsing for priority, tags, custom fields, and map them to table columns for richer filtering/alerting.
- Automatically retire or archive past-due tasks based on additional markers or status updates.

---

## Contributing

Feel free to open issues or pull requests to:
- Add new `otask` smart syntax keys
- Extend recurrence parsing or date formats
- Integrate with other notification services (e.g. IFTTT, Slack)

---

_Licensed under MIT_