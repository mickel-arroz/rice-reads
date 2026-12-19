import type { MetadataRoute } from "next";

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
    orientation: "portrait",
    // --background and --primary of globals.css (light theme), as hex.
    background_color: "#f8fdfd",
    theme_color: "#007890",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
