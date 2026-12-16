import type { Metadata } from "next";

import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";
import { TemplatesBrowser } from "@/components/templates/browser";
import { SITE_URL, TEMPLATES } from "@/lib/site";

export const metadata: Metadata = {
  title: "Free ATS-Friendly Resume Templates",
  description:
    "Five free resume templates that pass ATS scanners: Formal, Creative, Precision, Capability and Purity. Pick one and fill it in with AI help.",
  alternates: { canonical: "/templates" },
  openGraph: { url: "/templates" },
};

const listSchema = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  name: "Scriber resume templates",
  itemListElement: TEMPLATES.map((t, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: `${t.name} resume template`,
    url: `${SITE_URL}/builder?template=${t.id}`,
    image: `${SITE_URL}${t.image}`,
  })),
};

export default function TemplatesPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(listSchema) }} />
      <SiteHeader />
      <main id="main" className="flex-grow pt-[72px]">
        <section className="section">
          <div className="wrap">
            <p className="t-eyebrow enter">Templates</p>
            <h1 className="t-hero mt-4 max-w-3xl enter" style={{ ["--d" as string]: "80ms" }}>
              Free ATS-friendly resume templates
            </h1>
            <p className="t-lead mt-5 max-w-2xl enter" style={{ ["--d" as string]: "200ms" }}>
              Five layouts, all exported as text-based PDFs that applicant tracking systems can read. Pick one to open the builder.
            </p>
            <div className="mt-14 enter" style={{ ["--d" as string]: "300ms" }}>
              <TemplatesBrowser />
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
