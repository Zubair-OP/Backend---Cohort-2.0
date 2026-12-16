export const SITE_NAME = "Scriber";

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  process.env.NEXT_PUBLIC_APP_URL ||
  "https://scriber.ai"
).replace(/\/$/, "");

export const SITE_DESCRIPTION =
  "Free AI resume builder. Fill in six short steps, let Gemini rewrite your bullet points for ATS scanners, and download a PDF in one of five templates.";

export type TemplateInfo = {
  id: string;
  name: string;
  category: "Professional" | "Creative" | "Modern" | "Minimalist";
  image: string;
  blurb: string;
};

export const TEMPLATES: TemplateInfo[] = [
  {
    id: "formal",
    name: "Formal",
    category: "Professional",
    image: "/template-formal.3d5b8a13.avif",
    blurb: "Times Roman, one column and teal headings for law, finance and public sector roles.",
  },
  {
    id: "creative",
    name: "Creative",
    category: "Creative",
    image: "/template-creative.e656d51a.avif",
    blurb: "Helvetica with cyan accents for design, marketing and media roles.",
  },
  {
    id: "precision",
    name: "Precision",
    category: "Modern",
    image: "/template-precision.d846963e.avif",
    blurb: "Serif type and tight spacing that fit a long work history on one page.",
  },
  {
    id: "capability",
    name: "Capability",
    category: "Modern",
    image: "/template-capability.11d18190.avif",
    blurb: "Two columns with skills beside experience, for career changers and graduates.",
  },
  {
    id: "purity",
    name: "Purity",
    category: "Minimalist",
    image: "/template-purity.25c7c873.avif",
    blurb: "Plain serif type and wide margins that every ATS parser reads cleanly.",
  },
];

export const FAQS = [
  {
    q: "How long does it take to build a resume?",
    a: "Most people finish the six steps in about 15 minutes. The AI writes the bullet points, so you only describe what you did in plain words.",
  },
  {
    q: "Will my resume pass ATS screening software?",
    a: "Every template uses real text, standard section names and a single reading order, which is what applicant tracking systems need to parse a resume.",
  },
  {
    q: "Which AI writes the content?",
    a: "Google Gemini rewrites your summary, experience and project descriptions. It keeps your names, dates and links exactly as you typed them.",
  },
  {
    q: "Can I download my resume as a PDF?",
    a: "Yes. The last step builds a print-ready PDF in your chosen template and downloads it straight to your device.",
  },
  {
    q: "Do I need an account to try it?",
    a: "No. You can open the builder, fill in your details and download a PDF without signing up. The AI rewrite and the ATS score need a free account, which includes 5 AI requests a month.",
  },
];
