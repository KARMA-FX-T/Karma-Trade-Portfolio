// /api/metals.js
import fetch from 'node-fetch';

export default async function handler(req, res) {
  const key = process.env.METAL_API_KEY;
  try {
    const r = await fetch(`https://api.metalpriceapi.com/v1/latest?api_key=${key}&base=USD&currencies=XAU,XAG`);
    const j = await r.json();
    res.status(200).json(j);
  } catch (err) {
    console.error('Metals error', err);
    res.status(200).json({
      rates: { XAU: 1/1920, XAG: 1/23 },
      base: 'USD'
    });
  }
}
