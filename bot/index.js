const { Client, GatewayIntentBits } = require("discord.js");
const mysql = require("mysql2/promise");

const required = ["BOT_TOKEN", "DB_HOST", "DB_USER", "DB_PASSWORD", "DB_NAME"];
for (const key of required) if (!process.env[key]) {
  console.error(`Missing environment variable: ${key}`); process.exit(1);
}
const pool = mysql.createPool({
  host: process.env.DB_HOST, port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER, password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME, waitForConnections: true, connectionLimit: 5
});
const client = new Client({ intents: [GatewayIntentBits.Guilds] });
let busy = false;

async function processQueue() {
  if (busy) return;
  busy = true;
  try {
    const [rows] = await pool.execute(
      "SELECT id, discord_id, ucp_username, verification_code FROM ucp_verification_requests WHERE status='pending' AND expires_at > NOW() ORDER BY id ASC LIMIT 10"
    );
    for (const row of rows) {
      try {
        const user = await client.users.fetch(row.discord_id);
        await user.send({
          content: `**NEXORA ROLEPLAY — VERIFIKASI UCP**\n\nKode verifikasi untuk username **${row.ucp_username}**:\n\n# \`${row.verification_code}\`\n\nKode berlaku selama 5 menit. Jangan bagikan kode ini kepada siapa pun.`
        });
        await pool.execute("UPDATE ucp_verification_requests SET status='sent', sent_at=NOW() WHERE id=? AND status='pending'", [row.id]);
      } catch (err) {
        console.error(`Could not DM Discord user ${row.discord_id}:`, err.message);
        await pool.execute("UPDATE ucp_verification_requests SET status='failed' WHERE id=? AND status='pending'", [row.id]);
      }
    }
    await pool.execute("UPDATE ucp_verification_requests SET status='expired' WHERE status IN ('pending','sent') AND expires_at <= NOW()");
  } catch (err) { console.error("Queue error:", err.message); }
  finally { busy = false; }
}
client.once("ready", () => {
  console.log(`Nexora UCP bot online as ${client.user.tag}`);
  processQueue();
  setInterval(processQueue, 5000);
});
client.login(process.env.BOT_TOKEN);
