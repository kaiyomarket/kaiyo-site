// Vérifie un numéro SIRET français : 14 chiffres et clé de Luhn (détecte les fautes de frappe).
// Exception connue : La Poste (SIREN 356000000), dont les établissements suivent une autre règle.
export function isValidSiret(value: string): boolean {
  const siret = value.replace(/\s/g, "");
  if (!/^[0-9]{14}$/.test(siret)) return false;

  if (siret.startsWith("356000000")) {
    const sum = siret.split("").reduce((acc, d) => acc + Number(d), 0);
    return sum % 5 === 0;
  }

  let sum = 0;
  for (let i = 0; i < 14; i++) {
    let digit = Number(siret[13 - i]);
    if (i % 2 === 1) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  }
  return sum % 10 === 0;
}

export const normalizeSiret = (value: string) => value.replace(/\s/g, "");
