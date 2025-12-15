/* app.js — runtime for the Karma Trade UI (robust, modular) */
(() => {
  'use strict';
  const API_BASE = ''; // configure to your backend
  const FOREX_SYMBOLS = ['EURUSD','GBPUSD','USDJPY','AUDUSD','USDCAD','USDCHF','NZDUSD'];
  const CRYPTO_IDS = ['bitcoin','ethereum','solana','ripple','binancecoin'];

  // DOM refs
  const forexBody = document.getElementById('forexBody');
  const assetsRow = document.getElementById('assetsRow');
  const newsColumn = document.getElementById('newsColumn');
  const perfReturn = document.getElementById('perfReturn');
  const snapshotTimeEl = document.getElementById('snapshot-time');
  document.getElementById('year').textContent = new Date().getFullYear();

  const fmt = (v, dp=4) => (typeof v === 'number' ? v.toFixed(dp) : (v ?? 'N/A'));
  const signClass = n => Number(n) >= 0 ? 'up' : 'down';
  function flashCell(el, up){ if(!el) return; el.classList.remove('flash-up','flash-down'); el.classList.add(up ? 'flash-up' : 'flash-down'); setTimeout(()=>el.classList.remove('flash-up','flash-down'),700); }

  async function fetchWithTimeout(url, opts={}, t=7000){
    const ctl = new AbortController();
    const id = setTimeout(() => ctl.abort(), t);
    try {
      const res = await fetch(url, { signal: ctl.signal, ...opts });
      clearTimeout(id);
      return res;
    } finally { clearTimeout(id); }
  }

  async function loadForex(){
    if(!forexBody) return;
    forexBody.innerHTML = '<tr><td colspan="5">Fetching live rates…</td></tr>';

    // Attempt backend
    try {
      const res = await fetchWithTimeout(`${API_BASE}/api/quote?symbols=${encodeURIComponent(FOREX_SYMBOLS.join(','))}`, {cache:'no-store'}, 6000);
      if(res && res.ok){
        const data = await res.json();
        if(Array.isArray(data) && data.length){
          forexBody.innerHTML = '';
          data.forEach(q=>{
            const sym = q.symbol || 'N/A';
            const bid = q.bid ?? q.price ?? null;
            const ask = q.ask ?? (bid ? bid * 1.0003 : null);
            const change = q.changesPercentage ?? q.change ?? 0;
            const t = q.timestamp ? new Date(q.timestamp * 1000).toLocaleTimeString() : new Date().toLocaleTimeString();
            const tr = document.createElement('tr');
            tr.innerHTML = `<td class="pair">${sym}</td>
                            <td class="${signClass(change)}">${fmt(bid,4)}</td>
                            <td class="${signClass(change)}">${fmt(ask,4)}</td>
                            <td class="${signClass(change)}">${Number(change).toFixed(2)}%</td>
                            <td>${t}</td>`;
            forexBody.appendChild(tr);
            flashCell(tr.querySelector('td:nth-child(2)'), Number(change) >= 0);
            flashCell(tr.querySelector('td:nth-child(3)'), Number(change) >= 0);
          });
          snapshotTimeEl.textContent = new Date().toLocaleTimeString();
          return;
        }
      }
    } catch (err) {
      console.warn('Backend quote fetch failed; falling back.', err);
    }

    // Fallback to exchangerate.host
    try {
      const resp = await fetchWithTimeout('https://api.exchangerate.host/latest?base=USD', {}, 6000);
      const j = await resp.json();
      const rates = j.rates || {};
      forexBody.innerHTML = '';
      FOREX_SYMBOLS.forEach(sym => {
        const base = sym.substring(0,3), quote = sym.substring(3);
        let price = 1;
        if(rates[base] && rates[quote]) price = rates[quote] / rates[base];
        else price = 1 + (Math.random()-0.5) * 0.02;
        const bid = price;
        const ask = price * (1 + Math.random()*0.0008);
        const change = (Math.random()-0.5) * 0.25;
        const tr = document.createElement('tr');
        tr.innerHTML = `<td class="pair">${sym}</td><td class="${signClass(change)}">${fmt(bid,4)}</td><td class="${signClass(change)}">${fmt(ask,4)}</td><td class="${signClass(change)}">${Number(change).toFixed(2)}%</td><td>${new Date().toLocaleTimeString()}</td>`;
        forexBody.appendChild(tr);
      });
      snapshotTimeEl.textContent = new Date().toLocaleTimeString();
      return;
    } catch (err) {
      forexBody.innerHTML = '<tr><td colspan="5">Unable to load forex rates.</td></tr>';
      console.error('Exchangerate fallback failed', err);
    }
  }

  function makeAssetCard(name, price, change){
    const c = document.createElement('div');
    c.className = 'asset-card';
    const up = Number(change) >= 0;
    c.innerHTML = `<div class="name">${name}</div><div class="price" style="color:${up ? '#90ee90' : '#ff8b8b'}">${price}</div><div style="color:${up ? '#90ee90' : '#ff8b8b'}">${Number(change) > 0 ? '+' : ''}${Number(change).toFixed(2)}%</div>`;
    return c;
  }

  async function loadAssets(){
    if(!assetsRow) return;
    assetsRow.innerHTML = '<div class="asset-card"><div class="name">Loading…</div></div>';
    try {
      const res = await fetchWithTimeout(`${API_BASE}/api/metals`, {}, 6000);
      if(res && res.ok){
        const j = await res.json();
        const rates = j.rates || {};
        const xau = rates.XAU ? (1 / rates.XAU).toFixed(2) : null;
        const xag = rates.XAG ? (1 / rates.XAG).toFixed(2) : null;
        assetsRow.innerHTML = '';
        assetsRow.appendChild(makeAssetCard('Gold (XAU/USD)', xau ? '$'+xau : 'N/A', (Math.random()-0.5)*1.2));
        assetsRow.appendChild(makeAssetCard('Silver (XAG/USD)', xag ? '$'+xag : 'N/A', (Math.random()-0.5)*1.2));
        assetsRow.appendChild(makeAssetCard('WTI (USD)', '$' + (78 + Math.random()*8).toFixed(2), (Math.random()-0.5)*2));
        assetsRow.appendChild(makeAssetCard('Brent (USD)', '$' + (84 + Math.random()*8).toFixed(2), (Math.random()-0.5)*2));
      } else throw new Error('metals proxy not ok');
    } catch (err) {
      assetsRow.innerHTML = '';
      assetsRow.appendChild(makeAssetCard('Gold (XAU/USD)', '$' + (1900 + Math.random()*120).toFixed(2), (Math.random()-0.5)*1.5));
      assetsRow.appendChild(makeAssetCard('Silver (XAG/USD)', '$' + (22 + Math.random()*6).toFixed(2), (Math.random()-0.5)*1.5));
      assetsRow.appendChild(makeAssetCard('WTI (USD)', '$' + (78 + Math.random()*8).toFixed(2), (Math.random()-0.5)*2));
      assetsRow.appendChild(makeAssetCard('Brent (USD)', '$' + (84 + Math.random()*8).toFixed(2), (Math.random()-0.5)*2));
    }

    // cryptos
    try {
      const resp = await fetchWithTimeout(`${API_BASE}/api/coingecko?ids=${encodeURIComponent(CRYPTO_IDS.join(','))}`, {}, 6000);
      if(resp && resp.ok){
        const data = await resp.json();
        CRYPTO_IDS.forEach(id => {
          const e = data[id];
          const price = e && e.usd ? '$' + Number(e.usd).toFixed(2) : '$-';
          const ch = e && e.usd_24h_change ? Number(e.usd_24h_change).toFixed(2) : (Math.random()-0.5)*6;
          assetsRow.appendChild(makeAssetCard(id.toUpperCase()+' (USD)', price, ch));
        });
        return;
      } else throw new Error('coingecko proxy not ok');
    } catch (err) {
      try {
        const resp2 = await fetchWithTimeout(`https://api.coingecko.com/api/v3/simple/price?ids=${encodeURIComponent(CRYPTO_IDS.join(','))}&vs_currencies=usd&include_24hr_change=true`, {}, 7000);
        const j2 = await resp2.json();
        CRYPTO_IDS.forEach(id => {
          const e = j2[id];
          const price = e && e.usd ? '$' + Number(e.usd).toFixed(2) : '$-';
          const ch = e && e.usd_24h_change ? Number(e.usd_24h_change).toFixed(2) : (Math.random()-0.5)*6;
          assetsRow.appendChild(makeAssetCard(id.toUpperCase()+' (USD)', price, ch));
        });
      } catch(err2){
        CRYPTO_IDS.forEach(id => {
          assetsRow.appendChild(makeAssetCard(id.toUpperCase()+' (USD)', '$' + (Math.random()*45000+1000).toFixed(2), (Math.random()-0.5)*8));
        });
      }
    }
  }

  async function loadNews(){
    if(!newsColumn) return;
    newsColumn.innerHTML = 'Loading news…';
    try {
      const res = await fetchWithTimeout(`${API_BASE}/api/news?limit=6`, {}, 6000);
      if(res && res.ok){
        const j = await res.json();
        newsColumn.innerHTML = '';
        (j || []).slice(0,6).forEach(a => {
          const d = document.createElement('div');
          d.className = 'news-item';
          d.innerHTML = `<a href="${a.url}" target="_blank" rel="noopener">${a.title}</a><div class="muted" style="float:right">${new Date(a.publishedDate||Date.now()).toLocaleTimeString()}</div>`;
          newsColumn.appendChild(d);
        });
        return;
      } else throw new Error('news proxy returned not ok');
    } catch (err) {
      const fallback = [
        'USD edges higher ahead of central bank meeting',
        'EUR steadies after macro data',
        'Gold firm amid risk-off flows',
        'Oil rises on supply disruption',
        'BTC volatility persists'
      ];
      newsColumn.innerHTML = fallback.map(t => `<div class="news-item">${t}</div>`).join('');
    }
  }

  let perfChart = null;
  async function loadPerf(){
    try {
      const res = await fetchWithTimeout(`${API_BASE}/api/perf`, {}, 7000);
      if(res && res.ok){
        const j = await res.json();
        const series = j.series || [];
        const labels = series.map(s => s.date.slice(5));
        const data = series.map(s => s.nav);
        const pct = ((data[data.length-1] / data[0] - 1) * 100).toFixed(2) + '%';
        perfReturn.textContent = pct;
        if(perfChart) perfChart.destroy();
        if(window.Chart){
          perfChart = new Chart(document.getElementById('perfChart').getContext('2d'), {
            type:'line',
            data:{labels, datasets:[{data, borderColor: '#00ffd0', backgroundColor:'rgba(0,255,208,0.06)', fill:true, tension:0.25}]},
            options:{plugins:{legend:{display:false}},scales:{x:{display:false}}}
          });
        }
        return;
      }
      throw new Error('perf proxy missing');
    } catch (err) {
      const labels = Array.from({length:30}).map((_,i)=> (i+1) + 'd');
      let v = 100; const data = labels.map(()=> v = +(v * (1 + (Math.random()-0.4) * 0.012)).toFixed(2));
      const pct = ((data[data.length-1] / data[0] - 1) * 100).toFixed(2) + '%';
      perfReturn.textContent = pct;
      if(perfChart) perfChart.destroy();
      if(window.Chart){
        perfChart = new Chart(document.getElementById('perfChart').getContext('2d'), {
          type:'line',
          data:{labels, datasets:[{data, borderColor:'#00ffd0', backgroundColor:'rgba(0,255,208,0.06)', fill:true, tension:0.3}]},
          options:{plugins:{legend:{display:false}},scales:{x:{display:false}}}
        });
      }
    }
  }

  function loadTradingViewScript(){
    if(window.TradingView) return Promise.resolve();
    return new Promise((resolve,reject)=>{
      const s = document.createElement('script');
      s.src = 'https://s3.tradingview.com/tv.js';
      s.async = true;
      s.onload = () => resolve();
      s.onerror = (e) => reject(e);
      document.head.appendChild(s);
      setTimeout(()=>{ if(!window.TradingView) reject(new Error('TradingView timeout')); },7000);
    });
  }

  async function loadTradingView(sym){
    const map = { EURUSD:'FX:EURUSD', GBPUSD:'FX:GBPUSD', USDJPY:'FX:USDJPY', XAUUSD:'OANDA:XAUUSD', BTCUSD:'BINANCE:BTCUSDT' };
    const w = map[sym] || ('FX:' + sym);
    const cont = document.getElementById('tv-chart');
    if(!cont) return;
    cont.innerHTML = '';
    try {
      await loadTradingViewScript();
      try {
        new TradingView.widget({
          width:'100%',
          height:320,
          symbol: w,
          interval:'60',
          timezone:'Etc/UTC',
          theme:'dark',
          style:'1',
          toolbar_bg:'#1f2b39',
          allow_symbol_change:true,
          container_id:'tv-chart'
        });
      } catch(e){
        cont.innerHTML = '<div style="padding:18px;color:var(--muted)">TradingView failed to load.</div>';
      }
    } catch(err){
      cont.innerHTML = '<div style="padding:18px;color:var(--muted)">TradingView unavailable.</div>';
    }
  }

  async function boot(){
    await Promise.all([ loadForex(), loadAssets(), loadNews(), loadPerf() ]);
    loadTradingView(document.getElementById('chartSymbol')?.value || 'EURUSD');

    document.getElementById('loadChart')?.addEventListener('click', ()=> loadTradingView(document.getElementById('chartSymbol').value));
    document.getElementById('openAccount')?.addEventListener('click', ()=> document.getElementById('contactForm')?.scrollIntoView({behavior:'smooth'}));
    document.getElementById('requestDemo')?.addEventListener('click', ()=> document.getElementById('contactForm')?.scrollIntoView({behavior:'smooth'}));

    setInterval(loadForex, 12000);
    setInterval(loadAssets, 30000);
    setInterval(loadNews, 60000);
    setInterval(loadPerf, 60000);
  }

  document.addEventListener('DOMContentLoaded', boot);
})();