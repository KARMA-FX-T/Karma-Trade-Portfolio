// /api/quote.js
import fetch from 'node-fetch';

export default async function handler(req, res) {
  const { symbols } = req.query;
  const list = symbols?.split(',') || ['EURUSD','GBPUSD'];
  const key = process.env.FMP_API_KEY;

  try {
    const url = `https://financialmodelingprep.com/api/v3/quote/${list.join(',')}?apikey=${key}`;
    const r = await fetch(url);
    const data = await r.json();
    return res.status(200).json(data);
  } catch (err) {
    console.error('Quote fetch failed', err);
    // fallback simulated
    const now = Date.now();
    const out = list.map(sym => ({
      symbol: sym,
      bid: (1 + Math.random()).toFixed(4),
      ask: (1 + Math.random()).toFixed(4),
      change: (Math.random() - 0.5).toFixed(2),
      timestamp: now
    }));
    res.status(200).json(out);
  }
}
