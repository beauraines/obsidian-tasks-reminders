# Obsidian-Tasks-CLI Setup Instructions

This project provides:

• A CLI (`otask`) for smart-adding tasks to your Obsidian vault using RTM-style syntax.
• A sync script (`sync.js`) that parses your vault’s markdown and upserts tasks into Azure Table Storage.
• An Azure Function (`function/index.js`) that triggers on a schedule, reads due/overdue tasks, sends reminders via Pushover, and marks them notified.


Follow these steps to get all components up and running:

---
## 1. Project Initialization

1. Open a terminal and navigate to the project folder:
```
cd ~/projects/obsidian-tasks-cli
```
2. Initialize npm (if you haven’t already):
```
npm init -y
```
3. (Optional) Verify that `package.json` has a `bin` entry for your CLI:
```json
"bin": {
  "otask": "./cli.js"
}
```

---
## 2. Install Dependencies

### CLI (`cli.js`)
```
npm install chrono-node date-fns yargs
```
```
npm install chrono-node date-fns yargs
```

### Sync Script (`sync.js`)
```
npm install @azure/data-tables glob dayjs crypto
```

### Testing Environment (Jest)
```
npm install --save-dev jest
``` 

Add the following to your `package.json` under `scripts`:
```json
"scripts": {
  "test": "jest"
}
```

Run tests with:
```
npm test
```

---

### CLI (`cli.js`)

Inside `function/` (or at project root if you prefer):
```
cd function
npm init -y
npm install @azure/data-tables node-fetch dayjs
```

---
## 3. Make the CLI Executable

```
chmod +x cli.js
npm link
```

This makes `otask` available globally.

---
## 4. Configure Environment Variables

Set the following in your shell, CI runner, or Azure Function settings:

- **AZURE_STORAGE_CONNECTION_STRING** – your Storage account connection string
- **AZURE_TABLE_NAME** – (e.g. `Tasks`)
- **PUSHOVER_USER_KEY** – your Pushover user key
- **PUSHOVER_API_TOKEN** – your Pushover API token
- **OBSIDIAN_VAULT_PATH** – path to your vault (for `sync.js`)

Example (`.env` file or export statements):
```bash
export AZURE_STORAGE_CONNECTION_STRING=""
export AZURE_TABLE_NAME="Tasks"
export PUSHOVER_USER_KEY=""
export PUSHOVER_API_TOKEN=""
export OBSIDIAN_VAULT_PATH="/path/to/your/vault"
```

---
## 5. Schedule the Sync Script

### Cron (Linux/macOS)
```
# run daily at 2am
0 2 * * * cd ~/projects/obsidian-tasks-cli && node sync.js >> sync.log 2>&1
```

### GitHub Actions
Create `.github/workflows/sync.yml`:
```yaml
name: Daily Vault Sync
on:
  schedule:
    - cron: '0 2 * * *'
jobs:
  sync:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
      - name: Install deps
        run: npm ci
      - name: Run sync script
        env:
          AZURE_STORAGE_CONNECTION_STRING: ${{ secrets.AZURE_STORAGE_CONNECTION_STRING }}
          AZURE_TABLE_NAME: ${{ secrets.AZURE_TABLE_NAME }}
          OBSIDIAN_VAULT_PATH: ${{ env.GITHUB_WORKSPACE }}/path/to/vault
        run: node sync.js
```

---
## 6. Deploy the Azure Function

1. In the Azure Portal or via the Azure CLI, create a Function App (Node.js runtime).
2. In your Function’s **Configuration**, set the same environment variables as above.
3. Deploy the `function/` folder contents to your Function App (via VS Code Azure extension, Azure CLI `func deploy`, or GitHub Actions).
4. Confirm the timer trigger runs (check logs in the portal).

---
## 7. Verify & Test

1. Create a test task in your vault:
   ```markdown
   - [ ] Test reminder 📅 TODAY 🔁 1d #test
   ```
2. Commit & push (if using GitHub Actions).
3. Confirm your Azure Table has a new entity for today’s partition.
4. Wait for the Function to fire; verify you receive a Pushover notification.

---

You’re now all set:  
• Use `otask add ...` for quick CLI entry  
• Recurrences and queries managed by Obsidian Tasks plugin  
• Automated daily sync + push notifications via Azure  

Happy tasking!