# Architecture Overview

This diagram summarizes the end-to-end flow for syncing and notifying Obsidian Tasks:

```mermaid
flowchart LR
    vault[Obsidian Vault\n(Markdown Tasks)]
    sync[Node.js sync.js]\n(run daily via cron/GitHub Action)
    table[Azure Table Storage\n(Tasks)]
    func[Azure Function\n(timer trigger)]
    notify[Pushover / IFTTT\n(webhook)]

    vault -->|Daily sync| sync
    sync -->|Upsert open tasks| table
    table -->|Timer trigger| func
    func -->|Read due / overdue| table
    func -->|Send notifications| notify
    func -->|Mark as notified| table
```

**Notes:**

- The **sync** script scans your vault for unchecked tasks with due dates ≤ today and upserts them into an Azure Table.
- The **Azure Function** runs on a timer, queries the Table for due/overdue tasks, fires your Pushover or IFTTT webhook for each, and marks them "notified" to avoid duplicates.
- Vault sync is handled via Git, and the Obsidian Tasks plugin takes care of recurrences and next-instance creation.
