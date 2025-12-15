// /api/perf.js
export default async function handler(req, res) {
  const today = new Date();
  const series = [];
  let nav = 100;
  for (let i = 30; i >= 0; i--) {
    const d = new Date(today.getTime() - i * 86400000);
    nav *= 1 + (Math.random() - 0.45) * 0.02;
    series.push({ date: d.toISOString().slice(0, 10), nav: +nav.toFixed(2) });
  }
  res.status(200).json({ series });
}
