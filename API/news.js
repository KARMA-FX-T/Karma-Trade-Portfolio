// /api/news.js
// Server-side news proxy. Prefer NewsAPI (if NEWS_API_KEY set), otherwise fall back
// to FinancialModelingPrep (FMP) if configured. This ensures no client-side API keys
// are exposed and requests go through a secure server-side env var.
import fetch from 'node-fetch';

export default async function handler(req, res) {
  const newsApiKey = process.env.NEWS_API_KEY;
  const fmpKey = process.env.FMP_API_KEY;
  const limit = req.query.limit || req.query.pageSize || 6;
  const query = req.query.query || 'forex trading markets cryptocurrency';

  try {
    if (newsApiKey) {
      // Use NewsAPI
      const url = `https://newsapi.org/v2/everything?q=${encodeURIComponent(query)}&sortBy=publishedAt&language=en&pageSize=${encodeURIComponent(limit)}`;
      const r = await fetch(url, { headers: { 'X-Api-Key': newsApiKey } });
      const j = await r.json();
      // Forward NewsAPI response shape
      return res.status(r.status).json(j || {});
    }

    // Fallback: FinancialModelingPrep articles
    if (fmpKey) {
      const url = `https://financialmodelingprep.com/api/v3/fmp/articles?page=0&size=${limit}&apikey=${fmpKey}`;
      const r = await fetch(url);
      const j = await r.json();
      return res.status(200).json(j || []);
    }

    // No provider configured
    return res.status(500).json({ error: 'No news provider configured on server (set NEWS_API_KEY or FMP_API_KEY)' });
  } catch (err) {
    console.error('[API /api/news] Error', err);
    return res.status(500).json({ error: 'Failed to fetch news' });
  }
}
