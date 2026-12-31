"use client";

import { createClient } from "@supabase/supabase-js";
import { useCallback, useEffect, useRef, useState } from "react";
import { initialState, load, newId, save, type State } from "./store";
import { applyRows, pendingCount, prepare, type Row } from "./sync";

// Clave pública: por sí sola no da acceso a nada; cada fila la protege el inicio de sesión.
const supabase = createClient("https://bxkbrpyfxsslvnqjqyth.supabase.co", "sb_publishable_2OXcarIR-sFe9ZunGZ6OfA_Iiw4mXqW");

export type Status = "local" | "ok" | "pending" | "login";
export type Cloud = ReturnType<typeof useCloud>;

export function useCloud() {
  const [state, render] = useState<State>(load);
  const [saved, setSaved] = useState(true);
  const [email, setEmail] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const latest = useRef(state);
  const running = useRef(false);

  // Se guarda en el celular en el mismo momento del toque, antes de cualquier envío.
  const setState = useCallback((update: React.SetStateAction<State>) => {
    latest.current = typeof update === "function" ? update(latest.current) : update;
    setSaved(save(latest.current));
    render(latest.current);
  }, []);

  const syncNow = useCallback(async () => {
    if (running.current) return;
    running.current = true;
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      const { user } = latest.current.sync;
      if (user !== session.user.id) {
        // Lo anotado sin sesión se sube; lo de otro usuario no se mezcla.
        setState((s) => {
          const mine = user ? initialState() : s;
          return { ...mine, sync: { ...mine.sync, user: session.user.id } };
        });
      }
      const { state: marked, changes } = prepare(latest.current, newId);
      if (changes.length) setState(marked);
      const { data, error } = await supabase
        .rpc("sincronizar", { desde: marked.sync.rev, cambios: changes })
        .abortSignal(AbortSignal.timeout(12000));
      if (error) throw error;
      if (latest.current.sync.user !== session.user.id) return;
      const { rev, filas } = data as { rev: number; filas: Row[] };
      if (filas.length || changes.length) setState((s) => applyRows(s, filas, rev));
      setFailed(false);
    } catch {
      setFailed(true);
    } finally {
      running.current = false;
    }
  }, [setState]);

  useEffect(() => {
    // La consulta va fuera del aviso de sesión: supabase-js se bloquea si se llama dentro.
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setEmail(session?.user.email ?? null);
      if (session) setTimeout(syncNow, 0);
    });
    const wake = () => { if (document.visibilityState === "visible") syncNow(); };
    const timer = setInterval(wake, 5000);
    window.addEventListener("online", wake);
    document.addEventListener("visibilitychange", wake);
    return () => {
      data.subscription.unsubscribe();
      clearInterval(timer);
      window.removeEventListener("online", wake);
      document.removeEventListener("visibilitychange", wake);
    };
  }, [syncNow]);

  const pending = state.sync.user ? pendingCount(state) : 0;
  useEffect(() => {
    if (!pending) return;
    const timer = setTimeout(syncNow, 600);
    return () => clearTimeout(timer);
  }, [state, pending, syncNow]);

  const status: Status = !state.sync.user ? "local"
    : pending || failed ? "pending"
    : email ? "ok" : navigator.onLine ? "login" : "pending";

  const signIn = async (mail: string, password: string): Promise<string | null> => {
    const { error } = await supabase.auth.signInWithPassword({ email: mail.trim(), password });
    if (!error) return null;
    if (error.code === "invalid_credentials") return "El correo o la contraseña no coinciden.";
    if (error.code === "email_not_confirmed") return "Falta confirmar este usuario en Supabase.";
    return navigator.onLine ? "No se pudo entrar. Prueba de nuevo en un momento." : "No hay internet. Conéctate y prueba de nuevo.";
  };

  const signOut = async () => {
    await supabase.auth.signOut({ scope: "local" });
    setState(initialState());
    setFailed(false);
  };

  return { state, setState, saved, status, email, pending, signIn, signOut };
}
