import type { DsaDataset } from '../types/dashboard';

export interface LoadResult {
  dataset: DsaDataset;
  fetchedAt: string;
}

const CACHE_KEY = 'dsa_dashboard_dataset_v1';

export function getCachedDataset(): LoadResult | null {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LoadResult;
    if (parsed?.dataset?.metadata && Array.isArray(parsed?.dataset?.problems)) {
      return parsed;
    }
  } catch {
    return null;
  }
  return null;
}

export async function fetchDsaDataset(forceRefresh = false): Promise<LoadResult> {
  if (!forceRefresh) {
    const cached = getCachedDataset();
    if (cached) {
      return cached;
    }
  }

  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  const url = forceRefresh
    ? `${normalizedBase}data/dsa-data.json?t=${Date.now()}`
    : `${normalizedBase}data/dsa-data.json`;

  const response = await fetch(url, {
    cache: forceRefresh ? 'no-store' : 'default',
    headers: {
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to load dataset (HTTP ${response.status})`);
  }

  const dataset = (await response.json()) as DsaDataset;
  if (!dataset || !Array.isArray(dataset.problems) || !dataset.summary) {
    throw new Error('Malformed DSA dataset payload');
  }

  const result: LoadResult = {
    dataset,
    fetchedAt: new Date().toISOString(),
  };

  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify(result));
  } catch {
    // Ignore storage quota errors
  }

  return result;
}
