import { NextResponse } from "next/server";
import { createHash, randomInt } from "crypto";
import { db } from "@/lib/db";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const email = String(body.email || "").trim().toLowerCase();
  const username = String(body.username || "").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 190)
    return NextResponse.json({ error: "Masukkan alamat email yang valid." }, { status: 400 });
  if (!/^[A-Za-z0-9_]{3,22}$/.test(username))
    return NextResponse.json({ error: "Username UCP harus 3–22 karakter, hanya huruf, angka, dan _." }, { status: 400 });
  if (!process.env.RESEND_API_KEY || !process.env.MAIL_FROM)
    return NextResponse.json({ error: "Pengiriman email belum dikonfigurasi oleh administrator." }, { status: 503 });

  try {
    const pool = db();
    const [exists] = await pool.execute<any[]>(
      "SELECT id FROM ucp_accounts WHERE username = ? OR email = ? LIMIT 1", [username, email]
    );
    if (exists.length) return NextResponse.json({ error: "Username UCP atau email tersebut sudah terdaftar." }, { status: 409 });
    const [recent] = await pool.execute<any[]>(
      "SELECT id FROM ucp_email_verifications WHERE email = ? AND created_at > (NOW() - INTERVAL 60 SECOND) AND status = 'pending' LIMIT 1", [email]
    );
    if (recent.length) return NextResponse.json({ error: "Tunggu 60 detik sebelum meminta kode baru." }, { status: 429 });

    const code = String(randomInt(0, 1000000)).padStart(6, "0");
    const codeHash = createHash("sha256").update(code).digest("hex");
    await pool.execute("UPDATE ucp_email_verifications SET status='expired' WHERE email=? AND status='pending'", [email]);
    await pool.execute(
      "INSERT INTO ucp_email_verifications (email, ucp_username, code_hash, expires_at) VALUES (?, ?, ?, DATE_ADD(NOW(), INTERVAL 5 MINUTE))",
      [email, username, codeHash]
    );

    const sent = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.MAIL_FROM,
        to: [email],
        subject: "Kode Verifikasi Nexora Roleplay",
        text: `Halo!\n\nKode verifikasi Nexora Roleplay kamu adalah: ${code}\n\nKode berlaku selama 5 menit. Jangan bagikan kode ini kepada siapa pun. Jika kamu tidak meminta kode ini, abaikan email ini.`
      })
    });
    if (!sent.ok) {
      await pool.execute("UPDATE ucp_email_verifications SET status='failed' WHERE email=? AND status='pending'", [email]);
      console.error("Resend email error:", await sent.text());
      return NextResponse.json({ error: "Email gagal dikirim. Periksa alamat email atau coba lagi nanti." }, { status: 502 });
    }
    return NextResponse.json({ ok: true, message: "Kode verifikasi telah dikirim ke email kamu." });
  } catch (error) {
    console.error("Email verification start error:", error);
    return NextResponse.json({ error: "Database belum siap. Pastikan schema.sql sudah diimpor." }, { status: 500 });
  }
}
