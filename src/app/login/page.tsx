import { redirect } from "next/navigation";
import { Suspense } from "react";
import { loginWithPassword } from "@/app/actions";
import { getSession } from "@/lib/session";

const ERRORS: Record<string, string> = {
  google: "No se pudo completar el acceso con Google.",
  config: "Google todavía no está conectado.",
  estado: "La verificación de Google expiró. Intenta otra vez.",
  clave: "Usuario o contraseña incorrectos.",
  pam: "Python no pudo cargar pam. Revisa que exista scripts/check-login.py y el paquete python3-pam.",
  sudo: "Falta permiso para comprobar cuentas. Hay que permitir ese script en sudoers.",
};

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export const metadata = { title: "Entrar" };

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<p className="px-6 py-16 text-center text-ink-soft">Cargando…</p>}>
      <LoginSearch searchParams={searchParams} />
    </Suspense>
  );
}

async function LoginSearch({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[] }>;
}) {
  const error = first((await searchParams).error);
  return <LoginBody error={error} />;
}

async function LoginBody({ error }: { error?: string }) {
  const session = await getSession();
  if (session.userId && session.email) redirect("/dashboard");

  const message = error ? ERRORS[error] || "No se pudo entrar." : null;

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-5 py-12 text-center">
      <h1 className="text-2xl font-semibold">Entrar</h1>

      {message ? (
        <p className="banner mt-6" role="alert">
          {message}
        </p>
      ) : null}

      <form action={loginWithPassword} className="mt-6 flex w-full flex-col gap-4 text-left">
        <label className="field">
          <span>Usuario</span>
          <input name="username" autoComplete="username" required />
        </label>
        <label className="field">
          <span>Contraseña</span>
          <input name="password" type="password" autoComplete="current-password" required />
        </label>
        <button type="submit" className="btn btn-primary">
          Entrar
        </button>
      </form>

      <div className="mt-4">
        <a href="/api/auth/google" className="btn">
          Continuar con Google
        </a>
      </div>
    </main>
  );
}
