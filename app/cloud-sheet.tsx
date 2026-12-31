"use client";

import { useEffect, useRef, useState } from "react";
import type { Cloud, Status } from "./cloud";
import { Icon } from "./icons";

const LABEL: Record<Status, string> = {
  local: "Guardado solo en este dispositivo",
  ok: "Todo guardado en la nube",
  pending: "Cambios por subir a la nube",
  login: "Vuelve a entrar para sincronizar",
};

export function CloudButton({ status, onClick }: { status: Status; onClick: () => void }) {
  return (
    <button className={`cloud ${status}`} onClick={onClick} aria-label={LABEL[status]}><Icon name="cloud" /></button>
  );
}

export function CloudSheet({ cloud, onClose }: { cloud: Cloud; onClose: () => void }) {
  const { status, email, pending } = cloud;
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { dialog.current?.showModal(); }, []);

  return (
    <dialog ref={dialog} className="sheet" onClose={onClose} aria-labelledby="cloud-title"
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}>
      <div className="sheet-body">
        <div className="sheet-head">
          <h1 id="cloud-title">{LABEL[status]}</h1>
          <button className="round" aria-label="Cerrar" onClick={() => dialog.current?.close()}><Icon name="close" /></button>
        </div>
        {email ? (
          <>
            <p>
              {status === "pending"
                ? "Sigue anotando con normalidad. Se subirán cuando haya señal."
                : "Entra con este mismo usuario en otro dispositivo y verás las mismas cuentas."}
            </p>
            <p className="mail">{email}</p>
            <button className="text-button" onClick={async () => {
              const warning = pending
                ? `Hay ${pending} cambios sin subir que se perderán. ¿Cerrar sesión igual?`
                : "¿Cerrar sesión? Las cuentas se quitan de este dispositivo y siguen en la nube.";
              if (confirm(warning)) { await cloud.signOut(); dialog.current?.close(); }
            }}>Cerrar sesión</button>
          </>
        ) : (
          <form onSubmit={async (e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            setBusy(true);
            setError(null);
            const problem = await cloud.signIn(String(data.get("email")), String(data.get("password")));
            setBusy(false);
            setError(problem);
          }}>
            <p>Entra para ver tus cuentas en cualquier dispositivo. Lo que ya anotaste aquí se sube también.</p>
            <label>Correo<input name="email" type="email" autoComplete="username" required /></label>
            <label>Contraseña<input name="password" type="password" autoComplete="current-password" required /></label>
            {error && <p className="error" role="alert">{error}</p>}
            <button className="primary" disabled={busy}>{busy ? "Entrando…" : "Entrar"}</button>
          </form>
        )}
      </div>
    </dialog>
  );
}
