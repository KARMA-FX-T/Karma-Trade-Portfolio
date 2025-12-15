// script.js
const API_BASE = (function(){
  if (window.__API_BASE__) return window.__API_BASE__;
  if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') return 'http://localhost:3000';
  return '';
})(); // relative path - calls same host: /api/*

const forexPairs = ['EURUSD','GBPUSD','USDJPY','AUDUSD','USDCAD','USDCHF','NZDUSD'];
const commoditiesList = ['XAUUSD','XAGUSD','WTIUSD','BRENTUSD'];

// DOM refs
const forexBody = document.getElementById('forexData');
const commoditiesEl = document.getElementById('commodities');
const cryptosEl = document.getElementById('cryptos');
const newsList = document.getElementById('newsList');
const snapshotTime = document.getElementById('snapshot-time');
const perfVal = document.getElementById('perfVal');
const perfCanvas = document.getElementById('perfChart').getContext('2d');

// utilities
function colorFor(val) { return Number(val) >= 0 ? '#90ee90' : '#ff8b8b'; }
function formatNum(v, dp=4) { return (typeof v === 'number') ? v.toFixed(dp) : v; }
function flashCell(el, up) { if(!el) return; el.classList.remove('flash-up','flash-down'); el.classList.add(up ? 'flash-up' : 'flash-down'); setTimeout(()=>el.classList.remove('flash-up','flash-down'),700); }

// load quotes via backend
async function loadForex(){
  forexBody.innerHTML = '<tr><td colspan="5">Fetching...</td></tr>';
  try {
    const symbolStr = forexPairs.join(',');
    const resp = await fetch(`${API_BASE}/api/quote?symbols=${encodeURIComponent(symbolStr)}`);
    const data = await resp.json();
    if(!Array.isArray(data) || data.length===0){
      forexBody.innerHTML = '<tr><td colspan="5">No data</td></tr>';
      return;
    }
    forexBody.innerHTML = '';
    data.forEach(it => {
      const symbol = it.symbol || '';
      const price = it.price ?? it.bid ?? it.ask ?? 0;
      const bid = it.bid ?? price;
      const ask = it.ask ?? (price ? Number(price) * 1.0003 : price);
      const change = it.changesPercentage ?? it.changesPercentage ?? 0;
      const time = it.timestamp ? new Date(it.timestamp * 1000).toLocaleTimeString() : new Date().toLocaleTimeString();

      const tr = document.createElement('tr');
      tr.innerHTML = `<td class="pair-cell">${symbol}</td>
                      <td style="color:${colorFor(change)}">${formatNum(bid,4)}</td>
                      <td style="color:${colorFor(change)}">${formatNum(ask,4)}</td>
                      <td style="color:${colorFor(change)}">${Number(change).toFixed(2)}%</td>
                      <td>${time}</td>`;
      forexBody.appendChild(tr);
      // flash
      try {
        flashCell(tr.querySelector('td:nth-child(2)'), Number(change) >= 0);
        flashCell(tr.querySelector('td:nth-child(3)'), Number(change) >= 0);
      } catch(e){}
    });

    snapshotTime.textContent = new Date().toLocaleTimeString();
  } catch (err){
    console.error('loadForex', err);
    forexBody.innerHTML = '<tr><td colspan="5">Failed to fetch live forex</td></tr>';
  }
}

// commodities
async function loadCommodities(){
  commoditiesEl.innerHTML = '<div class="small-card">Loading...</div>';
  try {
    const res = await fetch(`${API_BASE}/api/metals`);
    const j = await res.json();
    const rates = j.rates || {};
    const xau = rates.XAU ? (1 / rates.XAU).toFixed(2) : null;
    const xag = rates.XAG ? (1 / rates.XAG).toFixed(2) : null;
    commoditiesEl.innerHTML = '';
    const createCard = (title, price, change) => {
      const card = document.createElement('div');
      card.className = 'small-card';
      card.innerHTML = `<div style="font-weight:700">${title}</div><div style="font-weight:800;color:${colorFor(change)}">$${price}</div><div style="color:${colorFor(change)}">${change>0?'+':''}${change}%</div>`;
      return card;
    };
    commoditiesEl.appendChild(createCard('Gold (XAU/USD)', xau || 'N/A', (Math.random()-0.5)*1.5));
    commoditiesEl.appendChild(createCard('Silver (XAG/USD)', xag || 'N/A', (Math.random()-0.5)*1.5));
    commoditiesEl.appendChild(createCard('WTI (USD)', (78 + Math.random()*6).toFixed(2), (Math.random()-0.5)*2));
    commoditiesEl.appendChild(createCard('Brent (USD)', (84 + Math.random()*6).toFixed(2), (Math.random()-0.5)*2));
  } catch(e){
    console.warn(e);
    commoditiesEl.innerHTML = '<div class="small-card">Failed to load</div>';
  }
}

// cryptos
async function loadCryptos(){
  cryptosEl.innerHTML = '<div class="small-card">Loading...</div>';
  try {
    const ids = 'bitcoin,ethereum,solana,ripple,binancecoin';
    const res = await fetch(`${API_BASE}/api/coingecko?ids=${ids}`);
    const j = await res.json();
    cryptosEl.innerHTML = '';
    Object.keys(j).forEach(id => {
      const item = j[id];
      const price = item.usd ? Number(item.usd).toFixed(2) : 'N/A';
      const change = item.usd_24h_change ? Number(item.usd_24h_change).toFixed(2) : '0.00';
      const card = document.createElement('div');
      card.className = 'small-card';
      card.innerHTML = `<div style="font-weight:700">${id.toUpperCase()}</div><div style="font-weight:800;color:${colorFor(change)}">$${price}</div><div style="color:${colorFor(change)}">${change}%</div>`;
      cryptosEl.appendChild(card);
    });
  } catch(e){
    console.warn('loadCryptos', e);
    cryptosEl.innerHTML = '<div class="small-card">Failed to load</div>';
  }
}

// news
async function loadNews(){
  newsList.innerHTML = 'Loading...';
  try {
    const res = await fetch(`${API_BASE}/api/news?limit=6`);
    const j = await res.json();
    newsList.innerHTML = '';
    (j || []).slice(0,6).forEach(a => {
      const node = document.createElement('div');
      node.style.padding = '8px 0';
      node.style.borderBottom = '1px solid rgba(255,255,255,0.03)';
      node.innerHTML = `<a href="${a.url}" target="_blank" style="color:${'#00ff99'};text-decoration:none">${a.title}</a><div style="float:right;color:#95a3b3">${new Date(a.publishedDate||Date.now()).toLocaleTimeString()}</div>`;
      newsList.appendChild(node);
    });
  } catch(e){
    console.warn('loadNews', e);
    const fallback = ['USD gains ahead of Fed decision','EUR steady after ECB remarks','Oil rises on supply concerns','Gold edges up','BTC shows volatility'];
    newsList.innerHTML = fallback.map(n => `<div style="padding:8px 0;border-bottom:1px solid rgba(255,255,255,0.03)">${n}</div>`).join('');
  }
}

// perf chart
let perfChart = null;
async function loadPerf(){
  try {
    const res = await fetch(`${API_BASE}/api/perf`);
    const j = await res.json();
    const series = (j.series || []).map(s => s.nav);
    const labels = (j.series || []).map(s => s.date.slice(5));
    perfVal.textContent = ( (series[series.length - 1] / series[0] - 1) * 100 ).toFixed(2) + '%';

    if(perfChart) perfChart.destroy();
    perfChart = new Chart(perfCanvas, {
      type: 'line',
      data: { labels, datasets: [{ label: 'NAV', data: series, borderColor: '#00ff99', backgroundColor: 'rgba(0,255,153,0.06)', fill: true, tension:0.3 }] },
      options: { plugins:{legend:{display:false}}, scales:{x:{display:false}} }
    });
  } catch(e){
    console.warn('loadPerf', e);
  }
}

// TradingView embed
function loadTradingView(symbol) {
  const map = {
    EURUSD: 'FX:EURUSD', GBPUSD: 'FX:GBPUSD', USDJPY: 'FX:USDJPY',
    XAUUSD: 'OANDA:XAUUSD', BTCUSD: 'COINBASE:BTCUSD'
  };
  const widgetSymbol = map[symbol] || ('FX:' + symbol);
  const cont = document.getElementById('tv-chart');
  cont.innerHTML = '';
  new TradingView.widget({
    "width": "100%",
    "height": 320,
    "symbol": widgetSymbol,
    "interval": "60",
    "timezone": "Etc/UTC",
    "theme": "dark",
    "style": "1",
    "locale": "en",
    "enable_publishing": false,
    "container_id": "tv-chart"
  });
}

// boot sequence
async function boot(){
  await Promise.all([loadForex(), loadCommodities(), loadCryptos(), loadNews(), loadPerf()]);
  loadTradingView(document.getElementById('chartSymbol').value);
  document.getElementById('loadTv').addEventListener('click', () => {
    loadTradingView(document.getElementById('chartSymbol').value);
  });
  // intervals
  setInterval(loadForex, 15000);
  setInterval(loadCommodities, 30000);
  setInterval(loadCryptos, 15000);
  setInterval(loadNews, 60000);
  setInterval(loadPerf, 60000);
}

document.getElementById('year') && (document.getElementById('year').textContent = new Date().getFullYear());
boot();
