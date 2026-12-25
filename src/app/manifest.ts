import type { MetadataRoute } from "next";

import { brandColors } from "@/lib/brand-colors";

/** The web app manifest: what makes Rice Reads installable on a phone's home screen. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Rice Reads",
    short_name: "Rice Reads",
    description: "Tu biblioteca personal: cataloga tus libros, sigue tus lecturas y descubre qué leer después.",
    lang: "es",
    start_url: "/library",
    scope: "/",
    display: "standalone",
    // Papel and Cianotipo: --background and --primary of the light theme.
    background_color: brandColors.paper,
    theme_color: brandColors.cyanotype,
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
