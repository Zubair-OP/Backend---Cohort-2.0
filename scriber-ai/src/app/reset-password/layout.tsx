import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Choose a New Password",
  description: "Choose a new password for your Scriber account.",
  robots: { index: false, follow: true },
  alternates: { canonical: "/reset-password" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
