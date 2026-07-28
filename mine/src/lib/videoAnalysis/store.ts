// No backend for this feature — persists to localStorage (client-only) and
// supports explicit JSON export/download + import for portability. Video
// files themselves are never persisted (too large, and only needed
// transiently for scrubbing/reference during digitization); only the
// digitized snapshot sequences + metadata are saved.
import { emptyStore, type MatchAnalysis, type OppositionStore } from './types';

const STORAGE_KEY = 'soccer-os:oppo-analysis';

export function loadStore(): OppositionStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyStore();
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.analyses)) return emptyStore();
    return parsed as OppositionStore;
  } catch {
    return emptyStore();
  }
}

export function saveStore(store: OppositionStore): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch (err) {
    console.error('Failed to persist opposition analysis store', err);
  }
}

export function exportStoreAsJSON(store: OppositionStore): void {
  const blob = new Blob([JSON.stringify(store, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `opposition-analysis-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function importStoreFromJSON(file: File): Promise<MatchAnalysis[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const analyses: MatchAnalysis[] = Array.isArray(parsed?.analyses) ? parsed.analyses : (Array.isArray(parsed) ? parsed : []);
        resolve(analyses);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsText(file);
  });
}
