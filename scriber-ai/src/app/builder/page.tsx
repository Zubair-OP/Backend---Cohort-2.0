import type { Metadata } from "next";
import { Suspense } from "react";

import { Builder } from "@/components/builder/builder";
import { SiteHeader } from "@/components/site/header";

export const metadata: Metadata = {
  title: "Free Online Resume Builder",
  description:
    "Build your resume in six short steps. Gemini rewrites your experience for ATS scanners and you download a PDF in one of five templates. No sign-up needed to download.",
  alternates: { canonical: "/builder" },
  openGraph: { url: "/builder" },
};

export default function BuilderPage() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="flex-grow pt-[72px]">
        <h1 className="sr-only">Resume builder</h1>
        <Suspense
          fallback={
            <div className="wrap py-24 text-center text-muted" role="status">
              Loading the builder…
            </div>
          }
        >
          <Builder />
        </Suspense>
      </main>
    </>
  );
}
