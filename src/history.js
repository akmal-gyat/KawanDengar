const key = 'kawandengar_history_v1';

export function readHistory() {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? '[]');
    if (!Array.isArray(data)) return { records: [], failed: true };
    const seen = new Set();
    const records = data.filter((value) => {
      if (
        !value ||
        typeof value.id !== 'string' ||
        !value.id ||
        seen.has(value.id) ||
        typeof value.text !== 'string' ||
        !value.text.trim() ||
        typeof value.createdAt !== 'string' ||
        !Number.isFinite(Date.parse(value.createdAt))
      ) {
        return false;
      }
      seen.add(value.id);
      return true;
    });
    return {
      records: records.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)),
      failed: false,
    };
  } catch {
    return { records: [], failed: true };
  }
}

export function writeHistory(records) {
  try {
    if (records.length) localStorage.setItem(key, JSON.stringify(records));
    else localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}