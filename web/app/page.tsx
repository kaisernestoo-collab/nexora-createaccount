"use client";
import { useState } from "react";

export default function Home() {
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [code, setCode] = useState("");
  const [stage, setStage] = useState<"details" | "code" | "done">("details");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function start(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMessage("");
    try {
      const r = await fetch("/api/email/start", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, username }) });
      const d = await r.json(); if (!r.ok) throw new Error(d.error || "Gagal mengirim kode.");
      setStage("code"); setMessage("Kode verifikasi telah dikirim ke email kamu. Periksa juga folder Spam.");
    } catch (err) { setMessage(err instanceof Error ? err.message : "Terjadi kesalahan."); }
    finally { setBusy(false); }
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMessage("");
    try {
      const r = await fetch("/api/email/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, code }) });
      const d = await r.json(); if (!r.ok) throw new Error(d.error || "Verifikasi gagal.");
      setStage("done"); setMessage(`Pendaftaran UCP ${d.username} berhasil dibuat.`);
    } catch (err) { setMessage(err instanceof Error ? err.message : "Terjadi kesalahan."); }
    finally { setBusy(false); }
  }

  return <main className="shell">
    <nav className="nav"><div className="brand"><span className="brand-mark">N</span><span>NEXORA <small>ROLEPLAY</small></span></div><span className="nav-status"><i/> SYSTEM ONLINE</span></nav>
    <section className="hero">
      <div className="eyebrow"><span/> NEXORA USER CONTROL PANEL</div>
      <h1>Mulai perjalanan<br/><em>roleplay</em> kamu.</h1>
      <p className="intro">Buat akun UCP Nexora dengan verifikasi email yang mudah dan aman.</p>
      <div className="panel">
        <div className="panel-head"><div><span className="step-label">ACCOUNT REGISTRATION</span><h2>{stage === "code" ? "Verifikasi email" : stage === "done" ? "Pendaftaran selesai" : "Daftar akun UCP"}</h2></div><span className="secure"><b>◆</b> SECURE</span></div>
        {stage === "details" && <form onSubmit={start}>
          <label htmlFor="email">ALAMAT EMAIL</label><input id="email" type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="nama@email.com" maxLength={190} required/>
          <p className="hint">Gunakan email aktif yang bisa kamu buka untuk menerima kode verifikasi.</p>
          <label htmlFor="username">USERNAME UCP</label><input id="username" value={username} onChange={e=>setUsername(e.target.value)} placeholder="Contoh: Nama_Pemain" minLength={3} maxLength={22} pattern="[A-Za-z0-9_]+" required/>
          <p className="hint">3–22 karakter: huruf, angka, dan garis bawah (_).</p>
          <button className="primary" disabled={busy}>{busy ? "Mengirim kode..." : "Kirim kode verifikasi"}<span>→</span></button>
        </form>}
        {stage === "code" && <form onSubmit={verify}>
          <label htmlFor="code">KODE VERIFIKASI EMAIL</label><input id="code" className="code-input" value={code} onChange={e=>setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="000000" inputMode="numeric" maxLength={6} required/>
          <p className="hint">Masukkan 6 digit kode yang dikirim ke {email}. Kode berlaku selama 5 menit.</p>
          <button className="primary" disabled={busy || code.length !== 6}>{busy ? "Memverifikasi..." : "Verifikasi & daftarkan"}<span>→</span></button>
          <button type="button" className="text-button" onClick={()=>{setStage("details");setCode("");setMessage("");}}>Kembali</button>
        </form>}
        {stage === "done" && <div className="success"><div className="check">✓</div><p>Akun UCP kamu berhasil didaftarkan.</p></div>}
        {message && <div className="notice">{message}</div>}
        <div className="panel-foot"><span>● EMAIL OTP VERIFICATION</span><span>NEXORA RP © 2026</span></div>
      </div>
      <div className="features"><div><b>01</b><span>Email verification</span></div><div><b>02</b><span>One-time password</span></div><div><b>03</b><span>Secure registration</span></div></div>
    </section>
    <footer>OFFICIAL REGISTRATION PORTAL · NEXORA ROLEPLAY</footer>
  </main>;
}
