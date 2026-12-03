import localFont from "next/font/local";

// Self-hosted fonts (files live in src/fonts). Roles: Baloo 2 = headings and navigation,
// Inter = Latin text, Hind Siliguri = Bengali text (Inter has no Bengali, so the browser falls through to it).
// One place for the whole app: [lang]/layout.js, global-not-found.js and global-error.js all use it.
const baloo = localFont({
  src: "../fonts/Baloo2-Variable.woff2",
  weight: "400 800",
  variable: "--font-baloo",
  display: "swap",
});

const inter = localFont({
  src: "../fonts/Inter-Variable.woff2",
  weight: "100 900",
  variable: "--font-inter",
  display: "swap",
});

const hind = localFont({
  src: [
    { path: "../fonts/HindSiliguri-Regular.woff2", weight: "400", style: "normal" },
    { path: "../fonts/HindSiliguri-Medium.woff2", weight: "500", style: "normal" },
    { path: "../fonts/HindSiliguri-SemiBold.woff2", weight: "600", style: "normal" },
    { path: "../fonts/HindSiliguri-Bold.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-hind",
  display: "swap",
});

export const fontVariables = `${baloo.variable} ${inter.variable} ${hind.variable}`;
