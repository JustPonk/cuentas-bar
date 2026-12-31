"use client";

import dynamic from "next/dynamic";

// Los datos viven en localStorage, así que la app solo se dibuja en el navegador.
const Bar = dynamic(() => import("./bar"), {
  ssr: false,
  loading: () => <p className="loading">Cargando cuentas…</p>,
});

export default function Page() {
  return <Bar />;
}
