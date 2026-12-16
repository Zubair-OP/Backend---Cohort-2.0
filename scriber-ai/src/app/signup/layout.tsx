import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Create a Free Account",
  description: "Create a free Scriber account to save time on every application and check your ATS score.",
  robots: { index: false, follow: true },
  alternates: { canonical: "/signup" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
