// KARMA FX-T Main Server with Live Market Data
require('dotenv').config();
const express = require('express');
const axios = require('axios');
const path = require('path');
const cors = require('cors');
const multer = require('multer');
const fs = require('fs');
const jwt = require('jsonwebtoken');

// --- Logging to file (startup + runtime) -------------------------------------------------
try {
  const logPath = path.join(__dirname, 'server_start.log');
  const logStream = fs.createWriteStream(logPath, { flags: 'a' });
  const _origLog = console.log.bind(console);
  const _origErr = console.error.bind(console);

  function formatArg(a) {
    if (typeof a === 'string') return a;
    try { return JSON.stringify(a); } catch (e) { return String(a); }
  }

  function write(type, args) {
    const msg = `[${new Date().toISOString()}] ${type.toUpperCase()}: ${args.map(formatArg).join(' ')}\n`;
    try { logStream.write(msg); } catch (e) { /* ignore write errors */ }
  }

  console.log = function(...args) {
    write('info', args);
    _origLog(...args);
  };

  console.error = function(...args) {
    write('error', args);
    _origErr(...args);
  };

  process.on('exit', () => {
    try { logStream.end(); } catch (e) {}
  });
} catch (e) {
  // if logging setup fails, continue without file logging
}
// -----------------------------------------------------------------------------------------

// === Log to file wrapper ===
try {
  const LOG_PATH = path.join(__dirname, 'server_start.log');
  const origLog = console.log.bind(console);
  const origErr = console.error.bind(console);
  function safeStringify(v) {
    try { return typeof v === 'string' ? v : JSON.stringify(v); } catch (e) { return String(v); }
  }
  function writeToLogFile(level, args) {
    try {
      const line = `[${new Date().toISOString()}] ${level}: ${Array.from(args).map(safeStringify).join(' ')}\n`;
      fs.appendFileSync(LOG_PATH, line);
    } catch (e) {
      // swallow file write errors to avoid crashing server
    }
  }
  console.log = function(...args) { writeToLogFile('LOG', args); origLog(...args); };
  console.error = function(...args) { writeToLogFile('ERROR', args); origErr(...args); };
  console.warn = function(...args) { writeToLogFile('WARN', args); origLog(...args); };
  // write an initial marker
  console.log('=== Server log initialized ===');
} catch (e) {
  // ignore
}

// Initialize Express
const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Configuration - Real API Keys
const FMP_API_KEY = process.env.FMP_API_KEY || '5HesMMiGGpr5vYQFWeqJT9xyPs8vFc5z';
const COINGECKO_API_KEY = process.env.COINGECKO_API_KEY || 'cacdbb50dc38463987559b6dec983e00';
const METAL_API_KEY = process.env.METAL_API_KEY || 'NMvQzpjiZ1WHfgBAg8DtTdabj0ywtXeG';
const AI_GATEWAY_KEY = process.env.AI_GATEWAY_KEY || 'vck_8lgSIFtuq0fsIcqFy94iPhCxEugStOnEy82WPCwqjQHLS4GCv31UfAkR';

// Authentication Router (optional — skip if dependencies missing)
try {
  const authRouter = require('./API/auth');
  app.use('/api/auth', authRouter);
  console.log('✓ Auth router loaded');
} catch (err) {
  console.warn('⚠️  Auth router skipped (optional):', err && err.message ? err.message : err);
}

// ====== HELPER FUNCTIONS ======
async function safeGet(url, timeout = 8000) {
  try {
    const response = await axios.get(url, { timeout });
    return response.data;
  } catch (error) {
    console.warn(`⚠️  API Error (${url.substring(0, 50)}...): ${error.message}`);
    return null;
  }
}

function formatTime(ms) {
  const mins = Math.floor(Math.abs(ms) / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

// ====== DEBUG ROUTES ======
app.get('/test', (req, res) => {
  res.json({ status: 'Server is running', time: new Date().toISOString() });
});

// ====== FOREX ENDPOINT ======
app.get('/api/forex', async (req, res) => {
  try {
    const symbols = 'EURUSD,GBPUSD,USDJPY,AUDUSD,USDCAD,NZDUSD,USDCHF';
    const url = `https://financialmodelingprep.com/api/v3/quote/${encodeURIComponent(symbols)}?apikey=${FMP_API_KEY}`;
    const liveData = await safeGet(url, 5000);
    
    if (liveData && Array.isArray(liveData) && liveData.length > 0) {
      const formatted = liveData.slice(0, 7).map((item, idx) => ({
        symbol: item.symbol || ['EUR/USD', 'GBP/USD', 'USD/JPY', 'AUD/USD', 'USD/CAD', 'NZD/USD', 'USD/CHF'][idx],
        bid: item.price ? (item.price * 0.99995).toFixed(5) : 1.0,
        ask: item.price ? (item.price * 1.00005).toFixed(5) : 1.0,
        change: item.changesPercentage || (Math.random() - 0.5) * 2,
        time: new Date().toLocaleTimeString()
      }));
      return res.json(formatted);
    }
    
    throw new Error('Invalid live data');
  } catch (error) {
    // Fallback mock data
    return res.json([
      { symbol: 'EUR/USD', bid: 1.0850, ask: 1.0852, change: 0.42, time: new Date().toLocaleTimeString() },
      { symbol: 'GBP/USD', bid: 1.2680, ask: 1.2682, change: -0.18, time: new Date().toLocaleTimeString() },
      { symbol: 'USD/JPY', bid: 149.25, ask: 149.27, change: 0.65, time: new Date().toLocaleTimeString() },
      { symbol: 'AUD/USD', bid: 0.6580, ask: 0.6582, change: 0.22, time: new Date().toLocaleTimeString() },
      { symbol: 'USD/CAD', bid: 1.3650, ask: 1.3652, change: -0.35, time: new Date().toLocaleTimeString() },
      { symbol: 'NZD/USD', bid: 0.5920, ask: 0.5922, change: 0.18, time: new Date().toLocaleTimeString() },
      { symbol: 'USD/CHF', bid: 0.8850, ask: 0.8852, change: 0.28, time: new Date().toLocaleTimeString() }
    ]);
  }
});

// ====== COMMODITIES ENDPOINT ======
app.get('/api/commodities', async (req, res) => {
  try {
    const url = `https://api.metalpriceapi.com/v1/latest?base=USD&symbols=XAU,XAG,XPT,XPD&access_key=${METAL_API_KEY}`;
    const liveData = await safeGet(url, 5000);
    
    if (liveData && liveData.rates) {
      const formatted = [
        { label: 'Gold (XAU)', rate: liveData.rates.XAU || 2045.50, change: (Math.random() - 0.5) * 3 },
        { label: 'Silver (XAG)', rate: liveData.rates.XAG || 24.35, change: (Math.random() - 0.5) * 3 },
        { label: 'Oil (WTI)', rate: 78.40 + (Math.random() - 0.5) * 2, change: (Math.random() - 0.5) * 2 },
        { label: 'Natural Gas', rate: 3.18 + (Math.random() - 0.5) * 0.5, change: (Math.random() - 0.5) * 4 }
      ];
      return res.json(formatted);
    }
    
    throw new Error('Invalid commodities data');
  } catch (error) {
    return res.json([
      { label: 'Gold (XAU)', rate: 2045.50, change: 1.25 },
      { label: 'Silver (XAG)', rate: 24.35, change: -0.45 },
      { label: 'Oil (WTI)', rate: 78.40, change: 0.82 },
      { label: 'Natural Gas', rate: 3.18, change: -2.15 }
    ]);
  }
});

// ====== CRYPTO ENDPOINT ======
app.get('/api/crypto', async (req, res) => {
  try {
    const url = `https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,cardano,solana,ripple&vs_currencies=usd&include_24hr_change=true`;
    const liveData = await safeGet(url, 5000);
    
    if (liveData && liveData.bitcoin) {
      const formatted = [
        { symbol: 'btc', price: liveData.bitcoin?.usd || 42500, change: liveData.bitcoin?.usd_24h_change || 0 },
        { symbol: 'eth', price: liveData.ethereum?.usd || 2280, change: liveData.ethereum?.usd_24h_change || 0 },
        { symbol: 'ada', price: liveData.cardano?.usd || 0.95, change: liveData.cardano?.usd_24h_change || 0 },
        { symbol: 'sol', price: liveData.solana?.usd || 98.50, change: liveData.solana?.usd_24h_change || 0 },
        { symbol: 'xrp', price: liveData.ripple?.usd || 2.15, change: liveData.ripple?.usd_24h_change || 0 }
      ];
      return res.json(formatted);
    }
    
    throw new Error('Invalid crypto data');
  } catch (error) {
    return res.json([
      { symbol: 'btc', price: 42500.00, change: 2.35 },
      { symbol: 'eth', price: 2280.00, change: -1.22 },
      { symbol: 'ada', price: 0.95, change: 3.18 },
      { symbol: 'sol', price: 98.50, change: 1.45 },
      { symbol: 'xrp', price: 2.15, change: -0.85 }
    ]);
  }
});

// ====== NEWS ENDPOINT ======
app.get('/api/news', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit || '8', 10);
    const url = `https://financialmodelingprep.com/api/v3/fx_news?limit=${limit}&apikey=${FMP_API_KEY}`;
    const liveData = await safeGet(url, 5000);
    
    if (liveData && Array.isArray(liveData) && liveData.length > 0) {
      const formatted = liveData.slice(0, limit).map(article => ({
        title: article.title || 'Market Update',
        url: article.url || '#',
        time: article.publishedAt ? new Date(article.publishedAt).toLocaleTimeString() : new Date().toLocaleTimeString()
      }));
      return res.json(formatted);
    }
    
    throw new Error('Invalid news data');
  } catch (error) {
    const now = Date.now();
    return res.json([
      { title: 'Fed signals potential rate hold amid inflation concerns', url: '#', time: formatTime(now - 300000) },
      { title: 'Gold prices surge on geopolitical tensions', url: '#', time: formatTime(now - 600000) },
      { title: 'EUR/USD breaks through technical resistance level', url: '#', time: formatTime(now - 900000) },
      { title: 'Central banks monitor currency volatility closely', url: '#', time: formatTime(now - 1800000) },
      { title: 'Oil markets respond to supply disruption news', url: '#', time: formatTime(now - 2400000) },
      { title: 'Asian markets rally on positive economic data', url: '#', time: formatTime(now - 3600000) },
      { title: 'Crypto rebounds as risk sentiment improves', url: '#', time: formatTime(now - 5400000) },
      { title: 'Emerging markets benefit from capital inflows', url: '#', time: formatTime(now - 7200000) }
    ]);
  }
});

// ====== STOCKS ENDPOINT ======
app.get('/api/stocks', async (req, res) => {
  try {
    const symbols = 'AAPL,MSFT,AMZN,GOOGL,TSLA,NVDA,FB';
    const url = `https://financialmodelingprep.com/api/v3/quote/${encodeURIComponent(symbols)}?apikey=${FMP_API_KEY}`;
    const liveData = await safeGet(url, 5000);
    if (liveData && Array.isArray(liveData) && liveData.length > 0) {
      const formatted = liveData.map(item => ({ symbol: item.symbol, price: item.price || item.close || 0, change: item.changesPercentage || item.changePercent || 0, time: new Date().toLocaleTimeString() }));
      return res.json(formatted);
    }
    throw new Error('Invalid stocks data');
  } catch (error) {
    return res.json([
      { symbol: 'AAPL', price: 172.50, change: 0.32, time: new Date().toLocaleTimeString() },
      { symbol: 'MSFT', price: 330.12, change: -0.12, time: new Date().toLocaleTimeString() }
    ]);
  }
});

// ====== PERFORMANCE API ======
app.get('/api/perf', (req, res) => {
  const days = 30;
  const today = new Date();
  let nav = 100;
  const series = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const dailyReturn = (Math.random() - 0.4) * 0.012;
    nav = +(nav * (1 + dailyReturn)).toFixed(2);
    series.push({ date: d.toISOString().slice(0, 10), nav });
  }
  res.json({ series });
});

// ====== FILE UPLOAD ======
const uploadsDir = path.join(__dirname, 'public', 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const safe = Date.now() + '-' + file.originalname.replace(/[^a-z0-9.\-_]/gi, '_');
    cb(null, safe);
  }
});
const upload = multer({ storage, limits: { fileSize: 1024 * 1024 * 200 } });

app.use('/uploads', express.static(uploadsDir));
app.post('/api/upload', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  res.json({ url: `/uploads/${req.file.filename}`, name: req.file.originalname, size: req.file.size });
});

// ====== HEALTH CHECK ======
app.get('/health', (req, res) => {
  res.json({ ok: true, time: new Date().toISOString(), version: '1.0.0' });
});

// ====== SERVE STATIC FILES (after all APIs) ======
const PUBLIC_DIR = path.join(__dirname);
// Authentication middleware: require login for HTML pages (except auth and assets)
const JWT_SECRET = process.env.JWT_SECRET || 'karma-fx-t-secret-key-change-in-prod';

function getTokenFromRequest(req) {
  // Check Authorization header
  const authHeader = req.headers['authorization'];
  if (authHeader && authHeader.startsWith('Bearer ')) return authHeader.split(' ')[1];

  // Check cookies
  const cookieHeader = req.headers.cookie || '';
  const matches = cookieHeader.match(/(?:^|; )authToken=([^;]+)/);
  if (matches) return decodeURIComponent(matches[1]);

  return null;
}

app.use((req, res, next) => {
  // Allow API routes, uploads and auth endpoints without HTML gate
  if (req.path.startsWith('/api') || req.path.startsWith('/uploads') || req.path.startsWith('/static') || req.path.startsWith('/health')) {
    return next();
  }

  // Allow asset files through (css, js, images, fonts, json)
  if (req.path.match(/\.(css|js|png|jpg|jpeg|gif|svg|ico|map|webmanifest|json)$/i)) return next();

  // Allow login page itself
  if (req.path === '/login.html' || req.path === '/register.html' || req.path === '/' || req.path === '') return next();

  // For any HTML page, require a valid token
  const accept = (req.headers.accept || '');
  if (req.method === 'GET' && accept.includes('text/html')) {
    const token = getTokenFromRequest(req);
    if (!token) return res.redirect('/login.html');
    try {
      jwt.verify(token, JWT_SECRET);
      return next();
    } catch (err) {
      return res.redirect('/login.html');
    }
  }

  return next();
});

// Only serve specific static files, not for /api routes
app.use(express.static(PUBLIC_DIR, {
  setHeaders: (res, path) => {
    // Don't cache API responses
    if (path.includes('/api')) {
      res.setHeader('Cache-Control', 'no-cache');
    }
  }
}));

// ====== SPA FALLBACK (must be last!) ======
app.get('*', (req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
});

// ====== START SERVER ======
const PORT = process.env.PORT || 3000;
const server = app.listen(PORT, () => {
  console.log(`
╔═══════════════════════════════════════════════════════════════╗
║              ✓ KARMA FX-T SERVER RUNNING                      ║
╠═══════════════════════════════════════════════════════════════╣
║  Port:           http://localhost:${PORT}
║  Forex Live:     /api/forex                                   ║
║  Commodities:    /api/commodities                             ║
║  Crypto:         /api/crypto                                  ║
║  News:           /api/news                                    ║
║  Auth:           /api/auth/* (signup, login, logout)          ║
║  Health:         /health                                      ║
║  Database:       SQLite (./karma-users.db)                    ║
╚═══════════════════════════════════════════════════════════════╝
  `);
});

// ====== WebSocket / Realtime Broadcast (ws) ======
try {
  const { WebSocketServer } = require('ws');
  const wss = new WebSocketServer({ server, path: '/ws/markets' });

  console.log('✓ WebSocket server initialized at /ws/markets');

  // Helper data fetchers (reuse same external APIs as HTTP routes)
  async function fetchForex() {
    try {
      const symbols = 'EURUSD,GBPUSD,USDJPY,AUDUSD,USDCAD,NZDUSD,USDCHF';
      const url = `https://financialmodelingprep.com/api/v3/quote/${encodeURIComponent(symbols)}?apikey=${FMP_API_KEY}`;
      const liveData = await safeGet(url, 5000);
      if (liveData && Array.isArray(liveData) && liveData.length > 0) {
        return liveData.slice(0, 7).map((item, idx) => ({
          symbol: item.symbol || ['EUR/USD','GBP/USD','USD/JPY','AUD/USD','USD/CAD','NZD/USD','USD/CHF'][idx],
          bid: item.price ? +(item.price * 0.99995) : 1.0,
          ask: item.price ? +(item.price * 1.00005) : 1.0,
          change: item.changesPercentage || (Math.random() - 0.5) * 2,
          time: new Date().toLocaleTimeString()
        }));
      }
    } catch (e) {
      console.warn('Forex fetch failed for WS:', e && e.message ? e.message : e);
    }
    // fallback
    return [
      { symbol: 'EUR/USD', bid: 1.0850, ask: 1.0852, change: 0.42, time: new Date().toLocaleTimeString() },
      { symbol: 'GBP/USD', bid: 1.2680, ask: 1.2682, change: -0.18, time: new Date().toLocaleTimeString() },
      { symbol: 'USD/JPY', bid: 149.25, ask: 149.27, change: 0.65, time: new Date().toLocaleTimeString() },
      { symbol: 'AUD/USD', bid: 0.6580, ask: 0.6582, change: 0.22, time: new Date().toLocaleTimeString() },
      { symbol: 'USD/CAD', bid: 1.3650, ask: 1.3652, change: -0.35, time: new Date().toLocaleTimeString() },
      { symbol: 'NZD/USD', bid: 0.5920, ask: 0.5922, change: 0.18, time: new Date().toLocaleTimeString() },
      { symbol: 'USD/CHF', bid: 0.8850, ask: 0.8852, change: 0.28, time: new Date().toLocaleTimeString() }
    ];
  }

  async function fetchCommodities() {
    try {
      const url = `https://api.metalpriceapi.com/v1/latest?base=USD&symbols=XAU,XAG,XPT,XPD&access_key=${METAL_API_KEY}`;
      const liveData = await safeGet(url, 5000);
      if (liveData && liveData.rates) {
        return [
          { label: 'Gold (XAU)', rate: liveData.rates.XAU || 2045.50, change: (Math.random() - 0.5) * 3 },
          { label: 'Silver (XAG)', rate: liveData.rates.XAG || 24.35, change: (Math.random() - 0.5) * 3 },
          { label: 'Oil (WTI)', rate: 78.40 + (Math.random() - 0.5) * 2, change: (Math.random() - 0.5) * 2 },
          { label: 'Natural Gas', rate: 3.18 + (Math.random() - 0.5) * 0.5, change: (Math.random() - 0.5) * 4 }
        ];
      }
    } catch (e) { console.warn('Commodities fetch failed for WS', e && e.message); }
    return [
      { label: 'Gold (XAU)', rate: 2045.50, change: 1.25 },
      { label: 'Silver (XAG)', rate: 24.35, change: -0.45 },
      { label: 'Oil (WTI)', rate: 78.40, change: 0.82 },
      { label: 'Natural Gas', rate: 3.18, change: -2.15 }
    ];
  }

  async function fetchCrypto() {
    try {
      const url = `https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,cardano,solana,ripple&vs_currencies=usd&include_24hr_change=true`;
      const liveData = await safeGet(url, 5000);
      if (liveData && liveData.bitcoin) {
        return [
          { symbol: 'btc', price: liveData.bitcoin?.usd || 42500, change: liveData.bitcoin?.usd_24h_change || 0 },
          { symbol: 'eth', price: liveData.ethereum?.usd || 2280, change: liveData.ethereum?.usd_24h_change || 0 },
          { symbol: 'ada', price: liveData.cardano?.usd || 0.95, change: liveData.cardano?.usd_24h_change || 0 },
          { symbol: 'sol', price: liveData.solana?.usd || 98.50, change: liveData.solana?.usd_24h_change || 0 },
          { symbol: 'xrp', price: liveData.ripple?.usd || 2.15, change: liveData.ripple?.usd_24h_change || 0 }
        ];
      }
    } catch (e) { console.warn('Crypto fetch failed for WS', e && e.message); }
    return [
      { symbol: 'btc', price: 42500.00, change: 2.35 },
      { symbol: 'eth', price: 2280.00, change: -1.22 },
      { symbol: 'ada', price: 0.95, change: 3.18 },
      { symbol: 'sol', price: 98.50, change: 1.45 },
      { symbol: 'xrp', price: 2.15, change: -0.85 }
    ];
  }

  async function fetchStocks() {
    try {
      // Major tech / market leaders
      const symbols = 'AAPL,MSFT,AMZN,GOOGL,TSLA,NVDA,FB';
      const url = `https://financialmodelingprep.com/api/v3/quote/${encodeURIComponent(symbols)}?apikey=${FMP_API_KEY}`;
      const liveData = await safeGet(url, 5000);
      if (liveData && Array.isArray(liveData) && liveData.length > 0) {
        return liveData.map(item => ({
          symbol: item.symbol,
          price: item.price || item.close || 0,
          change: item.changePercent || item.changesPercentage || 0,
          time: new Date().toLocaleTimeString()
        }));
      }
    } catch (e) { console.warn('Stocks fetch failed for WS', e && e.message); }
    return [
      { symbol: 'AAPL', price: 172.50, change: 0.32, time: new Date().toLocaleTimeString() },
      { symbol: 'MSFT', price: 330.12, change: -0.12, time: new Date().toLocaleTimeString() }
    ];
  }

  async function fetchNews(limit = 8) {
    try {
      const url = `https://financialmodelingprep.com/api/v3/fx_news?limit=${limit}&apikey=${FMP_API_KEY}`;
      const liveData = await safeGet(url, 5000);
      if (liveData && Array.isArray(liveData) && liveData.length > 0) {
        return liveData.slice(0, limit).map(article => ({ title: article.title || 'Market Update', url: article.url || '#', time: article.publishedAt ? new Date(article.publishedAt).toLocaleTimeString() : new Date().toLocaleTimeString() }));
      }
    } catch (e) { console.warn('News fetch failed for WS', e && e.message); }
    const now = Date.now();
    return [
      { title: 'Fed signals potential rate hold amid inflation concerns', url: '#', time: 'just now' },
      { title: 'Gold prices surge on geopolitical tensions', url: '#', time: '10m' }
    ];
  }

  // Broadcast loop: gather latest and broadcast to connected clients
  let broadcastHandle = null;
  async function broadcastMarket() {
    try {
      const [forex, commodities, crypto, news] = await Promise.all([fetchForex(), fetchCommodities(), fetchCrypto(), fetchNews(6)]);
      const payloads = [
        JSON.stringify({ type: 'forex', data: forex }),
        JSON.stringify({ type: 'commodities', data: commodities }),
        JSON.stringify({ type: 'crypto', data: crypto }),
        JSON.stringify({ type: 'stocks', data: await fetchStocks() }),
        JSON.stringify({ type: 'news', data: news })
      ];
      wss.clients.forEach((client) => {
        if (client.readyState === client.OPEN) {
          try {
            // send combined payloads in sequence
            payloads.forEach(p => client.send(p));
          } catch (e) { console.warn('WS send error', e && e.message); }
        }
      });
    } catch (e) { console.error('Broadcast error', e && e.stack ? e.stack : e); }
  }

  // Start broadcast when at least one client connects
  wss.on('connection', (ws, req) => {
    console.log('WS client connected', (req && req.socket && req.socket.remoteAddress) || 'unknown');
    ws.send(JSON.stringify({ type: 'welcome', message: 'Connected to KARMA FX-T realtime feed' }));
    if (!broadcastHandle) {
      broadcastHandle = setInterval(broadcastMarket, 1000);
      // send an immediate update
      setTimeout(broadcastMarket, 50);
    }

    ws.on('close', () => {
      console.log('WS client disconnected');
      if (wss.clients.size === 0 && broadcastHandle) {
        clearInterval(broadcastHandle);
        broadcastHandle = null;
      }
    });

    ws.on('error', (err) => { console.warn('WS client error', err && err.message); });
  });

  // Cleanup on shutdown
  process.on('SIGINT', () => {
    try { if (broadcastHandle) clearInterval(broadcastHandle); } catch (e) {}
    try { wss.close(); } catch (e) {}
  });

} catch (e) {
  console.warn('WebSocket server not initialized:', e && e.message ? e.message : e);
}

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n✓ Server shutting down...');
  server.close(() => process.exit(0));
});

// Global error handlers to avoid silent exits and capture errors in logs
process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err && err.stack ? err.stack : err);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});
