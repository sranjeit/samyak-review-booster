# Samyak Review Booster 🌟

A mobile-first web application to boost positive Google and Justdial reviews while collecting negative feedback privately for improvement.

## 🎯 Features

- **Smart Rating System**: Routes 4-5 star reviews to public platforms, 1-3 star reviews to private feedback
- **AI-Powered Review Generation**: Uses Google Gemini API (optional) or template-based generation
- **Multiple Platform Support**: Redirects to Google Reviews (70%) or Justdial (30%)
- **Private Feedback Collection**: Negative reviews saved privately in Google Sheets
- **Admin Dashboard**: Real-time analytics with charts and export functionality
- **Mobile-First Design**: Optimized for smartphones and tablets
- **Rate Limiting**: Prevents spam submissions
- **Offline Support**: Basic offline functionality with service worker

## 📋 Prerequisites

1. **Google Account** (for Google Sheets and Apps Script)
2. **GitHub Account** (for hosting on GitHub Pages)
3. **Google Gemini API Key** (optional - free tier available)

## 🚀 Quick Setup Guide

### Step 1: Create Google Sheet

1. Go to [Google Sheets](https://sheets.google.com)
2. Create a new blank spreadsheet
3. Name it "Samyak Review Data" or any name you prefer
4. Keep this tab open - you'll need it in Step 2

### Step 2: Deploy Google Apps Script Backend

1. In your Google Sheet, click **Extensions → Apps Script**
2. Delete any existing code
3. Copy all code from `apps-script/Code.gs` file
4. Paste it into the Apps Script editor
5. Click **Save** (💾 icon) and name your project "Samyak Review API"
6. Click **Run → Run function → initializeSpreadsheet**
   - First time: Click "Review permissions" → Choose your account → Click "Advanced" → "Go to (project name)" → "Allow"
   - This creates the proper sheet structure
7. Click **Deploy → New deployment**
8. Click the gear icon ⚙️ → Select **Web app**
9. Configure:
   - **Description**: "Samyak Review Backend"
   - **Execute as**: Me (your email)
   - **Who has access**: Anyone
10. Click **Deploy**
11. **IMPORTANT**: Copy the Web App URL (it looks like: `https://script.google.com/macros/s/XXXXX/exec`)
12. Click **Done**

### Step 3: Get Google Gemini API Key (Optional but Recommended)

1. Go to [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Click **Create API Key**
3. Select your Google Cloud project (or create new)
4. Copy the API key (starts with `AIza...`)
5. **Keep this key secret!**

### Step 4: Get Your Review URLs

#### Google Review URL:
1. Open [Google Maps](https://maps.google.com)
2. Search for "Samyak Computer Classes Sambalpur"
3. Click on your business listing
4. Scroll down and click **"Write a review"**
5. Copy the URL from your browser
6. The URL should look like: `https://search.google.com/local/writereview?placeid=XXXXX`

#### Justdial Review URL:
1. Go to [Justdial](https://www.justdial.com)
2. Search for your business
3. Find the "Rate and Review" link on your business page
4. Copy that URL

### Step 5: Configure the App

1. Open `js/config.js` in your text editor
2. Replace the following values:

```javascript
APPS_SCRIPT_URL: 'YOUR_WEB_APP_URL_FROM_STEP_2',
GEMINI_API_KEY: 'YOUR_GEMINI_API_KEY_FROM_STEP_3', // Optional
GOOGLE_REVIEW_URL: 'YOUR_GOOGLE_REVIEW_URL_FROM_STEP_4',
JUSTDIAL_REVIEW_URL: 'YOUR_JUSTDIAL_REVIEW_URL_FROM_STEP_4',
```

3. (Optional) To enable AI-powered reviews, also set:
```javascript
FEATURES: {
    useGeminiAI: true,  // Change from false to true
    ...
}
```

### Step 6: Deploy to GitHub Pages

1. Create a new GitHub repository:
   - Go to [GitHub](https://github.com/new)
   - Name it: `samyak-review-booster`
   - Keep it Public
   - Don't initialize with README
   - Click **Create repository**

2. Upload your files:
   - Click **uploading an existing file**
   - Drag and drop ALL files from your project folder
   - Click **Commit changes**

3. Enable GitHub Pages:
   - Go to repository **Settings**
   - Click **Pages** in left sidebar
   - Under "Source", select **main** branch
   - Click **Save**
   - Wait 2-3 minutes for deployment
   - Your site URL will be: `https://YOUR_USERNAME.github.io/samyak-review-booster/`

### Step 7: Generate QR Code

1. Go to [QR Code Generator](https://www.qr-code-generator.com/)
2. Paste your GitHub Pages URL
3. Customize design (optional):
   - Add logo (Samyak logo)
   - Change colors to match branding
4. Download high-resolution PNG
5. Print and display at your institute

## 🔐 Admin Access

### Default Login
- **URL**: `https://YOUR_USERNAME.github.io/samyak-review-booster/admin.html`
- **Password**: `admin123`

### Change Admin Password

**Method 1: Generate New Hash (Recommended)**
1. Go to [SHA-256 Hash Generator](https://emn178.github.io/online-tools/sha256.html)
2. Enter your new password
3. Copy the hash
4. Update `ADMIN_PASSWORD_HASH` in `js/config.js`
5. Update the same hash in your Google Sheet's "Settings" tab

**Method 2: Update in Google Sheets**
1. Open your Google Sheet
2. Go to "Settings" tab
3. Find row with `adminPasswordHash`
4. Replace the value with new hash from Method 1

## 📊 Viewing Analytics

1. Open admin dashboard: `your-site-url/admin.html`
2. Login with admin password
3. View:
   - Total submissions and average rating
   - Positive vs negative distribution
   - Daily trends chart
   - Top strengths and complaints
   - Full submission table with filters
   - Export to CSV functionality

## 🎨 Customization

### Change Colors
Edit `css/styles.css` - Update CSS variables at the top:
```css
:root {
    --primary-color: #2563eb;  /* Main blue */
    --primary-dark: #1e40af;   /* Dark blue */
    --primary-light: #3b82f6;  /* Light blue */
}
```

### Modify Strengths/Weaknesses
Edit `index.html` - Find the chip sections and modify:
```html
<button class="chip" data-strength="Your Custom Strength">
    <span class="chip-icon">📚</span>
    Your Custom Strength
</button>
```

### Change Business Details
Edit `js/config.js`:
```javascript
BUSINESS: {
    name: 'Your Institute Name',
    location: 'Your City',
    phone: '+91 XXXXXXXXXX'
}
```

## 🐛 Troubleshooting

### Reviews Not Saving
- Check if Apps Script URL is correct in `config.js`
- Verify Apps Script deployment is set to "Anyone" access
- Check browser console (F12) for errors
- Test the Apps Script URL directly in browser

### AI Review Generation Not Working
- Verify Gemini API key is correct
- Check if `useGeminiAI` is set to `true`
- The app will automatically fallback to templates if AI fails
- Check API quota at [Google AI Studio](https://makersuite.google.com/app/apikey)

### Admin Login Not Working
- Default password is `admin123`
- Clear browser cache and cookies
- Verify password hash matches in both `config.js` and Google Sheet
- Use browser incognito mode to test

### QR Code Not Working
- Ensure GitHub Pages is enabled and deployed
- Check that the URL is correct (should be https://)
- Test URL in browser first before generating QR code
- Wait 5-10 minutes after first deployment

### Redirect Not Working
- Verify Google Review URL and Justdial URL are correct
- Test URLs manually in browser
- Some browsers block popups - allow popups for your site
- Check if URLs contain `REPLACE_WITH` placeholder

## 📱 Testing

### On Mobile Device
1. Open your GitHub Pages URL on your phone
2. Test all rating options (1-5 stars)
3. Submit a 5-star review and verify redirect
4. Submit a 2-star review and verify private feedback
5. Check if data appears in Google Sheet

### Rate Limiting Test
1. Submit a review
2. Try to submit another immediately
3. Should show "wait X minutes" message

### Admin Dashboard Test
1. Open `your-site-url/admin.html`
2. Login with admin password
3. Verify all charts display data
4. Test CSV export functionality
5. Test filters on review table

## 🔒 Security Notes

1. **Never commit API keys** to public GitHub repositories
2. Admin password hash should be changed from default
3. Google Sheet remains private - only accessible through Apps Script
4. Rate limiting prevents spam submissions
5. Input sanitization prevents malicious data

## 📈 Analytics Metrics

The dashboard shows:
- Total submissions count
- Average rating (1-5 stars)
- Positive vs negative review split
- Redirect conversion rate
- Daily submission trends (7 days)
- Top mentioned strengths
- Top mentioned improvement areas
- Full data export capability

## 🆘 Support

### Common Issues

**"Apps Script URL not configured"**
- You haven't deployed the Google Apps Script yet
- Follow Step 2 completely

**"Gemini API quota exceeded"**
- Free tier has limits (60 requests/minute)
- App automatically falls back to templates
- Consider upgrading API plan or keeping AI disabled

**"Reviews not appearing in dashboard"**
- Check Google Sheet for data
- Verify Apps Script permissions
- Clear browser cache
- Check browser console for errors

### Contact

For issues specific to Samyak Computer Classes:
- Phone: +91 74138 08666

## 📄 License

This project is open source and available for use by educational institutions.

## 🎯 Future Enhancements

Potential improvements you can add:
- WhatsApp integration for notifications
- Email notifications for new reviews
- Multi-language support
- SMS reminders for feedback
- Custom branding per branch/location
- Integration with social media platforms
- Sentiment analysis on feedback
- Automated response templates

## ✅ Checklist

Before going live, ensure:
- [ ] Google Apps Script deployed and URL updated
- [ ] Google Review URL tested and working
- [ ] Justdial URL tested and working  
- [ ] Admin password changed from default
- [ ] QR code generated and printed
- [ ] Test submission completed successfully
- [ ] Admin dashboard accessible
- [ ] Mobile responsiveness verified
- [ ] All URLs using HTTPS

---

**Built with ❤️ for Samyak Computer Classes, Sambalpur**

**Made by:** [Your Name]  
**Version:** 1.0.0  
**Last Updated:** May 2024
