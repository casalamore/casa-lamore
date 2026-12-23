import type { Metadata } from "next";
import { LoginForm } from "@/components/admin/LoginForm";
import { LogoMark } from "@/components/admin/LogoMark";
import { ui } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Entrar" };

/** Entrada al panel (contraseña: ADMIN_PASSWORD). */
export default function LoginPage() {
  return (
    <div className="grid min-h-svh place-items-center px-5">
      <div className="w-full max-w-[380px]">
        <LogoMark height={16} className="mx-auto mb-8" />
        <h1 className="sr-only">Entrar</h1>
        <div className={`${ui.card} p-8`}>
          <LoginForm />
        </div>
      </div>
    </div>
  );
}
