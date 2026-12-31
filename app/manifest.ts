import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Cuentas del bar",
    short_name: "Cuentas",
    start_url: "/",
    display: "standalone",
    background_color: "#10231d",
    theme_color: "#10231d",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
