import { getArtsportSummary } from './artsportAnalytics.js';
import { getDamubalaSummary } from './damubalaAnalytics.js';
import { getQosymshaSnapshot } from './qosymshaSnapshot.js';

const SUMMARY_TTL_MS = 90_000;
const cache = new Map();

const providers = {
  damubala: getDamubalaSummary,
  artsport: getArtsportSummary,
  qosymsha: getQosymshaSnapshot
};

function nowLabel() {
  return new Date().toLocaleString('ru-RU', {
    timeZone: 'Asia/Almaty',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function emptyResult(source, message) {
  return { ok: false, source, cities: [], errors: [message || `Ошибка ${source}`] };
}

function normalizeSource(value) {
  const source = String(value || '').toLowerCase();
  return providers[source] ? source : '';
}

function combineSummaries(results) {
  return {
    ok: results.some((result) => result.ok),
    source: results.filter((result) => result.ok).map((result) => result.source).join('+'),
    updatedAt: nowLabel(),
    cities: results.flatMap((result) => result.cities || []),
    errors: results.flatMap((result) => result.errors || [])
  };
}

async function getOneSource(source, { refresh = false } = {}) {
  const cached = cache.get(source);
  if (!refresh && cached && Date.now() - cached.createdAt < SUMMARY_TTL_MS) {
    return { ...cached.value, cached: true };
  }

  try {
    const value = await providers[source]();
    cache.set(source, { createdAt: Date.now(), value });
    return value;
  } catch (error) {
    if (cached?.value) {
      return {
        ...cached.value,
        cached: true,
        stale: true,
        errors: [...(cached.value.errors || []), error?.message || `Ошибка ${source}`]
      };
    }
    return emptyResult(source, error?.message || `Ошибка ${source}`);
  }
}

export async function getSummary({ source = '', refresh = false } = {}) {
  const selected = normalizeSource(source);
  if (selected) {
    return combineSummaries([await getOneSource(selected, { refresh })]);
  }

  const settled = await Promise.allSettled(
    Object.keys(providers).map((provider) => getOneSource(provider, { refresh }))
  );
  const results = settled.map((result, index) => {
    const provider = Object.keys(providers)[index];
    return result.status === 'fulfilled'
      ? result.value
      : emptyResult(provider, result.reason?.message || `Ошибка ${provider}`);
  });

  return combineSummaries(results);
}
