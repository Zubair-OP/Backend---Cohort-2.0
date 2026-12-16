import { ImageResponse } from "next/og";

export const alt = "Scriber, the free AI resume builder with ATS-ready templates";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px",
          background: "#0f1f10",
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 36 }}>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 999,
              border: "8px solid #c6f19d",
            }}
          />
          Scriber
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ fontSize: 84, lineHeight: 1.04, letterSpacing: -3, maxWidth: 900 }}>
            AI resume builder for job seekers
          </div>
          <div style={{ fontSize: 32, color: "#9aa39a" }}>
            Five ATS-ready templates. PDF download in one click. Free to start.
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 28, color: "#c6f19d" }}>
          scriber.ai
        </div>
      </div>
    ),
    size
  );
}
