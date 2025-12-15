// Minimal bot-server using built-in Node modules (no external deps)
// Endpoints:
//  - GET /health
//  - POST /keys          (store encrypted keys)  - requires header 'x-admin-token'
//  - GET  /keys/:userId  (retrieve decrypted keys) - requires header 'x-admin-token'
//  - POST /start         (scaffold) - requires header 'x-admin-token'

const http = require('http');
const crypto = require('crypto');
const fs = require('fs').promises;
const path = require('path');

const PORT = process.env.PORT || 3001;
const DATA_DIR = path.join(__dirname, 'data');
const MASTER_KEY = process.env.BOT_MASTER_KEY || process.env.BOT_KEY || 'dev_demo_key_please_change';
const ADMIN_TOKEN = process.env.BOT_ADMIN_TOKEN || 'devtoken';

function jsonResponse(res, code, obj){
  const payload = JSON.stringify(obj);
  res.writeHead(code, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin':'*', 'Access-Control-Allow-Methods':'GET,POST,OPTIONS', 'Access-Control-Allow-Headers':'Content-Type' });
  res.end(payload);
}

// Use AES-256-GCM
function deriveKey(master) {
  // Derive a 32-byte key from master using HKDF-like method
  return crypto.createHash('sha256').update(master).digest();
}

async function ensureDataDir(){
  try{ await fs.mkdir(DATA_DIR, { recursive: true }); }catch(e){}
}

function encryptObj(obj){
  const key = deriveKey(MASTER_KEY);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const text = Buffer.from(JSON.stringify(obj), 'utf8');
  const encrypted = Buffer.concat([cipher.update(text), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString('base64');
}

function decryptObj(b64){
  const buf = Buffer.from(b64, 'base64');
  const iv = buf.slice(0,12);
  const tag = buf.slice(12,28);
  const encrypted = buf.slice(28);
  const key = deriveKey(MASTER_KEY);
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  const out = Buffer.concat([decipher.update(encrypted), decipher.final()]);
  return JSON.parse(out.toString('utf8'));
}

async function handleStoreKeys(body){
  if(!body.userId) throw new Error('userId required');
  const obj = { apiKey: body.apiKey || '', apiSecret: body.apiSecret || '', storedAt: new Date().toISOString() };
  const enc = encryptObj(obj);
  await ensureDataDir();
  const file = path.join(DATA_DIR, `${body.userId}.json`);
  await fs.writeFile(file, JSON.stringify({ payload: enc }, null, 2), 'utf8');
}

async function handleGetKeys(userId){
  const file = path.join(DATA_DIR, `${userId}.json`);
  const txt = await fs.readFile(file, 'utf8');
  const j = JSON.parse(txt);
  return decryptObj(j.payload);
}

function parseJson(req){
  return new Promise((res, rej)=>{
    let data='';
    req.on('data', chunk=> data+=chunk);
    req.on('end', ()=>{
      try{ if(!data) return res({}); res(JSON.parse(data)); }catch(e){ rej(e); }
    });
    req.on('error', rej);
  });
}
  try{
    if(req.url === '/health' && req.method === 'GET'){
      res.writeHead(200, {'Content-Type':'application/json'});
      return res.end(JSON.stringify({ ok:true, ts:new Date().toISOString() }));
    }

    // Predict endpoint: simple technical analysis using exchangerate.host timeseries
    if(req.url === '/predict' && req.method === 'POST'){
      try{
        const body = await parseJson(req);
        const symbolRaw = (body.symbol || body.pair || '').toString().trim().toUpperCase();
        const days = Math.min(180, Number(body.days) || 60);
        if(!symbolRaw || symbolRaw.length < 6) return res.writeHead(400,{'Content-Type':'application/json'}) && res.end(JSON.stringify({error:'Provide symbol like EURUSD or EUR/USD'}));
        let base, quote;
        if(symbolRaw.includes('/')){ [base,quote] = symbolRaw.split('/'); } else { base = symbolRaw.slice(0,3); quote = symbolRaw.slice(3); }
        if(!base || !quote) return res.writeHead(400,{'Content-Type':'application/json'}) && res.end(JSON.stringify({error:'Invalid pair format'}));

        // compute date range
        const end = new Date();
        const start = new Date(end.getTime() - (days*24*3600*1000));
        const startStr = start.toISOString().slice(0,10);
        const endStr = end.toISOString().slice(0,10);

        // fetch timeseries from exchangerate.host
        const rates = await (async function fetchTimeseries(baseC, quoteC, startD, endD){
          return new Promise((resolve,reject)=>{
            const https = require('https');
            const url = `https://api.exchangerate.host/timeseries?base=${encodeURIComponent(baseC)}&symbols=${encodeURIComponent(quoteC)}&start_date=${startD}&end_date=${endD}&places=6`;
            https.get(url, (resp)=>{
              let data=''; resp.on('data',c=>data+=c); resp.on('end', ()=>{
                try{ const parsed = JSON.parse(data); if(!parsed || !parsed.rates) return reject(new Error('No rates returned')); resolve(parsed.rates);}catch(e){reject(e);} });
            }).on('error', reject);
          });
        })(base, quote, startStr, endStr);

        const items = Object.keys(rates).sort().map(d=>({date:d, rate: rates[d][quote]})).filter(x=>typeof x.rate === 'number');
        if(items.length < 12) return res.writeHead(400,{'Content-Type':'application/json'}) && res.end(JSON.stringify({error:'Not enough data returned for analysis.'}));
        const closes = items.map(i=>i.rate);

        // indicators
        function sma(arr,n){ if(arr.length<n) return null; const s = arr.slice(-n).reduce((a,b)=>a+b,0); return s/n; }
        function stdev(arr){ const mean=arr.reduce((a,b)=>a+b,0)/arr.length; return Math.sqrt(arr.reduce((s,v)=>s+Math.pow(v-mean,2),0)/arr.length); }
        function rsi(arr, period=14){ if(arr.length<=period) return null; let gains=0, losses=0; for(let i=arr.length-period;i<arr.length;i++){ const diff=arr[i]-arr[i-1]; if(diff>0) gains+=diff; else losses+=Math.abs(diff);} const avgG=gains/period; const avgL=losses/period; if(avgL===0) return 100; const rs=avgG/avgL; return 100 - (100/(1+rs)); }

        const sma5 = sma(closes,5); const sma20 = sma(closes,20); const volatility = stdev(closes.slice(-20)); const rsiVal = rsi(closes,14); const last = closes[closes.length-1]; const prev = closes[closes.length-2]||last;

        // ATR-like: average absolute percent move over lookback (as percent)
        const pctMoves = [];
        for(let i=1;i<closes.length;i++){ pctMoves.push(Math.abs((closes[i]-closes[i-1])/closes[i-1])); }
        const atrPct = pctMoves.slice(-14).reduce((s,v)=>s+v,0)/Math.max(1,pctMoves.slice(-14).length); // fraction

        let trend='neutral'; if(sma5 && sma20) trend = sma5> sma20 ? 'bullish' : (sma5 < sma20 ? 'bearish' : 'neutral');
        let confidence = 50; if(trend==='bullish') confidence+=12; else if(trend==='bearish') confidence-=12; if(rsiVal!==null){ if(rsiVal<30) confidence+=8; else if(rsiVal>70) confidence-=8; } if(volatility > Math.abs(last-prev)*2) confidence-=5; confidence = Math.max(5, Math.min(95, Math.round(confidence)));

        const what_right = []; const what_wrong = [];
        if(trend==='bullish') what_right.push('Short-term momentum favors the upside (SMA short > SMA long).');
        if(trend==='bearish') what_right.push('Short-term momentum favors the downside (SMA short < SMA long).');
        if(rsiVal!==null){ if(rsiVal<30) what_right.push('RSI indicates oversold conditions (potential rebound).'); if(rsiVal>70) what_wrong.push('RSI indicates overbought conditions (possible pullback).'); }
        if(volatility > Math.abs(last)*0.01) what_wrong.push('Recent volatility is elevated — expect larger swings.');
        if(Math.abs(last - prev)/last > 0.02) what_wrong.push('Recent daily moves exceed 2% — whipsaw risk.');
        if(what_right.length===0) what_right.push('No clear supporting signals from these simple indicators.');
        if(what_wrong.length===0) what_wrong.push('No immediate technical red flags from these simple indicators.');

        // Suggested stops/targets using ATR percent
        const suggested_stop_pct = Math.max(0.001, Math.round( (atrPct * 1.5) * 10000 ) / 10000); // fraction
        const suggested_target_pct = Math.round( (suggested_stop_pct * 2) * 10000 )/10000;

        // Position sizing guidance: if account_balance and risk_perc provided
        const account_balance = Number(body.account_balance) || 1000; // default example
        const risk_perc = Number(body.risk_perc) || 1; // percent of account
        const risk_fraction = risk_perc / 100; // e.g., 0.01
        // position size as percent of account = risk_perc / (suggested_stop_pct*100)
        const stop_pct_percent = suggested_stop_pct * 100;
        const position_size_percent = stop_pct_percent>0 ? Math.round( (risk_perc / stop_pct_percent) * 10000)/10000 : 0; // fraction of account in percent
        const position_size_amount = Math.round((position_size_percent/100) * account_balance * 100)/100;

        return jsonResponse(res,200,{ pair:`${base}/${quote}`, start:startStr, end:endStr, points: items.length, analysis:{ trend, confidence, indicators:{sma5,sma20,rsi:rsiVal,volatility,last,atr_pct: Math.round(atrPct*100000)/1000}, what_right, what_wrong, suggestions:{ suggested_stop_pct: Math.round(suggested_stop_pct*100000)/1000, suggested_target_pct: Math.round(suggested_target_pct*100000)/1000, position:{ account_balance, risk_perc, position_size_percent, position_size_amount } } } });
      }catch(err){ console.error('predict error', err); return jsonResponse(res,500,{ error: String(err.message) }); }
    }

    // Admin-protected endpoints
    if(req.url === '/keys' && req.method === 'POST'){
      const token = req.headers['x-admin-token'];
      if(!token || token !== ADMIN_TOKEN) return res.writeHead(401) && res.end('unauthorized');
      const body = await parseJson(req);
      await handleStoreKeys(body);
      res.writeHead(200, {'Content-Type':'application/json'});
      return res.end(JSON.stringify({ ok:true }));
    }

    if(req.url.startsWith('/keys/') && req.method === 'GET'){
      const token = req.headers['x-admin-token'];
      if(!token || token !== ADMIN_TOKEN) return res.writeHead(401) && res.end('unauthorized');
      const userId = req.url.split('/')[2];
      const data = await handleGetKeys(userId);
      res.writeHead(200, {'Content-Type':'application/json'});
      return res.end(JSON.stringify({ ok:true, data }));
    }

    if(req.url === '/start' && req.method === 'POST'){
      const token = req.headers['x-admin-token'];
      if(!token || token !== ADMIN_TOKEN) return res.writeHead(401) && res.end('unauthorized');
      // This is a stub: implement server-side bot start logic here.
      res.writeHead(200, {'Content-Type':'application/json'});
      return res.end(JSON.stringify({ ok:true, msg: 'Start endpoint received (scaffold)' }));
    }

    // Chat endpoint: simple trading Q&A
    if(req.url === '/chat' && req.method === 'POST'){
      try{
        const body = await parseJson(req);
        const userMsg = (body.message || '').toLowerCase().trim();
        let reply = 'I did not understand that. Ask me about trading strategies, risk management, or how to use KARMA Bot.';
        if(userMsg.includes('strategy') || userMsg.includes('how to trade')) reply = 'KARMA Bot supports multiple trading strategies: trend-following, mean-reversion, and breakout trading. Start by analyzing a symbol using the Analyze button to see what the markets are signaling.';
        else if(userMsg.includes('risk') || userMsg.includes('loss')) reply = 'Risk management is critical. Never risk more than 1-2% per trade. Use stop-losses to protect your capital. The Analyze feature shows potential support and resistance levels.';
        else if(userMsg.includes('help') || userMsg.includes('how')) reply = 'I can help! (1) Use the Analyze button to get a market prediction with "what may go right" and "what may go wrong". (2) Set your config (symbol, risk %). (3) Click Start Bot to run simulated trades. (4) Ask me any trading questions.';
        else if(userMsg.includes('bot') || userMsg.includes('start')) reply = 'KARMA Bot is an automated trading assistant. Configure it with your symbol and risk level, then click Start. The bot will simulate trades and log them. For live trading, integrate with a secure exchange API.';
        else if(userMsg.includes('eurusd') || userMsg.includes('gbpusd') || userMsg.includes('usdjpy')) reply = 'That\'s a popular currency pair. Use the Analyze button to check recent technical signals (SMA, RSI, volatility) and see what traders might do. Remember: analysis is not a guarantee of future results.';
        else if(userMsg.includes('profit') || userMsg.includes('earn') || userMsg.includes('make money')) reply = 'Trading can be profitable, but it involves risk. Start with paper trading to practice. Use the KARMA Bot with demo account to learn. Always trade with a plan: entry, exit, and risk limit.';
        return jsonResponse(res,200,{ reply });
      }catch(err){ console.error('chat error', err); return jsonResponse(res,500,{ error: String(err.message) }); }
    }

    res.writeHead(404, {'Content-Type':'text/plain'});
    res.end('Not found');
  }catch(err){
    res.writeHead(500, {'Content-Type':'application/json'});
    res.end(JSON.stringify({ ok:false, error: String(err.message) }));
  }
});

server.listen(PORT, ()=>{
  console.log(`bot-server listening on http://localhost:${PORT}`);
  console.log('DATA_DIR=%s', DATA_DIR);
});
