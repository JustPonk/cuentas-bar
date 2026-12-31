import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Cuentas del bar",
    short_name: "Cuentas",
    start_url: "/",
    display: "standalone",
    background_color: "#17111f",
    theme_color: "#17111f",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
