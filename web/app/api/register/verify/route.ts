import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { db } from "@/lib/db";
export async function POST(req: Request) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "Login Discord terlebih dahulu." }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const code = String(body.code || "");
  if (!/^\d{6}$/.test(code)) return NextResponse.json({ error: "Masukkan kode 6 digit." }, { status: 400 });
  const conn = await db().getConnection();
  try {
    await conn.beginTransaction();
    const [rows] = await conn.execute<any[]>("SELECT * FROM ucp_verification_requests WHERE discord_id=? AND status='sent' ORDER BY id DESC LIMIT 1 FOR UPDATE", [user.id]);
    if (!rows.length) { await conn.rollback(); return NextResponse.json({ error: "Tidak ada kode aktif. Minta kode baru." }, { status: 404 }); }
    const request = rows[0];
    if (new Date(request.expires_at).getTime() <= Date.now()) {
      await conn.execute("UPDATE ucp_verification_requests SET status='expired' WHERE id=?", [request.id]);
      await conn.commit(); return NextResponse.json({ error: "Kode sudah kedaluwarsa. Minta kode baru." }, { status: 400 });
    }
    if (request.attempts >= 5) {
      await conn.execute("UPDATE ucp_verification_requests SET status='failed' WHERE id=?", [request.id]);
      await conn.commit(); return NextResponse.json({ error: "Batas percobaan tercapai. Minta kode baru." }, { status: 429 });
    }
    if (request.verification_code !== code) {
      await conn.execute("UPDATE ucp_verification_requests SET attempts=attempts+1 WHERE id=?", [request.id]);
      await conn.commit(); return NextResponse.json({ error: "Kode verifikasi salah." }, { status: 400 });
    }
    await conn.execute("INSERT INTO ucp_accounts (username, discord_id) VALUES (?, ?)", [request.ucp_username, user.id]);
    await conn.execute("UPDATE ucp_verification_requests SET status='verified' WHERE id=?", [request.id]);
    await conn.commit();
    return NextResponse.json({ ok: true, username: request.ucp_username });
  } catch (e: any) {
    await conn.rollback();
    if (e?.code === "ER_DUP_ENTRY") return NextResponse.json({ error: "Username atau Discord sudah digunakan." }, { status: 409 });
    return NextResponse.json({ error: "Pendaftaran gagal. Periksa database." }, { status: 500 });
  } finally { conn.release(); }
}
