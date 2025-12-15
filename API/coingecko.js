// /api/coingecko.js
import fetch from 'node-fetch';

export default async function handler(req, res) {
  const ids = req.query.ids || 'bitcoin,ethereum';
  try {
    const r = await fetch(`https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_change=true`);
    const j = await r.json();
    res.status(200).json(j);
  } catch (err) {
    console.error('Coingecko error', err);
    res.status(200).json({});
  }
}
