// API Module for Google Apps Script Communication

const API = {
    /**
     * Save review/feedback to Google Sheets
     */
    async saveReview(data) {
        try {
            // Prepare the payload
            const payload = {
                action: 'saveReview',
                data: {
                    timestamp: new Date().toISOString(),
                    rating: data.rating,
                    type: data.rating >= 4 ? 'Positive' : 'Negative',
                    strengths: data.strengths || [],
                    improvementAreas: data.improvementAreas || [],
                    comment: data.comment || '',
                    generatedReview: data.generatedReview || '',
                    copied: data.copied || false,
                    redirected: data.redirected || false,
                    redirectDestination: data.redirectDestination || '',
                    deviceId: getDeviceId(),
                    userAgent: navigator.userAgent
                }
            };

            console.log('📤 Saving to Google Sheets:', payload);

            // Use regular fetch without no-cors for Apps Script
            const response = await fetch(CONFIG.APPS_SCRIPT_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'text/plain',
                },
                body: JSON.stringify(payload),
                redirect: 'follow'
            });
            
            console.log('📥 Response status:', response.status);
            
            // Apps Script redirects, so we check for successful redirect
            if (response.redirected || response.ok) {
                console.log('✅ Data saved to Google Sheets');
                return { success: true };
            }
            
            // Try to read response even if not JSON
            try {
                const text = await response.text();
                console.log('Response text:', text);
            } catch (e) {
                console.log('Could not read response');
            }
            
            return { success: true }; // Assume success if no error thrown
        } catch (error) {
            console.error('❌ Error saving review:', error);
            // Store locally as fallback
            this.saveLocally(data);
            return { success: false, error: error.message };
        }
    },

    /**
     * Get dashboard statistics (admin only)
     */
    async getStats() {
        try {
            const response = await fetch(`${CONFIG.APPS_SCRIPT_URL}?action=getStats`);
            const data = await response.json();
            return data;
        } catch (error) {
            console.error('Error fetching stats:', error);
            return { success: false, error: error.message };
        }
    },

    /**
     * Get all reviews (admin only)
     */
    async getReviews(filters = {}) {
        try {
            const params = new URLSearchParams({
                action: 'getReviews',
                ...filters
            });
            const response = await fetch(`${CONFIG.APPS_SCRIPT_URL}?${params}`);
            const data = await response.json();
            return data;
        } catch (error) {
            console.error('Error fetching reviews:', error);
            return { success: false, error: error.message };
        }
    },

    /**
     * Verify admin password
     */
    async verifyPassword(passwordHash) {
        try {
            const response = await fetch(CONFIG.APPS_SCRIPT_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    action: 'verifyPassword',
                    passwordHash: passwordHash
                })
            });
            const data = await response.json();
            return data;
        } catch (error) {
            console.error('Error verifying password:', error);
            // Fallback to client-side verification
            return { success: passwordHash === CONFIG.ADMIN_PASSWORD_HASH };
        }
    },

    /**
     * Save data locally as fallback when offline or API fails
     */
    saveLocally(data) {
        try {
            const localData = JSON.parse(localStorage.getItem('pendingReviews') || '[]');
            localData.push({
                ...data,
                timestamp: new Date().toISOString(),
                synced: false
            });
            localStorage.setItem('pendingReviews', JSON.stringify(localData));
            console.log('Data saved locally for later sync');
        } catch (error) {
            console.error('Error saving locally:', error);
        }
    },

    /**
     * Sync pending local reviews to server
     */
    async syncPendingReviews() {
        try {
            const pendingReviews = JSON.parse(localStorage.getItem('pendingReviews') || '[]');
            const unsynced = pendingReviews.filter(r => !r.synced);
            
            if (unsynced.length === 0) return;
            
            for (const review of unsynced) {
                await this.saveReview(review);
                review.synced = true;
            }
            
            localStorage.setItem('pendingReviews', JSON.stringify(pendingReviews));
            console.log(`Synced ${unsynced.length} pending reviews`);
        } catch (error) {
            console.error('Error syncing pending reviews:', error);
        }
    }
};

// Auto-sync on page load if online
if (navigator.onLine && CONFIG.APPS_SCRIPT_URL !== 'REPLACE_WITH_YOUR_APPS_SCRIPT_URL') {
    API.syncPendingReviews();
}

// Sync when coming back online
window.addEventListener('online', () => {
    API.syncPendingReviews();
});
