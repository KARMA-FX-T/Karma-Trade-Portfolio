# Quick Setup Guide - Real-Time News & Features

## ⚡ 5-Minute Setup

### 1. Get NewsAPI Key (2 minutes)

```
1. Go to https://newsapi.org
2. Click "Get API Key"
3. Sign up (free tier available)
4. Copy your API key
```

### 2. Add API Key to index.html (1 minute)

Open `index.html` and find line ~410:

```javascript
const NEWS_API_KEY = 'YOUR_NEWSAPI_KEY_HERE';
```

Replace with your actual key:

```javascript
const NEWS_API_KEY = 'a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p';
```

### 3. Test It (2 minutes)

1. Open `index.html` in browser
2. Check "Market News" section
3. Should show real-time articles
4. Check browser console (F12) for any errors

---

## 🚀 Features Ready to Use

### Create Portfolio
```
Click: "Create Portfolio" button
Enter: Portfolio name (e.g., "Growth Fund 2025")
Result: Portfolio saved locally
```

### Download Report
```
Click: "Download Report" button
Result: CSV file downloads with all portfolio data
```

### Contact Sales
```
Click: "Contact Sales" button
Enter: Name, Email, Company, Phone
Result: Inquiry saved + sent to backend (if API_BASE set)
```

---

## 📋 Verification Checklist

- [ ] NewsAPI key added to code
- [ ] Market news displays real articles
- [ ] "Create Portfolio" button works
- [ ] CSV report downloads successfully
- [ ] Contact form submits without errors
- [ ] No red errors in browser console (F12)

---

## 🔧 Production Setup

### Set Backend API Host

If you have a backend server:

```javascript
// In index.html, line ~410, change:
const API_BASE = ''; 

// To your production URL:
const API_BASE = 'https://api.karmatrade.com';
```

### Create Backend Endpoints

Implement these routes on your server:

```javascript
POST /api/contact
{
  "name": "John Doe",
  "email": "john@example.com",
  "company": "ABC Trading",
  "phone": "+1234567890",
  "message": "I'm interested in your platform",
  "timestamp": "2025-11-21T02:37:02.000Z"
}

Response: { "success": true }
```

---

## 📊 Monitor Data

### Check News Updates
Open browser console (F12) and look for:
```
[NEWS] Loaded 6 articles from NewsAPI
[NEWS] News loaded from backend proxy
[NEWS] Using fallback news data
```

### View Portfolios
In browser console:
```javascript
JSON.parse(localStorage.getItem('portfolios'))
```

### View Contact Inquiries
In browser console:
```javascript
JSON.parse(localStorage.getItem('contactSubmissions'))
JSON.parse(localStorage.getItem('salesInquiries'))
```

---

## ⚠️ Important Notes

1. **API Rate Limits**: NewsAPI free tier = 100 requests/day
2. **LocalStorage**: Data saved locally, NOT backed up
3. **API Key Security**: Keep out of public repositories
4. **Browser Support**: Works on Chrome, Firefox, Safari, Edge

---

## 🆘 Common Issues

### "Loading news..." doesn't stop
→ Check API key is valid at https://newsapi.org/account

### News always empty
→ Check browser console for errors (F12)
→ Verify API key and network connection

### Portfolios don't save
→ Check if localStorage is enabled
→ Try in different browser
→ Clear cache and reload page

### Contact form not working
→ Check email format validation
→ Verify API_BASE if using backend
→ Check browser console for errors

---

## 📞 Support

Need help?

1. Check `REALTIME_NEWS_AND_FEATURES.md` for full documentation
2. Search browser console errors
3. Review code comments in `index.html`
4. Verify all configuration values are correct

---

**Ready to go!** 🎉

Your KARMA FX-T platform now has:
✅ Real-time market news  
✅ Portfolio management  
✅ Report generation  
✅ Sales inquiry system
