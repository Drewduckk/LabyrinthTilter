/** Local copy of the Supabase data, so the app also works offline. */
export function readCache<T>(key: string): T[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(data) ? (data as T[]) : [];
  } catch {
    return [];
  }
}

export function writeCache(key: string, data: unknown[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // Storage not available: the app still works with the data in memory.
  }
}
