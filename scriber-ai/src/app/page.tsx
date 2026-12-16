import type { Metadata } from "next";

import { Hero } from "@/components/home/hero";
import { HowItWorks } from "@/components/home/how-it-works";
import { Faq, Features, PricingPreview, TemplatesShowcase } from "@/components/home/sections";
import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";
import { FAQS, SITE_DESCRIPTION, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: "Scriber | Free AI Resume Builder with ATS-Ready Templates" },
  description: SITE_DESCRIPTION,
  alternates: { canonical: "/" },
};

const appSchema = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "Scriber AI Resume Builder",
  url: SITE_URL,
  applicationCategory: "BusinessApplication",
  operatingSystem: "Any (web browser)",
  description: SITE_DESCRIPTION,
  offers: [
    { "@type": "Offer", name: "Free", price: "0", priceCurrency: "USD" },
    { "@type": "Offer", name: "Pro", price: "12", priceCurrency: "USD" },
  ],
  publisher: { "@id": `${SITE_URL}/#org` },
};

const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQS.map((f) => ({
    "@type": "Question",
    name: f.q,
    acceptedAnswer: { "@type": "Answer", text: f.a },
  })),
};

export default function Home() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <SiteHeader />
      <main id="main" className="flex-grow">
        <Hero />
        <HowItWorks />
        <Features />
        <TemplatesShowcase />
        <PricingPreview />
        <Faq />
      </main>
      <SiteFooter />
    </>
  );
}
