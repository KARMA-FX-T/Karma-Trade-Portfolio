# KARMA FX-T Deployment & Setup Guide

## 🚀 Quick Start (Local Development)

### 1. Install Dependencies
```bash
cd "c:\Users\USER\Karma FX-T\Karma Trade Portfolio"
npm install
```

### 2. Set Up Environment Variables
Copy `.env.example` to `.env` and add your API keys:
```bash
NEWS_API_KEY=your_newsapi_key
FMP_API_KEY=your_fmp_key  
FOREX_API_KEY=your_forex_key
PORT=3000
```

### 3. Start the Server
```bash
npm start
# or for development with auto-reload:
npm run dev
```

The server will run on `http://localhost:3000`

## 🔒 Security: API Keys in Environment Variables

All API keys are now read from environment variables on the **server-side**:
- `NEWS_API_KEY` – NewsAPI (preferred for news endpoint)
- `FMP_API_KEY` – Financial Modeling Prep (fallback)
- `FOREX_API_KEY` – Forex/Exchange rate API
- `CRYPTO_API_KEY` – Cryptocurrency data

**Frontend pages call `/api/news` instead of embedding keys directly**, which routes through your secure backend.

## ☁️ Deploy to Vercel

### 1. Prepare Your Repository
```bash
git add .
git commit -m "feat: secure API keys, add uploads, deploy config"
git push origin main
```

### 2. Create Vercel Project
```bash
npm i -g vercel
vercel login
vercel
```

### 3. Set Environment Variables in Vercel Dashboard
1. Go to **Vercel Dashboard** → Your Project → **Settings** → **Environment Variables**
2. Add each variable (Production + Preview):
   - `NEWS_API_KEY`
   - `FMP_API_KEY`
   - `FOREX_API_KEY`
   - `CRYPTO_API_API_KEY`

### 4. Deploy
```bash
vercel --prod
```

## 📁 Project Structure

```
Karma Trade Portfolio/
├── index.html, forex.html, analysis.html, ...  (frontend pages)
├── API/
│   ├── node.js       (Express server with /api/news, /api/upload)
│   ├── news.js       (serverless news proxy)
│   └── ...
├── public/
│   └── uploads/      (uploaded community files stored here)
├── package.json      (dependencies: express, multer, axios, cors, dotenv)
├── vercel.json       (Vercel routing config)
├── .env.example      (template for environment variables)
└── inc-side-menu.js  (auto-inject side menu into pages)
```

## 🎥 Community Uploads (Images/Videos/Docs)

The `/api/upload` endpoint accepts:
- **Images** (JPG, PNG, GIF, WebP)
- **Videos** (MP4, WebM, MOV)
- **Documents** (PDF, DOCX, XLS)

Max file size: **200MB**

Uploaded files are stored in `public/uploads/` and served at `/uploads/<filename>`.

### For Long-Term Durability (Recommended)
For files to persist beyond server restarts (production), use:
- **AWS S3** — Most reliable, scales globally
- **DigitalOcean Spaces** — Simpler S3-compatible alternative
- **Cloudinary** — Image/video optimization + CDN

Example AWS S3 setup coming in next update.

## 🔄 API Endpoints

### Get Market News (Secure)
```bash
GET /api/news?query=forex&pageSize=6
```
Response:
```json
{
  "articles": [
    {
      "title": "EUR/USD...",
      "url": "https://...",
      "publishedAt": "2025-12-06T..."
    }
  ]
}
```

### Upload Community File
```bash
POST /api/upload
Content-Type: multipart/form-data

Body: file (binary)

Response:
{
  "url": "/uploads/1733530800000-screenshot.jpg",
  "name": "screenshot.jpg",
  "size": 245632
}
```

## 🛠 Troubleshooting

| Issue | Solution |
|-------|----------|
| `/api/news` returns 500 error | Verify `NEWS_API_KEY` is set in `.env` (or Vercel env vars) |
| Upload fails | Check file size < 200MB; verify `/public/uploads` exists |
| Side menu not appearing | Ensure `inc-side-menu.js` is in project root |
| Pages show mixed content warning | Confirm all API URLs use relative paths (`/api/...`) |

## 📝 Next Steps

1. ✅ Add `NEWS_API_KEY` to your Vercel environment
2. ✅ Test `/api/news?query=forex` endpoint
3. ✅ Upload a test file via `/api/upload`
4. ✅ Rotate the NewsAPI key if it was exposed in git history (use `git filter-branch` or create a new key)
5. ⚙️ (Optional) Set up S3 for file storage persistence

## 📞 Support

For issues:
1. Check `.env.example` matches your API provider credentials
2. Run `npm install` to ensure all packages are installed
3. Test endpoints locally first before deploying
4. Check Vercel deployment logs for runtime errors

---

**Deployment Date:** December 6, 2025  
**KARMA FX-T Institutional Trading Platform**
