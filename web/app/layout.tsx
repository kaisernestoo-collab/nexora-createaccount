import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "Nexora Roleplay | UCP Registration",
  description: "Daftarkan akun UCP Nexora Roleplay dengan verifikasi email."
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="id"><body>{children}</body></html>;
}
