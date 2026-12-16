import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Scriber AI Resume Builder",
    short_name: "Scriber",
    description: "Build an ATS-ready resume with AI and download it as a PDF.",
    start_url: "/",
    display: "standalone",
    background_color: "#0f1f10",
    theme_color: "#0f1f10",
    icons: [{ src: "/favicon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
