/** Paysage dessiné, teinté selon le voyage : sert d'en-tête quand aucune image n'est choisie. */
export function CoverArt({ seed, className }: { seed: string; className?: string }) {
  const hash = [...seed].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  const palettes = [
    { sky: "#cfe3e8", sun: "#f3b48a", far: "#9dbfc7", mid: "#5f929d", near: "#24535e" },
    { sky: "#f3ddcf", sun: "#e0714b", far: "#d3a998", mid: "#8d6f7c", near: "#3f3f5b" },
    { sky: "#dde6d3", sun: "#efc05f", far: "#a9c0a0", mid: "#678b6f", near: "#2a4f45" },
    { sky: "#d9ddf0", sun: "#f0a5a0", far: "#a8b0d4", mid: "#6a76a8", near: "#2f3a66" },
  ];
  const p = palettes[hash % palettes.length];
  return (
    <svg viewBox="0 0 1200 360" preserveAspectRatio="xMidYMax slice" className={className} aria-hidden>
      <rect width="1200" height="360" fill={p.sky} />
      <circle cx={760 + (hash % 220)} cy="128" r="54" fill={p.sun} />
      <path d="M0 236 170 150l110 62 190-122 170 118 130-58 210 96 220-92v206H0Z" fill={p.far} />
      <path d="M0 286c150-70 260-62 400-20s250 18 380-26 270-44 420 12v108H0Z" fill={p.mid} />
      <path d="M0 330c190-46 340-34 520-10s420 14 680-32v72H0Z" fill={p.near} />
      <path d="M120 176C280 84 460 84 610 138" fill="none" stroke="#fff" strokeWidth="3" strokeDasharray="2 12" strokeLinecap="round" />
      <path d="m614 140-27-19 9 19-15 9Z" fill="#fff" />
    </svg>
  );
}

export function Cover({ trip, className }: { trip: { id: string; coverUrl: string | null }; className: string }) {
  if (!trip.coverUrl) return <CoverArt seed={trip.id} className={className} />;
  // Image distante au choix de l'utilisateur : next/image exigerait de déclarer chaque site à l'avance.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={trip.coverUrl} alt="" referrerPolicy="no-referrer" className={`${className} object-cover`} />;
}
