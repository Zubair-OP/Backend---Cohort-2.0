import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Log In",
  description: "Log in to Scriber to check your resume's ATS score and manage your plan.",
  robots: { index: false, follow: true },
  alternates: { canonical: "/login" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
