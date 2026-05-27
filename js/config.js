// Configuration for Samyak Review Booster
const CONFIG = {
    // Google Apps Script Web App URL
    APPS_SCRIPT_URL: localStorage.getItem('appsScriptUrl') || 'https://script.google.com/macros/s/AKfycbyzPHbAls5UfqDiLfrrkn8rmfuVJDRa1QGiiUI5xvNEI62ltpJTUs53WR1Yi7wKghSW/exec',

    // Google Gemini API Key (Optional - will fallback to templates if not set)
    // Get free key from: https://makersuite.google.com/app/apikey
    GEMINI_API_KEY: localStorage.getItem('geminiApiKey') || '', // Safe from leakage, configured in admin settings

    // Review Platform URLs
    GOOGLE_REVIEW_URL: localStorage.getItem('googleReviewUrl') || 'https://search.google.com/local/writereview?placeid=ChIJ8X6bKuMXIToRa-G5l9Wy1gg',
    JUSTDIAL_REVIEW_URL: localStorage.getItem('justdialReviewUrl') || 'https://www.justdial.com/Sambalpur/Samyak-Computer-Classes-150-Plus-Branches-Worldwide-Church-And-Gm-University-Sakhipada/9999PX663-X663-260420142233-I1I2_BZDET/writereview?city=Sambalpur&area=Sakhipada&fid=1669890170160219&prevRating=5&company_name=Samyak+Computer+Classes+-+150+Plus+Branches+Worldwide&nav=1&tapToRate=1',

    // Redirect probabilities (must sum to 100)
    REDIRECT_PROBABILITIES: {
        google: 70,
        justdial: 30
    },

    // Admin password hash (SHA-256)
    // Default password: "admin123" 
    // Change this after first setup!
    // To generate new hash, use: https://emn178.github.io/online-tools/sha256.html
    ADMIN_PASSWORD_HASH: '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9',

    // Rate limiting settings
    RATE_LIMIT: {
        enabled: true,
        minIntervalMinutes: 60 // Minimum 60 minutes between submissions from same device
    },

    // Feature flags
    FEATURES: {
        useGeminiAI: true, // Set to true to enable Gemini API (requires API key)
        enableAnalytics: true,
        enableOfflineMode: true
    },

    // Business details
    BUSINESS: {
        name: 'Samyak Computer Classes',
        location: 'Sambalpur',
        phone: '+91 74138 08666'
    }
};

// Device ID generation for anonymous tracking
function getDeviceId() {
    let deviceId = localStorage.getItem('deviceId');
    if (!deviceId) {
        deviceId = 'device_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
        localStorage.setItem('deviceId', deviceId);
    }
    return deviceId;
}

// Check if user can submit (rate limiting)
function canSubmit() {
    if (!CONFIG.RATE_LIMIT.enabled) return true;

    const lastSubmission = localStorage.getItem('lastSubmission');
    if (!lastSubmission) return true;

    const timeSinceLastSubmission = Date.now() - parseInt(lastSubmission);
    const minInterval = CONFIG.RATE_LIMIT.minIntervalMinutes * 60 * 1000;

    return timeSinceLastSubmission >= minInterval;
}

// Record submission timestamp
function recordSubmission() {
    localStorage.setItem('lastSubmission', Date.now().toString());
}

// Get time until next submission allowed
function getTimeUntilNextSubmission() {
    const lastSubmission = localStorage.getItem('lastSubmission');
    if (!lastSubmission) return 0;

    const timeSinceLastSubmission = Date.now() - parseInt(lastSubmission);
    const minInterval = CONFIG.RATE_LIMIT.minIntervalMinutes * 60 * 1000;
    const timeRemaining = minInterval - timeSinceLastSubmission;

    return Math.max(0, Math.ceil(timeRemaining / 60000)); // Return minutes
}

// Validate configuration on load
if (typeof window !== 'undefined') {
    window.addEventListener('DOMContentLoaded', () => {
        if (CONFIG.APPS_SCRIPT_URL.includes('REPLACE_WITH')) {
            console.error('⚠️ APPS_SCRIPT_URL not configured! Please update config.js with your Google Apps Script URL.');
            console.error('Current URL:', CONFIG.APPS_SCRIPT_URL);
        }
        if (CONFIG.GOOGLE_REVIEW_URL.includes('REPLACE_WITH')) {
            console.warn('⚠️ GOOGLE_REVIEW_URL not configured! Reviews will not redirect properly.');
        }
        if (CONFIG.JUSTDIAL_REVIEW_URL.includes('REPLACE_WITH')) {
            console.warn('⚠️ JUSTDIAL_REVIEW_URL not configured! Reviews will not redirect properly.');
        }
    });
}
