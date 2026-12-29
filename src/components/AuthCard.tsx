import type { ReactNode } from "react";

// Styles communs des formulaires de compte (connexion, mot de passe…).
export const inputClass =
  "mt-1 w-full rounded-xl border border-white/15 bg-abyss/60 px-4 py-3 text-foam placeholder:text-foam/40 focus:border-lagoon focus:outline-none";
export const buttonClass = "w-full rounded-full bg-sand py-3 font-bold text-deep transition hover:bg-white";

// Règle des nouveaux mots de passe, vérifiée dans le navigateur (le serveur et Supabase la revérifient).
export const strongPasswordProps = {
  minLength: 10,
  pattern: "(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9]).{10,}",
  autoComplete: "new-password",
  required: true,
} as const;

export function Notice({ tone, children }: { tone: "error" | "info"; children: ReactNode }) {
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={`mt-5 rounded-xl px-4 py-3 text-sm ${
        tone === "error" ? "bg-red-500/15 text-red-200" : "bg-lagoon/15 text-foam"
      }`}
    >
      {children}
    </p>
  );
}

// Carte centrée utilisée par les pages de compte.
export default function AuthCard({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <main className="flex flex-1 items-start justify-center px-5 pb-16 pt-6 sm:pt-12">
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-deep/70 p-7 shadow-2xl shadow-black/30 sm:p-9">
        <h1 className="text-3xl font-extrabold">{title}</h1>
        <p className="mt-2 text-foam/80">{subtitle}</p>
        {children}
      </div>
    </main>
  );
}
