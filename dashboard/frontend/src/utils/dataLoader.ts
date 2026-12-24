import type { DsaDataset, SyncMetaPayload } from '../types/dashboard';

export interface LoadResult {
  dataset: DsaDataset;
  syncMeta: SyncMetaPayload | null;
  fetchedAt: string;
}

const CACHE_KEY = 'dsa_dashboard_dataset_v2';
const META_ETAG_KEY = 'dsa_sync_meta_etag_v1';
const META_LAST_MOD_KEY = 'dsa_sync_meta_lastmod_v1';

function getBasePath(): string {
  const base = import.meta.env.BASE_URL || '/';
  return base.endsWith('/') ? base : `${base}/`;
}

export function getCachedDataset(): LoadResult | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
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

function saveCachedDataset(result: LoadResult): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(result));
  } catch {
    // Ignore storage quota errors
  }
}

export async function fetchSyncMeta(): Promise<{
  changed: boolean;
  meta: SyncMetaPayload | null;
}> {
  const base = getBasePath();
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };

  const prevEtag = sessionStorage.getItem(META_ETAG_KEY);
  const prevLastMod = sessionStorage.getItem(META_LAST_MOD_KEY);
  if (prevEtag) headers['If-None-Match'] = prevEtag;
  if (prevLastMod) headers['If-Modified-Since'] = prevLastMod;

  const response = await fetch(`${base}data/sync-meta.json`, {
    cache: 'no-cache',
    headers,
  });

  if (response.status === 304) {
    return { changed: false, meta: null };
  }

  if (!response.ok) {
    throw new Error(`Sync check failed (HTTP ${response.status})`);
  }

  const etag = response.headers.get('ETag');
  const lastMod = response.headers.get('Last-Modified');
  if (etag) sessionStorage.setItem(META_ETAG_KEY, etag);
  if (lastMod) sessionStorage.setItem(META_LAST_MOD_KEY, lastMod);

  const meta = (await response.json()) as SyncMetaPayload;
  return { changed: true, meta };
}

export async function fetchDsaDataset(bustCache = false): Promise<LoadResult> {
  const base = getBasePath();
  const url = bustCache
    ? `${base}data/dsa-data.json?t=${Date.now()}`
    : `${base}data/dsa-data.json`;

  const response = await fetch(url, {
    cache: bustCache ? 'no-store' : 'no-cache',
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

  let syncMeta: SyncMetaPayload | null = null;
  try {
    const metaCheck = await fetchSyncMeta();
    syncMeta = metaCheck.meta;
  } catch {
    // Non-fatal if sync-meta.json wasn't fetched separately
  }

  const result: LoadResult = {
    dataset,
    syncMeta,
    fetchedAt: new Date().toISOString(),
  };

  saveCachedDataset(result);
  return result;
}
