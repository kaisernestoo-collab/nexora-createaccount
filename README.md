# Nexora UCP Registration — Email OTP

Website Next.js untuk Vercel. Pemain memasukkan email aktif dan username UCP, menerima OTP 6 digit melalui email, lalu menyelesaikan pendaftaran.

## Penting sebelum deploy

1. Impor `database/schema-email.sql` ke database MySQL yang digunakan website. Script ini hanya membuat dua tabel tambahan (`ucp_accounts` dan `ucp_email_verifications`) dan **tidak mengubah** tabel gamemode `playerucp`.
2. Di Vercel, atur Root Directory ke `web`.
3. Tambahkan Environment Variables berikut:

- `DB_HOST`
- `DB_PORT` (umumnya `3306`)
- `DB_USER`
- `DB_PASSWORD`
- `DB_NAME`
- `RESEND_API_KEY` — API key dari akun Resend
- `MAIL_FROM` — alamat pengirim yang sudah diverifikasi di Resend, misalnya `Nexora Roleplay <noreply@domainkamu.com>`

4. Redeploy project di Vercel.
5. Uji pendaftaran dengan email yang bisa kamu akses.

## Email provider

Pengiriman OTP memakai Resend API melalui server-side request. API key hanya disimpan di Environment Variables Vercel, tidak pernah dikirim ke browser. Domain/alamat pengirim harus diverifikasi di Resend dan sesuai ketentuan akun Resend.

## Catatan integrasi gamemode

Versi ini menyimpan registrasi di tabel `ucp_accounts` sebagai tabel aplikasi website. Versi ini **belum membuat akun langsung di tabel SA-MP `playerucp`**, karena proses pembuatan password/salt dan alur registrasi gamemode perlu disesuaikan dengan kode Pawn yang berjalan. Tabel `playerucp` tidak diubah.

Folder `bot/` dipertahankan dari project sebelumnya, tetapi bot Discord tidak lagi dipakai untuk mengirim OTP pada alur email ini.
