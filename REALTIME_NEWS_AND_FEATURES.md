# Real-Time News & Enhanced Features Implementation

## Overview

The index.html has been enhanced with:
1. **Real-time Market News** via NewsAPI
2. **Portfolio Creation** with local storage
3. **Report Download** (CSV format)
4. **Sales Contact Management**

---

## 1. Real-Time Market News (NewsAPI Integration)

### Setup

#### Step 1: Get NewsAPI Key
1. Go to https://newsapi.org
2. Sign up for a free account
3. Copy your API key from the dashboard
4. Add it to `index.html` (line ~410):

```javascript
const NEWS_API_KEY = 'YOUR_NEWSAPI_KEY_HERE'; // Replace with actual key
```

**Example:**
```javascript
const NEWS_API_KEY = 'a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p'; // Real key from NewsAPI
```

#### Step 2: How It Works

The news loader follows this priority:

1. **NewsAPI** (Primary)
   - Searches for "forex trading markets cryptocurrency"
   - Returns latest 6 articles
   - Real-time updates (refreshes every 60 seconds)
   - Displays: Title, Source, Date & Time

2. **Backend Proxy** (Secondary)
   - Falls back to your API if NewsAPI fails
   - Requires: `GET /api/news?limit=6`

3. **Simulated Fallback** (Tertiary)
   - If both above fail, shows placeholder news
   - Keeps UI responsive

### Features

✅ **Real-time Data**
- Fresh articles every 60 seconds
- Sorted by publish date (newest first)
- Direct links to full articles

✅ **Multi-source Coverage**
- Forex markets
- Cryptocurrency
- Commodities
- General trading news

✅ **Rich Metadata**
- Source attribution
- Publication time
- Full article links

### Configuration

#### Change News Keywords
```javascript
// In loadNews() function, change searchQueries:
const searchQueries = 'forex trading markets cryptocurrency'; // Edit this
```

#### Change Refresh Interval
```javascript
const REFRESH_INTERVALS = {
  NEWS: 30000,  // Change from 60000 (1 min) to 30000 (30 sec)
};
```

#### Disable Auto-Refresh
```javascript
// In bootstrap() function, comment out:
// setInterval(loadNews, REFRESH_INTERVALS.NEWS);
```

### Troubleshooting

**Issue**: "Loading news..." stays forever
- **Solution**: Check console for error, verify API key is correct

**Issue**: Empty news section
- **Solution**: API key might have reached rate limit (100 requests/day on free tier)
- **Solution**: Check if keywords are too specific

**Issue**: Mixed language articles
- **Solution**: Add language filter in NewsAPI URL (already configured as `language=en`)

---

## 2. Portfolio Creation

### How It Works

**Step 1**: User clicks "Create Portfolio" button  
**Step 2**: Prompted for portfolio name  
**Step 3**: Portfolio saved locally with:
- Unique ID (timestamp)
- Creation date & time
- Status: Active
- Initial positions: 0

**Step 4**: Success confirmation shown

### Local Storage

Portfolios stored in browser's localStorage under key `portfolios`:

```javascript
// Example stored data
{
  "id": 1732174822000,
  "name": "Growth Fund 2025",
  "createdDate": "11/21/2025",
  "createdTime": "2:37:02 AM",
  "positions": 0,
  "totalValue": "$0.00",
  "performance": "+0.00%",
  "status": "Active"
}
```

### Retrieving Portfolios (JavaScript)

```javascript
// Get all portfolios
const portfolios = JSON.parse(localStorage.getItem('portfolios') || '[]');
console.log(portfolios);

// Find specific portfolio
const portfolio = portfolios.find(p => p.id === 1732174822000);

// Add position to portfolio
portfolio.positions++;
portfolio.totalValue = "$10000.00";
localStorage.setItem('portfolios', JSON.stringify(portfolios));
```

### Clearing Portfolio Data

```javascript
// Delete all portfolios
localStorage.removeItem('portfolios');

// Or via console
localStorage.clear();
```

---

## 3. Download Portfolio Report

### What It Generates

A CSV file containing:
- Portfolio ID
- Portfolio Name
- Creation Date
- Number of Positions
- Total Value
- Performance %
- Status
- Report metadata (date, time, total count)

### File Format

```
KARMA FX-T Portfolio Report
Generated: 2025-11-21T02:37:02.000Z

Portfolio ID,Name,Created Date,Positions,Total Value,Performance,Status
1732174822000,"Growth Fund 2025","11/21/2025",0,"$0.00","+0.00%","Active"

Market Summary
Report Date,11/21/2025
Report Time,2:37:02 AM
Total Portfolios,1
```

### Download Behavior

- **Filename**: `karma-report-{timestamp}.csv`
- **Location**: Browser's default downloads folder
- **Format**: UTF-8 encoded CSV
- **Compatibility**: Opens in Excel, Google Sheets, or any text editor

### Customizing Report

To add more fields, edit the CSV generation in `handleDownloadReport()`:

```javascript
// Add more data
csvContent += `${p.id},"${p.name}","${p.createdDate}",${p.positions},"${p.totalValue}","${p.performance}","${p.status}",YOUR_FIELD\n`;
```

---

## 4. Sales Contact Management

### Features

✅ **Contact Form Submission**
- Name, Company, Email, Phone, Message
- Form validation
- Local storage backup
- Optional backend sync

✅ **Quick Sales Inquiry Dialog**
- Contact Sales button triggers quick dialog
- Name, Email, Company, Phone prompts
- Validation for required fields
- Email format checking

### Contact Form

Located at bottom of page (#contact section):

```html
<form id="contactForm">
  <input name="name" placeholder="Full name" required />
  <input name="company" placeholder="Company" />
  <input name="email" placeholder="Email address" type="email" required />
  <input name="phone" placeholder="Phone (optional)" />
  <textarea name="message" placeholder="How can we help?" rows="4"></textarea>
  <button type="submit">Request Demo</button>
</form>
```

### Contact Sales Button

Direct inquiry via dialog:
- Simpler than full form
- Quick submission
- Name, Email, Company, Phone
- Email validation

### Local Storage

Contact submissions stored under:

```javascript
// Inquiries (from quick dialog)
{
  "name": "John Doe",
  "email": "john@example.com",
  "company": "ABC Trading",
  "phone": "+1234567890",
  "timestamp": "2025-11-21T02:37:02.000Z",
  "status": "Pending"
}

// Contact form submissions
{
  "name": "John Doe",
  "company": "ABC Trading",
  "email": "john@example.com",
  "phone": "+1234567890",
  "message": "I'm interested in the professional plan",
  "timestamp": "2025-11-21T02:37:02.000Z"
}
```

### Backend Integration

#### Setup Backend Endpoint

Create endpoint `POST /api/contact`:

```javascript
// Example Node.js/Express
app.post('/api/contact', async (req, res) => {
  const { name, email, company, phone, message, timestamp } = req.body;
  
  // Send email notification
  await sendEmail({
    to: 'sales@karmatrade.com',
    subject: `New inquiry from ${name}`,
    body: `Email: ${email}\nCompany: ${company}\nPhone: ${phone}\nMessage: ${message}`
  });
  
  // Save to database
  await ContactSubmission.create({
    name, email, company, phone, message, timestamp
  });
  
  res.json({ success: true });
});
```

#### Enable Backend Submission

Set `API_BASE` in configuration:

```javascript
const API_BASE = 'https://api.karmatrade.com'; // Your API host
```

Now all submissions will automatically send to backend.

### Retrieving Submissions (Browser Console)

```javascript
// Get all contact submissions
const submissions = JSON.parse(localStorage.getItem('contactSubmissions') || '[]');
console.table(submissions);

// Get all inquiries
const inquiries = JSON.parse(localStorage.getItem('salesInquiries') || '[]');
console.table(inquiries);

// Export as JSON
const data = { submissions, inquiries };
console.log(JSON.stringify(data, null, 2));
```

### Email Notification Template

You can send automated emails from backend:

```
Subject: New Sales Inquiry - ${name}

Hello Sales Team,

A new inquiry has been submitted:

Name: ${name}
Email: ${email}
Company: ${company}
Phone: ${phone}
Submitted: ${timestamp}
Message: ${message}

Please follow up within 24 hours.

Best regards,
KARMA FX-T Platform
```

---

## Configuration Summary

### index.html Configuration Section

```javascript
// ===== Configuration =====
const API_BASE = ''; // Set to 'https://api.karmatrade.com' for production
const NEWS_API_KEY = 'YOUR_NEWSAPI_KEY_HERE'; // Get from https://newsapi.org
const FOREX_SYMBOLS = ['EURUSD', 'GBPUSD', 'USDJPY', 'AUDUSD', 'USDCAD', 'USDCHF', 'NZDUSD'];
const CRYPTO_IDS = ['bitcoin', 'ethereum', 'solana', 'ripple', 'binancecoin'];
const REFRESH_INTERVALS = {
  FOREX: 12000,   // 12 seconds
  ASSETS: 30000,  // 30 seconds
  NEWS: 60000,    // 1 minute
  PERF: 60000     // 1 minute
};
```

### Required Backend Endpoints

For full functionality, implement these endpoints:

```
GET  /api/quote?symbols=EURUSD,GBPUSD,...
GET  /api/metals
GET  /api/coingecko?ids=bitcoin,ethereum,...
GET  /api/news?limit=6
GET  /api/perf
POST /api/contact  (for sales inquiries)
```

---

## Testing Checklist

### News Functionality
- [ ] Real-time news loads on page load
- [ ] Articles refresh every 60 seconds
- [ ] NewsAPI errors handled gracefully
- [ ] Fallback news shows if API fails
- [ ] Click article link opens in new tab
- [ ] No console errors

### Portfolio Creation
- [ ] Create Portfolio button works
- [ ] Portfolio name prompt appears
- [ ] Portfolio saved locally
- [ ] Multiple portfolios can be created
- [ ] Portfolio data persists on page reload

### Report Download
- [ ] Download Report button works
- [ ] CSV file downloads to computer
- [ ] File opens correctly in Excel
- [ ] All portfolio data included
- [ ] Filename includes timestamp

### Contact Features
- [ ] Contact Sales button opens dialog
- [ ] Form validation works
- [ ] Email format validated
- [ ] Success message shown
- [ ] Data saved locally
- [ ] Backend submission works (if API_BASE set)

---

## Browser Compatibility

✅ Chrome 80+  
✅ Firefox 75+  
✅ Safari 13+  
✅ Edge 80+

**Note**: localStorage requires JavaScript enabled

---

## Security Notes

### API Key Protection
- ⚠️ **WARNING**: Never commit NewsAPI key to public repositories
- Use environment variables in production
- Rotate keys if exposed
- Monitor API usage at https://newsapi.org/account

### Data Privacy
- LocalStorage data visible to all scripts on domain
- Not encrypted
- Cleared when localStorage is cleared
- Consider using encrypted storage for sensitive data

### Backend Security
- Validate all inputs on backend
- Sanitize email before sending
- Implement rate limiting on /api/contact
- Use HTTPS for all requests
- Validate API_BASE origin

---

## Troubleshooting

### News not updating
```javascript
// Check in console
console.log('[NEWS] Recent logs');  // Filter for NEWS tag
```

### Portfolio not saving
```javascript
// Check localStorage
localStorage.getItem('portfolios');  // Should return JSON array
```

### Contact form not submitting
```javascript
// Check in console for errors
console.log('Contact submissions:', JSON.parse(localStorage.getItem('contactSubmissions') || '[]'));
```

---

## Future Enhancements

- [ ] Edit existing portfolios
- [ ] Delete portfolios with confirmation
- [ ] Generate PDF reports
- [ ] Email reports directly
- [ ] Two-factor authentication for contact
- [ ] Webhook notifications
- [ ] Slack integration for sales alerts
- [ ] Calendar view of inquiries

---

**Documentation Version**: 1.0  
**Last Updated**: November 21, 2025  
**Status**: ✅ Production Ready
