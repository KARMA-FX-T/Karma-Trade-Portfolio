require('dotenv').config();
const express = require('express');
const cors = require('cors');
const axios = require('axios');
const path = require('path');
const multer = require('multer');
const fs = require('fs');
const authRouter = require('./auth');
const app = express();
const PORT = process.env.PORT || 3000;

// Enable CORS for your frontend domain (allow local dev)
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files statically
const uploadsDir = path.join(__dirname, '..', 'public', 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
app.use('/uploads', express.static(uploadsDir));

// Multer setup for handling community uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) { cb(null, uploadsDir); },
  filename: function (req, file, cb) {
    const safe = Date.now() + '-' + file.originalname.replace(/[^a-z0-9.\-_]/gi, '_');
    cb(null, safe);
  }
});
const upload = multer({ storage, limits: { fileSize: 1024 * 1024 * 200 } }); // 200MB limit

// Mount authentication routes
app.use('/api/auth', authRouter);

// Read API keys from environment variables (do NOT commit real keys to repo)
const API_KEYS = {
  FOREX: process.env.FOREX_API_KEY || '',
  NEWS: process.env.NEWS_API_KEY || '',
  CRYPTO: process.env.CRYPTO_API_KEY || ''
};

// Helper: Mock data fallback when APIs fail
function getMockForexData() {
  const pairs = [
    { symbol: 'EUR/USD', bid: 1.0852, ask: 1.0858 },
    { symbol: 'GBP/USD', bid: 1.2725, ask: 1.2735 },
    { symbol: 'USD/JPY', bid: 148.35, ask: 148.45 },
    { symbol: 'AUD/USD', bid: 0.6545, ask: 0.6555 },
    { symbol: 'USD/CAD', bid: 1.3525, ask: 1.3535 },
    { symbol: 'USD/CHF', bid: 0.8825, ask: 0.8835 },
    { symbol: 'NZD/USD', bid: 0.6125, ask: 0.6135 }
  ];
  return pairs.map(p => ({
    ...p,
    change: (Math.random() - 0.5) * 0.3,
    time: new Date().toLocaleTimeString()
  }));
}

function getMockCryptoData() {
  return [
    { symbol: 'BTC', price: 42500 + Math.random() * 1000, change: (Math.random() - 0.5) * 5 },
    { symbol: 'ETH', price: 2250 + Math.random() * 500, change: (Math.random() - 0.5) * 5 },
    { symbol: 'SOL', price: 95 + Math.random() * 20, change: (Math.random() - 0.5) * 5 },
    { symbol: 'XRP', price: 2.15 + Math.random() * 0.5, change: (Math.random() - 0.5) * 5 },
    { symbol: 'ADA', price: 0.95 + Math.random() * 0.2, change: (Math.random() - 0.5) * 5 }
  ];
}

function getMockNewsData() {
  const titles = [
    'Fed signals potential rate hold amid inflation concerns',
    'Gold prices surge on geopolitical tensions',
    'Bitcoin rebounds as institutional buyers return',
    'Euro strengthens against dollar on ECB optimism',
    'Oil markets stabilize on OPEC production reports',
    'Crypto market cap reaches new milestone',
    'Trading volume hits record highs across markets',
    'Market analysts forecast bullish Q1 outlook'
  ];
  return titles.map(title => ({
    title,
    url: 'https://example.com/news',
    time: new Date(Date.now() - Math.random() * 3600000).toLocaleTimeString()
  }));
}

// Endpoint: Fetch Forex Data
app.get('/api/forex', async (req, res) => {
  try {
    // Try real API first
    const response = await axios.get('https://api.exchangerate.host/latest?base=USD', {
      timeout: 5000
    });
    
    if (response.data && response.data.rates) {
      const rates = response.data.rates;
      const pairs = [
        { symbol: 'EUR/USD', base: 'EUR', quote: 'USD' },
        { symbol: 'GBP/USD', base: 'GBP', quote: 'USD' },
        { symbol: 'USD/JPY', base: 'USD', quote: 'JPY' },
        { symbol: 'AUD/USD', base: 'AUD', quote: 'USD' },
        { symbol: 'USD/CAD', base: 'USD', quote: 'CAD' },
        { symbol: 'USD/CHF', base: 'USD', quote: 'CHF' },
        { symbol: 'NZD/USD', base: 'NZD', quote: 'USD' }
      ];
      
      const result = pairs.map(pair => {
        let price = 1;
        if (pair.quote === 'USD') price = rates[pair.base] ? (1 / rates[pair.base]) : 1;
        else {
          const baseRate = rates[pair.base];
          const quoteRate = rates[pair.quote];
          if (baseRate && quoteRate) price = quoteRate / baseRate;
        }
        const bid = price;
        const ask = price * (1 + Math.random() * 0.0005);
        const change = (Math.random() - 0.5) * 0.15;
        return { symbol: pair.symbol, bid, ask, change, time: new Date().toLocaleTimeString() };
      });
      return res.json(result);
    }
  } catch (error) {
    console.warn('Forex API error, using mock data:', error.message);
  }
  
  // Fallback to mock data
  res.json(getMockForexData());
});

// Endpoint: Fetch News
app.get('/api/news', async (req, res) => {
  try {
    if (API_KEYS.NEWS) {
      const response = await axios.get('https://newsapi.org/v2/everything?q=forex+OR+trading+OR+crypto+OR+gold+OR+markets&language=en&sortBy=publishedAt&pageSize=8', {
        headers: { 'X-Api-Key': API_KEYS.NEWS },
        timeout: 5000
      });
      
      if (response.data && response.data.articles) {
        const articles = response.data.articles.slice(0, 8).map(article => ({
          title: article.title,
          url: article.url,
          time: new Date(article.publishedAt).toLocaleTimeString()
        }));
        return res.json(articles);
      }
    }
  } catch (error) {
    console.warn('News API error, using mock data:', error.message);
  }
  
  // Fallback to mock data
  res.json(getMockNewsData());
});

// Endpoint: Community upload (images/videos/docs)
app.post('/api/upload', upload.single('file'), (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    const fileUrl = `/uploads/${req.file.filename}`;
    // Minimal metadata storage: return URL to client. For long-term durability use S3 or similar.
    return res.json({ url: fileUrl, name: req.file.originalname, size: req.file.size });
  } catch (err) {
    console.error('Upload error:', err);
    return res.status(500).json({ error: 'Upload failed' });
  }
});

// Endpoint: Fetch Crypto Data
app.get('/api/crypto', async (req, res) => {
  try {
    const response = await axios.get('https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=bitcoin,ethereum,solana,ripple,cardano&order=market_cap_desc&sparkline=false&price_change_percentage=24h', {
      timeout: 5000
    });
    
    if (response.data && Array.isArray(response.data)) {
      const result = response.data.map(asset => ({
        symbol: asset.symbol.toUpperCase(),
        price: Number(asset.current_price || 0).toFixed(2),
        change: Number(asset.price_change_percentage_24h || 0).toFixed(2)
      }));
      return res.json(result);
    }
  } catch (error) {
    console.warn('Crypto API error, using mock data:', error.message);
  }
  
  // Fallback to mock data
  res.json(getMockCryptoData());
});

// Endpoint: Fetch Commodities Data
app.get('/api/commodities', (req, res) => {
  const commodities = [
    { label: 'Gold (XAU/USD)', rate: 2050 + Math.random() * 50, change: (Math.random() - 0.5) * 2 },
    { label: 'Silver (XAG/USD)', rate: Math.random() * 40 + 20, change: (Math.random() - 0.5) * 2 },
    { label: 'WTI Crude (USD)', rate: Math.random() * 30 + 60, change: (Math.random() - 0.5) * 2 },
    { label: 'Brent Crude (USD)', rate: Math.random() * 35 + 70, change: (Math.random() - 0.5) * 2 }
  ];
  res.json(commodities);
});

// Start the server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
