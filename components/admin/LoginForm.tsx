"use client";

import { useActionState } from "react";
import { login } from "@/lib/admin/actions";
import { ui } from "./ui";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, null);
  return (
    <form action={action} className="grid gap-4">
      <label className="grid gap-1.5">
        <span className={ui.label}>Contraseña</span>
        <input type="password" name="password" required autoFocus autoComplete="current-password" className={ui.input} />
      </label>
      {state?.error && <p className="text-[13px] text-[#df1b41]">{state.error}</p>}
      <button type="submit" className={`${ui.btnPrimary} w-full py-2`} disabled={pending}>
        {pending ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
