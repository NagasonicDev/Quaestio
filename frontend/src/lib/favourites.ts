export const FAVOURITES_KEY = "qb-favourite-questions";

/** Pure toggle so the add/remove rule is testable without storage. */
export function toggleInList(list: string[], id: string): string[] {
  return list.includes(id) ? list.filter((entry) => entry !== id) : [...list, id];
}

export function readFavourites(): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(FAVOURITES_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

/** Flips the favourite flag for a question and returns the new state. */
export function toggleFavourite(id: string): boolean {
  const next = toggleInList(readFavourites(), id);
  try {
    localStorage.setItem(FAVOURITES_KEY, JSON.stringify(next));
  } catch {
    // Storage may be unavailable (private mode or quota); the toggle still reports its state.
  }
  return next.includes(id);
}
