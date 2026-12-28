import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Liquid Spark",
    short_name: "Liquid Spark",
    start_url: "/",
    display: "standalone",
    background_color: "#eceff4",
    theme_color: "#eceff4",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
