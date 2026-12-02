import { put } from '@vercel/blob';
import { getQosymshaSummary } from '../server/qosymshaAnalytics.js';

const SNAPSHOT_PATH = 'qosymsha/latest.json';

if (!process.env.BLOB_READ_WRITE_TOKEN) {
  throw new Error('Не задан BLOB_READ_WRITE_TOKEN. Выполните: vercel env pull .env.local --environment=production');
}

const summary = await getQosymshaSummary();
if (!summary.ok) {
  throw new Error(summary.errors?.join('; ') || 'Qosymsha не вернул данные');
}

const snapshot = {
  ...summary,
  snapshotAt: new Date().toLocaleString('ru-RU', {
    timeZone: 'Asia/Almaty',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
};

await put(SNAPSHOT_PATH, JSON.stringify(snapshot), {
  access: 'private',
  addRandomSuffix: false,
  allowOverwrite: true,
  contentType: 'application/json; charset=utf-8',
  cacheControlMaxAge: 0
});

const city = snapshot.cities?.find((item) => item.id === 'astana');
console.log(`Qosymsha обновлен: ${city?.signed || 0} подписано, ${city?.unsigned || 0} не подписано`);
