import { getSummary } from '../server/summaryAnalytics.js';

export default async function handler(req, res) {
  try {
    const payload = await getSummary({
      source: req.query?.source || '',
      refresh: req.query?.refresh === '1'
    });
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.status(200).json(payload);
  } catch (error) {
    res.status(500).json({ ok: false, message: error?.message || 'Ошибка аналитики' });
  }
}
