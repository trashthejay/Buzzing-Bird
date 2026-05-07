import type { Metadata } from "next";
import { AuthProvider } from "@/lib/auth";
import { NavBar } from "@/components/nav-bar";
import "./globals.css";

export const metadata: Metadata = {
  title: "Buzzing Bird",
  description: "Church career mentorship directory for Greenrain members and mentors."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <NavBar />
          <main className="pb-20 sm:pb-0">{children}</main>
        </AuthProvider>
      </body>
    </html>
  );
}
