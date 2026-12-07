import { ImageResponse } from "next/og";

// The simple app icon (brand colour with a "T"), used for the home-screen icon and the Apple touch icon.
// Same colours as --brand and --brand-alt in globals.css.
export function brandIcon(size) {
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
          background: "#07335a",
          color: "#ffffff",
        }}
      >
        <div style={{ display: "flex", fontSize: Math.round(size * 0.58), fontWeight: 700, lineHeight: 1 }}>T</div>
        <div
          style={{
            display: "flex",
            width: Math.round(size * 0.34),
            height: Math.round(size * 0.05),
            marginTop: Math.round(size * 0.04),
            borderRadius: size,
            background: "#018f95",
          }}
        />
      </div>
    ),
    { width: size, height: size }
  );
}
