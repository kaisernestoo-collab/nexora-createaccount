import { NextResponse } from "next/server";
import { createHash } from "crypto";
import { db } from "@/lib/db";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const email = String(body.email || "").trim().toLowerCase();
  const code = String(body.code || "").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return NextResponse.json({ error: "Email tidak valid." }, { status: 400 });
  if (!/^\d{6}$/.test(code))
    return NextResponse.json({ error: "Masukkan kode 6 digit." }, { status: 400 });

  const conn = await db().getConnection();
  try {
    await conn.beginTransaction();
    const [rows] = await conn.execute<any[]>(
      "SELECT * FROM ucp_email_verifications WHERE email=? AND status='pending' ORDER BY id DESC LIMIT 1 FOR UPDATE", [email]
    );
    if (!rows.length) { await conn.rollback(); return NextResponse.json({ error: "Tidak ada kode aktif. Minta kode baru." }, { status: 404 }); }
    const request = rows[0];
    if (new Date(request.expires_at).getTime() <= Date.now()) {
      await conn.execute("UPDATE ucp_email_verifications SET status='expired' WHERE id=?", [request.id]);
      await conn.commit();
      return NextResponse.json({ error: "Kode sudah kedaluwarsa. Minta kode baru." }, { status: 400 });
    }
    if (request.attempts >= 5) {
      await conn.execute("UPDATE ucp_email_verifications SET status='failed' WHERE id=?", [request.id]);
      await conn.commit();
      return NextResponse.json({ error: "Batas percobaan tercapai. Minta kode baru." }, { status: 429 });
    }
    const submitted = createHash("sha256").update(code).digest("hex");
    if (submitted !== request.code_hash) {
      await conn.execute("UPDATE ucp_email_verifications SET attempts=attempts+1 WHERE id=?", [request.id]);
      await conn.commit();
      return NextResponse.json({ error: "Kode verifikasi salah." }, { status: 400 });
    }
    await conn.execute("INSERT INTO ucp_accounts (username, email) VALUES (?, ?)", [request.ucp_username, email]);
    await conn.execute("UPDATE ucp_email_verifications SET status='verified' WHERE id=?", [request.id]);
    await conn.commit();
    return NextResponse.json({ ok: true, username: request.ucp_username });
  } catch (error: any) {
    await conn.rollback();
    if (error?.code === "ER_DUP_ENTRY") return NextResponse.json({ error: "Username UCP atau email sudah digunakan." }, { status: 409 });
    console.error("Email verification error:", error);
    return NextResponse.json({ error: "Pendaftaran gagal. Periksa konfigurasi database." }, { status: 500 });
  } finally { conn.release(); }
}
