type Timed = { id: string; startTime: string | null };

/** Vrai si les activités horodatées se suivent dans l'ordre chronologique. */
export function isChronological(items: Timed[]) {
  const times = items.flatMap((i) => (i.startTime ? [i.startTime] : []));
  return times.every((time, i) => i === 0 || times[i - 1] <= time);
}

/** Trie par heure ; chaque activité sans heure reste juste après celle qui la précédait. */
export function sortByTime<T extends Timed>(items: T[]): T[] {
  let last = "";
  return items
    .map((item, index) => ({ item, index, key: (last = item.startTime ?? last) }))
    .sort((a, b) => a.key.localeCompare(b.key) || a.index - b.index)
    .map((x) => x.item);
}

/** Position où insérer une activité pour respecter les horaires. */
export function insertIndex(items: Timed[], startTime: string | null) {
  if (!startTime) return items.length;
  const i = items.findIndex((x) => x.startTime !== null && x.startTime > startTime);
  return i === -1 ? items.length : i;
}
