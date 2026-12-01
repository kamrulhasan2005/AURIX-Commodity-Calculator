import { fetchBajusPrices } from '../src/utils/bajus.mjs';

export default async function handler(req, res) {
  try {
    const force = req.query?.force === '1';
    const data = await fetchBajusPrices(force);
    res.setHeader(
      'Cache-Control',
      force ? 'no-store' : 's-maxage=120, stale-while-revalidate=300'
    );
    res.status(200).json(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to fetch BAJUS prices';
    res.status(502).json({ error: message });
  }
}
