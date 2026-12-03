import { NextResponse } from "next/server";
import { randomInt } from "crypto";
import { getSession } from "@/lib/session";
import { db } from "@/lib/db";
export async function POST(req: Request) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "Login Discord terlebih dahulu." }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const username = String(body.username || "").trim();
  if (!/^[A-Za-z0-9_]{3,32}$/.test(username)) return NextResponse.json({ error: "Username harus 3–32 karakter, hanya huruf, angka, dan _." }, { status: 400 });
  try {
    const pool = db();
    const [existing] = await pool.execute<any[]>("SELECT id FROM ucp_accounts WHERE username = ? OR discord_id = ? LIMIT 1", [username, user.id]);
    if (existing.length) return NextResponse.json({ error: "Username UCP atau Discord ini sudah terdaftar." }, { status: 409 });
    const [recent] = await pool.execute<any[]>("SELECT id FROM ucp_verification_requests WHERE discord_id = ? AND created_at > (NOW() - INTERVAL 60 SECOND) AND status IN ('pending','sent') LIMIT 1", [user.id]);
    if (recent.length) return NextResponse.json({ error: "Tunggu 60 detik sebelum meminta kode baru." }, { status: 429 });
    const code = String(randomInt(0, 1000000)).padStart(6, "0");
    await pool.execute("UPDATE ucp_verification_requests SET status='expired' WHERE discord_id=? AND status IN ('pending','sent')", [user.id]);
    await pool.execute("INSERT INTO ucp_verification_requests (discord_id, discord_username, ucp_username, verification_code, expires_at) VALUES (?, ?, ?, ?, DATE_ADD(NOW(), INTERVAL 5 MINUTE))", [user.id, user.username, username, code]);
    return NextResponse.json({ ok: true, message: "Permintaan verifikasi dibuat." });
  } catch { return NextResponse.json({ error: "Database belum siap atau tabel belum dibuat." }, { status: 500 }); }
}
