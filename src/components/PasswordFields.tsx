"use client";

import { useState, type InputHTMLAttributes } from "react";

export type PasswordUiLabels = {
  show: string;
  hide: string;
  rules: { length: string; upper: string; lower: string; digit: string; match: string };
};

const inputClass =
  "mt-1 w-full rounded-xl border border-white/15 bg-abyss/60 py-3 pl-4 pr-12 text-foam placeholder:text-foam/40 focus:border-lagoon focus:outline-none";

type PasswordInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "className"> & {
  ui: Pick<PasswordUiLabels, "show" | "hide">;
};

// Champ mot de passe avec un bouton 👁️ pour afficher ou masquer ce qu'on a tapé.
export function PasswordInput({ ui, ...props }: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  return (
    <span className="relative block">
      <input {...props} type={visible ? "text" : "password"} className={inputClass} />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? ui.hide : ui.show}
        title={visible ? ui.hide : ui.show}
        aria-pressed={visible}
        className="absolute right-2 top-1/2 mt-0.5 -translate-y-1/2 rounded-lg px-2 py-1 text-lg text-foam/70 hover:bg-white/10 hover:text-foam"
      >
        {visible ? "🙈" : "👁️"}
      </button>
    </span>
  );
}

const PATTERN = "(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9]).{10,}";

type NewPasswordProps = {
  ui: PasswordUiLabels;
  newLabel: string;
  confirmLabel?: string; // absent = pas de champ de confirmation (inscription)
  hint: string;
};

// Nouveau mot de passe (+ confirmation) avec une liste de règles qui se cochent en direct.
export function NewPasswordFields({ ui, newLabel, confirmLabel, hint }: NewPasswordProps) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");

  const rules = [
    { ok: password.length >= 10, label: ui.rules.length },
    { ok: /[A-Z]/.test(password), label: ui.rules.upper },
    { ok: /[a-z]/.test(password), label: ui.rules.lower },
    { ok: /[0-9]/.test(password), label: ui.rules.digit },
  ];
  if (confirmLabel) rules.push({ ok: confirm.length > 0 && confirm === password, label: ui.rules.match });

  return (
    <>
      <label className="block text-sm font-semibold">
        {newLabel}
        <PasswordInput
          ui={ui}
          name="password"
          required
          minLength={10}
          pattern={PATTERN}
          title={hint}
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </label>

      {confirmLabel && (
        <label className="block text-sm font-semibold">
          {confirmLabel}
          <PasswordInput
            ui={ui}
            name="confirm"
            required
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
        </label>
      )}

      <ul className="space-y-1 text-sm" aria-live="polite">
        {rules.map((rule) => (
          <li key={rule.label} className={rule.ok ? "text-emerald-300" : "text-foam/55"}>
            <span aria-hidden className="inline-block w-5">{rule.ok ? "✓" : "○"}</span>
            {rule.label}
          </li>
        ))}
      </ul>
    </>
  );
}
