import { fetchMarketChart } from '../src/utils/bajus.mjs';

export default async function handler(req, res) {
  try {
    const rawMetal = req.query?.metal;
    const metal = rawMetal === 'silver' ? 'silver' : rawMetal === 'oil' ? 'oil' : 'gold';
    const range = typeof req.query?.range === 'string' ? req.query.range : '1d';
    const data = await fetchMarketChart(metal, range);
    res.setHeader('Cache-Control', 's-maxage=120, stale-while-revalidate=300');
    res.status(200).json(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to fetch market chart';
    res.status(502).json({ error: message });
  }
}
