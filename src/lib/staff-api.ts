import * as React from "react";
import { supabase } from "@/integrations/supabase/client";

/** Session employé (nom + PIN) : jeton opaque émis par la fonction staff_login. */
export function staffToken(): string | null {
  if (typeof window === "undefined") return null;
  return sessionStorage.getItem("staff_token");
}

export function staffRole(): string | null {
  if (typeof window === "undefined") return null;
  return sessionStorage.getItem("staff_role");
}

/** Vrai si la personne connectée est un employé (et non le propriétaire). */
export function isStaffSession(): boolean {
  return !!staffToken() && !!staffRole();
}

export function clearStaffSession() {
  if (typeof window === "undefined") return;
  ["staff_id", "staff_name", "staff_role", "staff_restaurant_id", "staff_token"].forEach((k) =>
    sessionStorage.removeItem(k),
  );
}

/** Appelle une fonction sécurisée en lui passant le jeton. Lève une erreur lisible. */
export async function staffRpc<T = unknown>(
  fn: string,
  args: Record<string, unknown> = {},
): Promise<T> {
  const { data, error } = await (supabase as any).rpc(fn, { p_token: staffToken(), ...args });
  if (error) {
    const m = error.message || "";
    if (m.includes("session_invalide")) {
      clearStaffSession();
      if (typeof window !== "undefined") window.location.href = "/auth/staff-login";
    }
    throw new Error(
      m.includes("action_interdite")
        ? "Action non autorisée pour votre rôle"
        : m.includes("session_invalide")
          ? "Session expirée, reconnectez-vous"
          : m,
    );
  }
  return data as T;
}

/** Les employés n'ont pas le temps réel de la base : on rafraîchit à intervalle régulier. */
export function useStaffPolling(load: () => void | Promise<void>, enabled: boolean, ms = 6000) {
  const ref = React.useRef(load);
  ref.current = load;
  React.useEffect(() => {
    if (!enabled) return;
    const tick = () => {
      if (typeof document === "undefined" || document.visibilityState === "visible") void ref.current();
    };
    const id = window.setInterval(tick, ms);
    return () => window.clearInterval(id);
  }, [enabled, ms]);
}
