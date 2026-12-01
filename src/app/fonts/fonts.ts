import localFont from "next/font/local";

// Self-hosted fonts (SIL Open Font License 1.1, see the OFL files in this folder).
export const grotesk = localFont({
  src: "./SchibstedGrotesk-Variable.woff2",
  weight: "400 900",
  variable: "--font-grotesk",
  display: "swap",
});

export const mono = localFont({
  src: [
    { path: "./ibm-plex-mono-latin-400-normal.woff2", weight: "400" },
    { path: "./ibm-plex-mono-latin-500-normal.woff2", weight: "500" },
  ],
  variable: "--font-mono",
  display: "swap",
});
