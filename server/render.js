import express from 'express';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { getSummary } from './summaryAnalytics.js';
import { submitFullDamubalaSheets } from './damubalaAnalytics.js';

const app = express();
const port = Number(process.env.PORT || 3000);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');

app.use(express.json({ limit: '100kb' }));

app.get('/api/summary', async (req, res) => {
  try {
    const payload = await getSummary({
      source: req.query.source || '',
      refresh: req.query.refresh === '1'
    });
    res
      .set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate')
      .set('Pragma', 'no-cache')
      .set('Expires', '0')
      .json(payload);
  } catch (error) {
    res.status(500).json({ ok: false, message: error?.message || 'Ошибка аналитики' });
  }
});

app.post('/api/damubala-submit-full', async (req, res) => {
  try {
    const result = await submitFullDamubalaSheets(req.body?.cityId);
    res
      .set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate')
      .status(result.ok ? 200 : 207)
      .json(result);
  } catch (error) {
    res.status(error?.statusCode || 500).json({
      ok: false,
      message: error?.message || 'Не удалось отправить табеля'
    });
  }
});

app.use(express.static(dist));
app.use((req, res) => res.sendFile(path.join(dist, 'index.html')));

app.listen(port, '0.0.0.0', () => {
  console.log(`Analytics server is listening on port ${port}`);
});
