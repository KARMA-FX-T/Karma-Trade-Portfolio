const http = require('http');
const https = require('https');
const crypto = require('crypto');
const fs = require('fs').promises;
const path = require('path');

const PORT = process.env.PORT || 3001;
const DATA_DIR = path.join(__dirname, 'data');
const MASTER_KEY = process.env.BOT_MASTER_KEY || 'dev_demo_key_please_change';
const ADMIN_TOKEN = process.env.BOT_ADMIN_TOKEN || 'devtoken';

function jsonResponse(res, code, obj){
  const payload = JSON.stringify(obj);
  res.writeHead(code, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin':'*', 'Access-Control-Allow-Methods':'GET,POST,OPTIONS', 'Access-Control-Allow-Headers':'Content-Type' });
  res.end(payload);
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

function fetchTimeseries(base, symbol, startDate, endDate){
  return new Promise((resolve,reject)=>{
    const url = `https://api.exchangerate.host/timeseries?base=${encodeURIComponent(base)}&symbols=${encodeURIComponent(symbol)}&start_date=${startDate}&end_date=${endDate}&places=6`;
    https.get(url, (resp) => {
      let data = '';
      resp.on('data', (chunk) => data += chunk);
      resp.on('end', () => {
        try{
          const parsed = JSON.parse(data);
          if(!parsed || !parsed.rates) return reject(new Error('No rates returned'));
          resolve(parsed.rates);
        }catch(e){ reject(e); }
      });
    }).on('error', reject);
  });
}

const server = http.createServer(async (req,res)=>{
  if(req.method === 'OPTIONS'){
    res.writeHead(204, {'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET,POST,OPTIONS','Access-Control-Allow-Headers':'Content-Type'});
    res.end(); return;
  }

  try{
    if(req.url === '/health' && req.method === 'GET'){
      return jsonResponse(res, 200, {ok:true, ts: Date.now()});
    }

    if(req.url === '/predict' && req.method === 'POST'){
      const body = await parseJson(req);
      const symbolRaw = (body.symbol || body.pair || '').toString().trim().toUpperCase();
      const days = Math.min(180, Number(body.days) || 60);
      if(!symbolRaw || symbolRaw.length < 6){ return jsonResponse(res,400,{error:'Provide symbol as 6-char like EURUSD or with slash EUR/USD'}); }
      let base, quote;
      if(symbolRaw.includes('/')){ [base,quote] = symbolRaw.split('/'); } else { base = symbolRaw.slice(0,3); quote = symbolRaw.slice(3); }
      if(!base || !quote) return jsonResponse(res,400,{error:'Invalid pair format'});

      const end = new Date();
      const start = new Date(end.getTime() - (days*24*3600*1000));
      const startStr = start.toISOString().slice(0,10);
      const endStr = end.toISOString().slice(0,10);

      const rates = await fetchTimeseries(base, quote, startStr, endStr);
      const items = Object.keys(rates).sort().map(date => ({date, rate: rates[date][quote]})).filter(x=>typeof x.rate === 'number');
      if(items.length < 10) return jsonResponse(res,400,{error:'Not enough data returned for analysis. Try different pair or increase days.'});
      const closes = items.map(i=>i.rate);

      // Indicators
      function sma(arr, n){ if(arr.length < n) return null; const slice = arr.slice(-n); const sum = slice.reduce((s,v)=>s+v,0); return sum / n; }
      function stdev(arr){ const mean = arr.reduce((s,v)=>s+v,0)/arr.length; const variance = arr.reduce((s,v)=>s + Math.pow(v-mean,2),0)/arr.length; return Math.sqrt(variance); }
      function rsiFromCloses(closes, period=14){ if(closes.length <= period) return null; let gains = 0, losses = 0; for(let i=1;i<=period;i++){ const diff = closes[closes.length - i] - closes[closes.length - i -1]; if(diff>0) gains += diff; else losses += Math.abs(diff); } const avgGain = gains/period; const avgLoss = losses/period; if(avgLoss === 0) return 100; const rs = avgGain/avgLoss; return 100 - (100/(1+rs)); }

      const sma5 = sma(closes,5);
      const sma20 = sma(closes,20);
      const volatility = stdev(closes.slice(-20));
      const rsi = rsiFromCloses(closes,14);
      const last = closes[closes.length-1];
      const prev = closes[closes.length-2]||last;

      // ATR-like (percent moves)
      const pctMoves = [];
      for(let i=1;i<closes.length;i++){ pctMoves.push(Math.abs((closes[i]-closes[i-1])/closes[i-1])); }
      const atrPct = pctMoves.slice(-14).reduce((s,v)=>s+v,0)/Math.max(1,pctMoves.slice(-14).length);
      const suggested_stop_pct = Math.max(0.001, Math.round( (atrPct * 1.5) * 10000 ) / 10000);
      const suggested_target_pct = Math.round( (suggested_stop_pct * 2) * 10000 )/10000;

      let trend = 'neutral';
      if(sma5 && sma20){ trend = sma5 > sma20 ? 'bullish' : (sma5 < sma20 ? 'bearish' : 'neutral'); }
      let confidence = 50;
      if(trend==='bullish') confidence += 12; else if(trend==='bearish') confidence -= 12;
      if(rsi !== null){ if(rsi < 30) confidence += 8; else if(rsi>70) confidence -= 8; }
      if(volatility > (Math.abs(last - prev))*2) confidence -= 5;
      confidence = Math.max(5, Math.min(95, Math.round(confidence)));

      const whatRight = [];
      const whatWrong = [];

      if(trend==='bullish') whatRight.push('Short-term momentum favors the upside (SMA short > SMA long).');
      if(trend==='bearish') whatRight.push('Short-term momentum favors the downside (SMA short < SMA long).');
      if(rsi !== null){ if(rsi < 30) whatRight.push('RSI indicates oversold conditions (potential rebound).'); if(rsi>70) whatWrong.push('RSI indicates overbought conditions (possible pullback).'); }
      if(volatility > Math.abs(last)*0.01) whatWrong.push('Recent volatility is elevated — expect larger swings.');
      if(Math.abs(last - prev)/last > 0.02) whatWrong.push('Recent daily moves exceed 2% — whipsaw risk.');

      if(whatRight.length===0) whatRight.push('No clear supporting signals from these simple indicators.');
      if(whatWrong.length===0) whatWrong.push('No immediate technical red flags from these simple indicators.');

      return jsonResponse(res,200, {pair: `${base}/${quote}`, start: startStr, end: endStr, points: items.length, analysis:{trend, confidence, indicators:{sma5, sma20, rsi, volatility, last}, what_right: whatRight, what_wrong: whatWrong, suggestions:{suggested_stop_pct: Math.round(suggested_stop_pct*100000)/1000, suggested_target_pct: Math.round(suggested_target_pct*100000)/1000}}});
    }

    if(req.url === '/chat' && req.method === 'POST'){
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
    }

    res.writeHead(404, {'Content-Type':'text/plain','Access-Control-Allow-Origin':'*'});
    res.end('Not found');
  }catch(e){ console.error(e); return jsonResponse(res,500,{error: String(e.message||e)}); }
});

server.listen(PORT, ()=> console.log(`bot-server listening on http://localhost:${PORT}`));
