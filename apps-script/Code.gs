// Google Apps Script Backend for Samyak Review Booster
// Deploy this as a Web App with "Anyone" access

// Configuration
const SHEET_NAME = 'Reviews';
const SETTINGS_SHEET_NAME = 'Settings';

/**
 * Handle GET requests
 */
function doGet(e) {
  const action = e.parameter.action;
  
  try {
    if (action === 'getStats') {
      return getStats();
    } else if (action === 'getReviews') {
      return getReviews(e.parameter);
    } else if (action === 'getSettings') {
      return getSettings();
    } else {
      return createResponse(false, 'Invalid action');
    }
  } catch (error) {
    return createResponse(false, error.toString());
  }
}

/**
 * Handle POST requests
 */
function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    const action = data.action;
    
    if (action === 'saveReview') {
      return saveReview(data.data);
    } else if (action === 'verifyPassword') {
      return verifyPassword(data.passwordHash);
    } else if (action === 'saveSettings') {
      return saveSettings(data.settings, data.passwordHash);
    } else if (action === 'generateReviews') {
      return generateReviewsProxy(data.rating, data.strengths, data.businessName, data.businessLocation);
    } else {
      return createResponse(false, 'Invalid action');
    }
  } catch (error) {
    return createResponse(false, error.toString());
  }
}

/**
 * Save review to Google Sheet
 */
function saveReview(data) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName(SHEET_NAME);
    
    // Create sheet if it doesn't exist
    if (!sheet) {
      sheet = ss.insertSheet(SHEET_NAME);
      sheet.appendRow([
        'Timestamp',
        'Rating',
        'Type',
        'Strengths',
        'ImprovementAreas',
        'Comment',
        'GeneratedReview',
        'Copied',
        'Redirected',
        'RedirectDestination',
        'DeviceId',
        'UserAgent'
      ]);
    }
    
    // Append data
    sheet.appendRow([
      data.timestamp || new Date().toISOString(),
      data.rating || 0,
      data.type || '',
      Array.isArray(data.strengths) ? data.strengths.join(', ') : '',
      Array.isArray(data.improvementAreas) ? data.improvementAreas.join(', ') : '',
      data.comment || '',
      data.generatedReview || '',
      data.copied || false,
      data.redirected || false,
      data.redirectDestination || '',
      data.deviceId || '',
      data.userAgent || ''
    ]);
    
    return createResponse(true, 'Review saved successfully');
  } catch (error) {
    return createResponse(false, 'Error saving review: ' + error.toString());
  }
}

/**
 * Get statistics for dashboard
 */
function getStats() {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName(SHEET_NAME);
    
    if (!sheet) {
      return createResponse(true, null, { 
        total: 0,
        avgRating: 0,
        positive: 0,
        negative: 0,
        redirected: 0
      });
    }
    
    const data = sheet.getDataRange().getValues();
    const headers = data[0];
    const rows = data.slice(1);
    
    if (rows.length === 0) {
      return createResponse(true, null, {
        total: 0,
        avgRating: 0,
        positive: 0,
        negative: 0,
        redirected: 0
      });
    }
    
    // Calculate stats
    const ratingIndex = headers.indexOf('Rating');
    const typeIndex = headers.indexOf('Type');
    const redirectedIndex = headers.indexOf('Redirected');
    
    let totalRating = 0;
    let positiveCount = 0;
    let negativeCount = 0;
    let redirectedCount = 0;
    
    rows.forEach(row => {
      const rating = parseInt(row[ratingIndex]) || 0;
      totalRating += rating;
      
      if (row[typeIndex] === 'Positive') positiveCount++;
      else negativeCount++;
      
      if (row[redirectedIndex] === true || row[redirectedIndex] === 'TRUE') {
        redirectedCount++;
      }
    });
    
    const stats = {
      total: rows.length,
      avgRating: (totalRating / rows.length).toFixed(1),
      positive: positiveCount,
      negative: negativeCount,
      redirected: redirectedCount
    };
    
    return createResponse(true, 'Stats retrieved successfully', stats);
  } catch (error) {
    return createResponse(false, 'Error getting stats: ' + error.toString());
  }
}

/**
 * Get all reviews with optional filters
 */
function getReviews(filters) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName(SHEET_NAME);
    
    if (!sheet) {
      return createResponse(true, null, []);
    }
    
    const data = sheet.getDataRange().getValues();
    const headers = data[0];
    const rows = data.slice(1);
    
    // Convert to array of objects
    const reviews = rows.map(row => {
      const obj = {};
      headers.forEach((header, index) => {
        obj[header] = row[index];
      });
      return obj;
    });
    
    // Apply filters if provided
    let filtered = reviews;
    
    if (filters.type) {
      filtered = filtered.filter(r => r.Type === filters.type);
    }
    
    if (filters.rating) {
      filtered = filtered.filter(r => r.Rating === parseInt(filters.rating));
    }
    
    // Sort by timestamp descending
    filtered.sort((a, b) => {
      const dateA = new Date(a.Timestamp);
      const dateB = new Date(b.Timestamp);
      return dateB - dateA;
    });
    
    // Format response
    const formattedReviews = filtered.map(r => ({
      timestamp: r.Timestamp,
      rating: r.Rating,
      type: r.Type,
      strengths: r.Strengths ? r.Strengths.split(', ') : [],
      improvementAreas: r.ImprovementAreas ? r.ImprovementAreas.split(', ') : [],
      comment: r.Comment || '',
      generatedReview: r.GeneratedReview || '',
      copied: r.Copied,
      redirected: r.Redirected,
      redirectDestination: r.RedirectDestination || ''
    }));
    
    return createResponse(true, 'Reviews retrieved successfully', formattedReviews);
  } catch (error) {
    return createResponse(false, 'Error getting reviews: ' + error.toString());
  }
}

/**
 * Verify admin password
 */
function verifyPassword(passwordHash) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let settingsSheet = ss.getSheetByName(SETTINGS_SHEET_NAME);
    
    // Create settings sheet if doesn't exist
    if (!settingsSheet) {
      settingsSheet = ss.insertSheet(SETTINGS_SHEET_NAME);
      settingsSheet.appendRow(['Key', 'Value']);
      // Default password hash for "admin123"
      settingsSheet.appendRow(['adminPasswordHash', '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9']);
    }
    
    // Get stored password hash
    const data = settingsSheet.getDataRange().getValues();
    let storedHash = null;
    
    for (let i = 1; i < data.length; i++) {
      if (data[i][0] === 'adminPasswordHash') {
        storedHash = data[i][1];
        break;
      }
    }
    
    // If no hash found, use default
    if (!storedHash) {
      storedHash = '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9'; // admin123
    }
    
    const isValid = passwordHash === storedHash;
    return createResponse(isValid, isValid ? 'Password verified' : 'Invalid password');
  } catch (error) {
    return createResponse(false, 'Error verifying password: ' + error.toString());
  }
}

/**
 * Helper to get a setting value from Settings sheet
 */
function getSetting(key, defaultValue) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let settingsSheet = ss.getSheetByName(SETTINGS_SHEET_NAME);
    if (!settingsSheet) return defaultValue;
    
    const data = settingsSheet.getDataRange().getValues();
    for (let i = 1; i < data.length; i++) {
      if (data[i][0] === key) {
        return data[i][1];
      }
    }
  } catch (e) {
    Logger.log('Error reading setting ' + key + ': ' + e.toString());
  }
  return defaultValue;
}

/**
 * Get settings (excludes sensitive password hashes, but indicates if API key is set)
 */
function getSettings() {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const settingsSheet = ss.getSheetByName(SETTINGS_SHEET_NAME);
    
    const settings = {
      geminiApiKeySet: false,
      googleReviewUrl: '',
      justdialReviewUrl: ''
    };
    
    if (!settingsSheet) {
      return createResponse(true, 'Settings retrieved', settings);
    }
    
    const data = settingsSheet.getDataRange().getValues();
    for (let i = 1; i < data.length; i++) {
      const key = data[i][0];
      const val = data[i][1];
      
      if (key === 'geminiApiKey' && val) {
        settings.geminiApiKeySet = true;
      } else if (key === 'googleReviewUrl') {
        settings.googleReviewUrl = val;
      } else if (key === 'justdialReviewUrl') {
        settings.justdialReviewUrl = val;
      }
    }
    
    return createResponse(true, 'Settings retrieved', settings);
  } catch (error) {
    return createResponse(false, 'Error reading settings: ' + error.toString());
  }
}

/**
 * Save settings from admin panel
 */
function saveSettings(settings, passwordHash) {
  try {
    // Verify password directly by comparing hash (avoids getContentText issue)
    const storedHash = getSetting('adminPasswordHash', '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9');
    if (!passwordHash || passwordHash !== storedHash) {
      return createResponse(false, 'Unauthorized: Invalid admin password');
    }
    
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let settingsSheet = ss.getSheetByName(SETTINGS_SHEET_NAME);
    if (!settingsSheet) {
      settingsSheet = ss.insertSheet(SETTINGS_SHEET_NAME);
      settingsSheet.appendRow(['Key', 'Value']);
    }
    
    const data = settingsSheet.getDataRange().getValues();
    
    function setOrAppendSetting(key, val) {
      if (val === undefined || val === null) return;
      for (let i = 1; i < data.length; i++) {
        if (data[i][0] === key) {
          settingsSheet.getRange(i + 1, 2).setValue(val);
          return;
        }
      }
      settingsSheet.appendRow([key, val]);
    }
    
    if (settings.geminiApiKey !== undefined) {
      setOrAppendSetting('geminiApiKey', settings.geminiApiKey);
    }
    if (settings.googleReviewUrl !== undefined) {
      setOrAppendSetting('googleReviewUrl', settings.googleReviewUrl);
    }
    if (settings.justdialReviewUrl !== undefined) {
      setOrAppendSetting('justdialReviewUrl', settings.justdialReviewUrl);
    }
    
    return createResponse(true, 'Settings saved successfully');
  } catch (error) {
    return createResponse(false, 'Error saving settings: ' + error.toString());
  }
}

/**
 * Generate reviews using Gemini API via Apps Script (Server-side proxy)
 */
function generateReviewsProxy(rating, strengths, businessName, businessLocation) {
  try {
    const apiKey = getSetting('geminiApiKey', '');
    if (!apiKey) {
      return createResponse(false, 'Gemini API key is not configured in settings');
    }

    const bName = businessName || 'Samyak Computer Classes';
    const bLoc = businessLocation || 'Sambalpur';
    
    const strengthsText = (strengths && strengths.length > 0)
      ? 'focusing on: ' + strengths.join(', ')
      : '';

    const prompt = 'Generate exactly 3 short, natural Google review suggestions for ' + bName + ', ' + bLoc + '.\n\n' +
                   'Rating: ' + rating + '/5 stars\n' +
                   strengthsText + '\n\n' +
                   'Requirements:\n' +
                   '- Each review should be 40-80 words\n' +
                   '- Write in a natural, conversational tone as a real student\n' +
                   '- Include specific details about the coaching experience\n' +
                   '- Vary the writing style for each review\n' +
                   '- Sound genuine and authentic, not promotional\n' +
                   '- Include course-related details (computers, programming, practical training)\n' +
                   '- Mention the location (' + bLoc + ') naturally\n\n' +
                   'Format your response as exactly 3 reviews separated by "---" (three dashes on a new line).\n\n' +
                   'Example format:\n' +
                   'First review text here...\n' +
                   '---\n' +
                   'Second review text here...\n' +
                   '---\n' +
                   'Third review text here...';

    const url = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=' + apiKey;
    
    const payload = {
      contents: [{
        parts: [{ text: prompt }]
      }],
      generationConfig: {
        temperature: 0.9,
        maxOutputTokens: 800,
        topK: 40,
        topP: 0.95
      }
    };

    const options = {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify(payload),
      muteHttpExceptions: true
    };

    const response = UrlFetchApp.fetch(url, options);
    const responseCode = response.getResponseCode();
    const responseText = response.getContentText();

    if (responseCode !== 200) {
      Logger.log('Gemini API Error: ' + responseText);
      return createResponse(false, 'Gemini API returned error code ' + responseCode, { response: responseText });
    }

    const data = JSON.parse(responseText);
    if (!data.candidates || !data.candidates[0] || !data.candidates[0].content) {
      return createResponse(false, 'Invalid Gemini API response structure');
    }

    const text = data.candidates[0].content.parts[0].text;
    
    // Parse the reviews
    let reviews = text.split('---')
      .map(function(r) { return r.trim(); })
      .filter(function(r) { return r.length > 20 && r.length < 500; });

    // Limit to exactly 3
    reviews = reviews.slice(0, 3);

    return createResponse(true, 'Reviews generated successfully', reviews);
  } catch (error) {
    return createResponse(false, 'Error generating reviews: ' + error.toString());
  }
}

/**
 * Create JSON response
 */
function createResponse(success, message, data) {
  const response = {
    success: success,
    message: message
  };
  
  if (data !== undefined) {
    response.data = data;
  }
  
  return ContentService
    .createTextOutput(JSON.stringify(response))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Initialize spreadsheet with proper structure
 */
function initializeSpreadsheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  
  // Create Reviews sheet
  let reviewsSheet = ss.getSheetByName(SHEET_NAME);
  if (!reviewsSheet) {
    reviewsSheet = ss.insertSheet(SHEET_NAME);
    reviewsSheet.appendRow([
      'Timestamp',
      'Rating',
      'Type',
      'Strengths',
      'ImprovementAreas',
      'Comment',
      'GeneratedReview',
      'Copied',
      'Redirected',
      'RedirectDestination',
      'DeviceId',
      'UserAgent'
    ]);
    
    // Format header row
    const headerRange = reviewsSheet.getRange(1, 1, 1, 12);
    headerRange.setFontWeight('bold');
    headerRange.setBackground('#2563eb');
    headerRange.setFontColor('#ffffff');
  }
  
  // Create Settings sheet
  let settingsSheet = ss.getSheetByName(SETTINGS_SHEET_NAME);
  if (!settingsSheet) {
    settingsSheet = ss.insertSheet(SETTINGS_SHEET_NAME);
    settingsSheet.appendRow(['Key', 'Value']);
    settingsSheet.appendRow(['adminPasswordHash', '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9']); // admin123
    
    // Format header row
    const headerRange = settingsSheet.getRange(1, 1, 1, 2);
    headerRange.setFontWeight('bold');
    headerRange.setBackground('#2563eb');
    headerRange.setFontColor('#ffffff');
  }
  
  Logger.log('Spreadsheet initialized successfully!');
}
