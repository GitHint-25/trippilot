/**
 * CSV lisible par Excel en français : séparateur ";" et marque UTF-8.
 * Une cellule de texte commençant par = + - @ est neutralisée par une
 * apostrophe, sinon Excel l'exécuterait comme une formule.
 */
export function toCsv(rows: (string | number)[][]) {
  const cell = (v: string | number) => {
    if (typeof v === "number") return String(v).replace(".", ",");
    const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
    return /[";\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  return "\uFEFF" + rows.map((r) => r.map(cell).join(";")).join("\r\n") + "\r\n";
}
