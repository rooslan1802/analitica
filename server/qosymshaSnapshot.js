import { get } from '@vercel/blob';

const SNAPSHOT_PATH = 'qosymsha/latest.json';

export async function getQosymshaSnapshot() {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return {
      ok: false,
      source: 'qosymsha',
      cities: [],
      errors: ['Не подключено хранилище Qosymsha']
    };
  }

  const result = await get(SNAPSHOT_PATH, {
    access: 'private',
    useCache: false
  });
  if (!result) {
    return {
      ok: false,
      source: 'qosymsha',
      cities: [],
      errors: ['Данные Qosymsha еще не синхронизированы']
    };
  }

  const text = await new Response(result.stream).text();
  const snapshot = JSON.parse(text);
  return {
    ...snapshot,
    source: 'qosymsha',
    updatedAt: snapshot.updatedAt || snapshot.snapshotAt || ''
  };
}
