// index.js
const { TableClient } = require("@azure/data-tables");
const fetch = require("node-fetch");
const dayjs = require("dayjs");

module.exports = async function (context, myTimer) {
  const conn  = process.env.AZURE_STORAGE_CONNECTION_STRING;
  const table = process.env.AZURE_TABLE_NAME;
  const user  = process.env.PUSHOVER_USER_KEY;
  const token = process.env.PUSHOVER_API_TOKEN;
  const client = TableClient.fromConnectionString(conn, table);

  const todayKey = dayjs().format("YYYYMMDD");
  // Query all with PartitionKey <= todayKey AND Notified == false
  const entities = client.listEntities({
    queryOptions: {
      filter: `PartitionKey le '${todayKey}' and Notified eq false`
    }
  });

  for await (const e of entities) {
    const msg = `${e.Text} (due ${e.Due})`;
    // Pushover
    await fetch("https://api.pushover.net/1/messages.json", {
      method: "POST",
      body: new URLSearchParams({
        token,
        user,
        message: msg,
        title: "Obsidian Task Reminder"
      })
    });

    // Mark as notified
    e.Notified = true;
    await client.updateEntity(e, "Merge");
    context.log(`Notified: ${e.Text}`);
  }
};
