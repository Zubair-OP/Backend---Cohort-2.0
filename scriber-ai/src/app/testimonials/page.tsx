import type { Metadata } from "next";

import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";

/*
  NOTE: these quotes and portraits are placeholders, not real customers. The page is kept out of
  search (noindex) and out of the navigation until real, consented reviews replace them.
*/
export const metadata: Metadata = {
  title: "Customer Stories",
  description: "What job seekers say about building their resume with Scriber.",
  robots: { index: false, follow: true },
};

interface TestimonialCard {
  quote: string;
  name: string;
  role: string;
  avatar: string;
  rating: number;
}

const TESTIMONIALS: TestimonialCard[] = [
  {
    quote: "I spent months applying with my old resume with no luck. After using Scriber Builder, I landed three interviews in the first week. The AI suggestions were a total game-changer.",
    name: "Sarah Jenkins",
    role: "Senior Product Designer at Apex",
    avatar: "https://randomuser.me/api/portraits/women/44.jpg",
    rating: 5
  },
  {
    quote: "The ATS formatting check gave me confidence that my resume was actually being seen by recruiters. Got an offer at a top tech company within a month!",
    name: "Michael Chen",
    role: "Full Stack Engineer at Volt",
    avatar: "https://randomuser.me/api/portraits/men/32.jpg",
    rating: 5
  },
  {
    quote: "The templates are clean, modern, and super easy to customize. It took me less than 20 minutes to craft a resume that looks like I hired a designer.",
    name: "Elena Rostova",
    role: "Marketing Strategist at Globe",
    avatar: "https://randomuser.me/api/portraits/women/68.jpg",
    rating: 5
  },
  {
    quote: "Scriber Builder helped me highlight my achievements with quantified bullet points. I went from zero responses to 5 callbacks in two weeks.",
    name: "David Kim",
    role: "Data Analyst at Zeno",
    avatar: "https://randomuser.me/api/portraits/men/75.jpg",
    rating: 5
  },
  {
    quote: "As a career switcher, I was struggling to package my experience. The AI bullet generator suggested perfect wording tailored to software development.",
    name: "Amanda Vance",
    role: "Frontend Developer at Nexus",
    avatar: "https://randomuser.me/api/portraits/women/22.jpg",
    rating: 5
  },
  {
    quote: "Simple, fast, and extremely effective. The live preview allowed me to tune spacing and typography down to the exact detail.",
    name: "James Wilson",
    role: "Operations Director",
    avatar: "https://randomuser.me/api/portraits/men/45.jpg",
    rating: 5
  }
];

export default function TestimonialsPage() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="flex-grow pt-[72px]">
        <section className="section">
          <div className="wrap">
            <p className="t-eyebrow enter">Customer stories</p>
            <h1 className="t-hero mt-4 max-w-3xl enter" style={{ ["--d" as string]: "80ms" }}>
              Resume stories from Scriber users
            </h1>
            <ul className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {TESTIMONIALS.map((item) => (
                <li key={item.name} className="card m-nolift flex flex-col justify-between p-8">
                  <blockquote className="text-lg leading-relaxed">“{item.quote}”</blockquote>
                  <div className="mt-8 flex items-center gap-4 border-t border-line pt-5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.avatar} alt="" width={48} height={48} loading="lazy" className="h-12 w-12 rounded-full object-cover" />
                    <div>
                      <p className="font-medium">{item.name}</p>
                      <p className="text-sm text-muted">{item.role}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
