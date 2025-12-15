const fs = require('fs');
const path = require('path');
const logFile = path.join(__dirname, 'server-error.log');

function log(msg) {
  fs.appendFileSync(logFile, msg + '\n', 'utf8');
}

try {
  log('[START] Server initialization began');
  
  const express = require('express');
  log('[LOAD] express loaded');
  
  const app = express();
  log('[INIT] Express app created');
  
  app.use(express.json());
  app.use(express.static(__dirname));
  log('[MIDDLEWARE] Middleware configured');
  
  app.get('/test', (req, res) => {
    log('[REQUEST] /test called');
    res.json({ ok: true });
  });
  log('[ROUTE] /test route registered');
  
  app.get('/api/forex', (req, res) => {
    log('[REQUEST] /api/forex called');
    res.json([{ symbol: 'EUR/USD', bid: 1.0850, ask: 1.0852 }]);
  });
  log('[ROUTE] /api/forex route registered');
  
  const PORT = 3000;
  const server = app.listen(PORT, () => {
    log(`[SERVER] Listening on port ${PORT}`);
  });
  
  log('[SUCCESS] Server started successfully');
  
} catch (error) {
  log(`[ERROR] ${error.message}\n${error.stack}`);
}

