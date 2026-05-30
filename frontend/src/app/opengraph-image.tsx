import { ImageResponse } from "next/og";

// Branded 1200×630 share card used as the default Open Graph / Twitter image for
// the whole site (homepage and any page without its own image). Rendered on the
// server so the preview looks premium wherever a SettleAU link is shared.
export const alt = "SettleAU — Jobs & Rooms for newcomers to Australia";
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
          alignItems: "center",
          justifyContent: "center",
          background:
            "linear-gradient(135deg, #4f46e5 0%, #6d28d9 55%, #0f172a 100%)",
          color: "white",
          fontFamily: "sans-serif",
          position: "relative",
        }}
      >
        {/* soft glow accent */}
        <div
          style={{
            position: "absolute",
            top: -160,
            right: -120,
            width: 520,
            height: 520,
            borderRadius: 9999,
            background: "rgba(16,185,129,0.25)",
            filter: "blur(40px)",
          }}
        />
        <div
          style={{
            display: "flex",
            alignItems: "center",
            fontSize: 110,
            fontWeight: 900,
            letterSpacing: -2,
          }}
        >
          <span>Settle</span>
          <span style={{ color: "#34d399" }}>AU</span>
          <span style={{ fontSize: 36, marginLeft: 8, opacity: 0.7 }}>™</span>
        </div>
        <div
          style={{
            fontSize: 40,
            fontWeight: 700,
            marginTop: 12,
            opacity: 0.95,
          }}
        >
          Jobs &amp; Rooms for newcomers to Australia
        </div>
        <div
          style={{
            display: "flex",
            gap: 16,
            marginTop: 48,
          }}
        >
          {["Jobs", "Rooms", "Marketplace", "Community"].map((label) => (
            <div
              key={label}
              style={{
                display: "flex",
                fontSize: 28,
                fontWeight: 700,
                padding: "12px 28px",
                borderRadius: 9999,
                background: "rgba(255,255,255,0.14)",
                border: "1px solid rgba(255,255,255,0.25)",
              }}
            >
              {label}
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size },
  );
}
