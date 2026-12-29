/** "Japon en hiver" → "japon-en-hiver" : nom de fichier sûr sur tous les systèmes. */
export const slug = (text: string) =>
  text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "voyage";
