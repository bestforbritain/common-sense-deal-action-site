import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

/**
 * The sharing image (WhatsApp, LinkedIn, X, Facebook…), drawn in the site's own style:
 * navy background, Barlow, the red ‘COMMON SENSE’ DEAL block. Added 11 December 2026.
 * Design approved by Joshua, 11 December 2026.
 */
export const alt = "Tell your MP what a ‘Common Sense’ Deal would mean for your business. A Best for Britain campaign.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const font = (weight: number) => readFile(join(process.cwd(), `lib/og/fonts/barlow-latin-${weight}-normal.woff`));
const [bold, extraBold] = await Promise.all([font(700), font(800)]);

const NAVY = "#1f1247";
const RED = "#e22426";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background: NAVY,
          color: "white",
          fontFamily: "Barlow",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", fontSize: 30, fontWeight: 800, letterSpacing: 1 }}>
          <span>A&nbsp;</span>
          <span style={{ background: RED, padding: "2px 12px" }}>‘COMMON SENSE’ DEAL</span>
          <span>&nbsp;WITH EUROPE</span>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", fontSize: 76, fontWeight: 800, lineHeight: 1.08, letterSpacing: -1 }}>
          <span style={{ marginRight: 18 }}>Tell your MP what a</span>
          <span style={{ background: RED, padding: "0 14px", margin: "6px 18px 6px 0" }}>‘COMMON SENSE’ DEAL</span>
          <span>would mean for your business.</span>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", fontSize: 28, fontWeight: 700 }}>
          <span>Write to your MP or the Minister for European Relations</span>
          <span style={{ opacity: 0.85 }}>A Best for Britain campaign</span>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Barlow", data: bold, weight: 700, style: "normal" },
        { name: "Barlow", data: extraBold, weight: 800, style: "normal" },
      ],
    },
  );
}
