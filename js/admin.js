// Admin Dashboard JavaScript

// Protect page
Auth.protectPage();

class AdminDashboard {
    constructor() {
        this.reviewsData = [];
        this.charts = {};
        this.init();
    }

    async init() {
        this.bindEvents();
        await this.loadData();
        this.renderCharts();
    }

    bindEvents() {
        // Logout
        document.getElementById('logoutBtn').addEventListener('click', () => {
            Auth.logout();
        });

        // Filters
        document.getElementById('typeFilter').addEventListener('change', () => {
            this.applyFilters();
        });

        document.getElementById('ratingFilter').addEventListener('change', () => {
            this.applyFilters();
        });

        // Export
        document.getElementById('exportBtn').addEventListener('click', () => {
            this.exportToCSV();
        });

        // Settings Form Submit
        document.getElementById('settingsForm').addEventListener('submit', (e) => {
            this.saveSettings(e);
        });

        // Tab navigation clicks
        const links = {
            'overviewLink': 'overviewSection',
            'reviewsLink': 'reviewsSection',
            'settingsLink': 'settingsSection'
        };

        Object.entries(links).forEach(([linkId, sectionId]) => {
            const element = document.getElementById(linkId);
            if (element) {
                element.addEventListener('click', (e) => {
                    e.preventDefault();
                    this.switchTab(linkId, sectionId);
                });
            }
        });
        
        // Handle initial hash if any
        const hash = window.location.hash;
        if (hash === '#reviews') {
            this.switchTab('reviewsLink', 'reviewsSection');
        } else if (hash === '#settings') {
            this.switchTab('settingsLink', 'settingsSection');
        } else {
            this.switchTab('overviewLink', 'overviewSection');
        }
    }

    switchTab(activeLinkId, activeSectionId) {
        // Toggle active class on sidebar links
        ['overviewLink', 'reviewsLink', 'settingsLink'].forEach(id => {
            const el = document.getElementById(id);
            if (el) {
                if (id === activeLinkId) el.classList.add('active');
                else el.classList.remove('active');
            }
        });
        
        // Toggle display on content sections
        ['overviewSection', 'reviewsSection', 'settingsSection'].forEach(id => {
            const el = document.getElementById(id);
            if (el) {
                if (id === activeSectionId) el.style.display = 'block';
                else el.style.display = 'none';
            }
        });
        
        // If settings section is shown, load current settings
        if (activeSectionId === 'settingsSection') {
            this.loadSettings();
        }
    }

    async loadSettings() {
        const apiKeyStatus = document.getElementById('apiKeyStatus');
        const googleInput = document.getElementById('googleReviewUrlInput');
        const justdialInput = document.getElementById('justdialReviewUrlInput');
        
        apiKeyStatus.textContent = 'Checking...';
        apiKeyStatus.style.color = 'var(--text-secondary)';
        
        // Set inputs to local storage or fallback to config
        googleInput.value = localStorage.getItem('googleReviewUrl') || CONFIG.GOOGLE_REVIEW_URL;
        justdialInput.value = localStorage.getItem('justdialReviewUrl') || CONFIG.JUSTDIAL_REVIEW_URL;
        
        try {
            const result = await API.getSettings();
            if (result.success && result.data) {
                const settings = result.data;
                if (settings.googleReviewUrl) googleInput.value = settings.googleReviewUrl;
                if (settings.justdialReviewUrl) justdialInput.value = settings.justdialReviewUrl;
                
                if (settings.geminiApiKeySet) {
                    apiKeyStatus.textContent = '✅ Key Configured (Stored Securely in Google Sheets)';
                    apiKeyStatus.style.color = '#166534';
                } else {
                    apiKeyStatus.textContent = '❌ Key Not Configured (Gemini AI disabled, falling back to templates)';
                    apiKeyStatus.style.color = '#991b1b';
                }
            } else {
                apiKeyStatus.textContent = '⚠️ Failed to connect to server backend';
                apiKeyStatus.style.color = '#92400e';
            }
        } catch (error) {
            console.error('Failed to load settings:', error);
            apiKeyStatus.textContent = '⚠️ Failed to load settings from server';
            apiKeyStatus.style.color = '#991b1b';
        }
    }

    async saveSettings(e) {
        e.preventDefault();
        const btn = document.getElementById('saveSettingsBtn');
        const originalText = btn.innerHTML;
        btn.disabled = true;
        btn.innerHTML = '⏳ Saving...';
        
        const googleUrl = document.getElementById('googleReviewUrlInput').value.trim();
        const justdialUrl = document.getElementById('justdialReviewUrlInput').value.trim();
        const apiKey = document.getElementById('geminiApiKeyInput').value.trim();
        
        const passwordHash = Auth.getPasswordHash();
        
        const settings = {
            googleReviewUrl: googleUrl,
            justdialReviewUrl: justdialUrl
        };
        
        if (apiKey) {
            settings.geminiApiKey = apiKey;
        }
        
        try {
            const result = await API.saveSettings(settings, passwordHash);
            if (result.success) {
                this.showToast('✅ Settings saved successfully!');
                
                // Update local storage for immediate local effect
                localStorage.setItem('googleReviewUrl', googleUrl);
                localStorage.setItem('justdialReviewUrl', justdialUrl);
                
                if (apiKey) {
                    document.getElementById('geminiApiKeyInput').value = '';
                }
                
                // Reload settings to update status
                await this.loadSettings();
            } else {
                this.showToast('❌ Failed to save settings: ' + (result.message || 'Unknown error'));
            }
        } catch (error) {
            console.error('Error saving settings:', error);
            this.showToast('❌ Error saving settings');
        } finally {
            btn.disabled = false;
            btn.innerHTML = originalText;
        }
    }

    async loadData() {
        try {
            // Check if Apps Script URL is configured
            if (CONFIG.APPS_SCRIPT_URL.includes('REPLACE_WITH')) {
                this.showDemoData();
                this.showToast('Using demo data. Configure Apps Script URL for real data.');
                return;
            }

            const result = await API.getReviews();
            
            if (result.success && result.data) {
                this.reviewsData = result.data;
                this.updateStats();
                this.renderTable();
            } else {
                this.showDemoData();
            }
        } catch (error) {
            console.error('Error loading data:', error);
            this.showDemoData();
        }

        // Update last updated time
        const now = new Date();
        document.getElementById('lastUpdated').textContent = 
            `Last updated: ${now.toLocaleString()}`;
    }

    showDemoData() {
        // Generate demo data for testing
        this.reviewsData = this.generateDemoData();
        this.updateStats();
        this.renderTable();
    }

    generateDemoData() {
        const demoData = [];
        const strengths = ['Excellent Teaching', 'Practical Training', 'Friendly Staff', 'Placement Support'];
        const improvements = ['Teaching Quality', 'Infrastructure', 'Batch Timing'];
        
        for (let i = 0; i < 20; i++) {
            const rating = Math.floor(Math.random() * 5) + 1;
            const isPositive = rating >= 4;
            
            demoData.push({
                timestamp: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString(),
                rating: rating,
                type: isPositive ? 'Positive' : 'Negative',
                strengths: isPositive ? [strengths[Math.floor(Math.random() * strengths.length)]] : [],
                improvementAreas: !isPositive ? [improvements[Math.floor(Math.random() * improvements.length)]] : [],
                comment: isPositive ? '' : 'Sample feedback comment',
                redirected: isPositive && Math.random() > 0.3,
                redirectDestination: Math.random() > 0.7 ? 'google' : 'justdial'
            });
        }
        
        return demoData.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    }

    updateStats() {
        const total = this.reviewsData.length;
        
        // Total submissions
        document.getElementById('totalSubmissions').textContent = total;
        
        // Average rating
        const avgRating = total > 0
            ? (this.reviewsData.reduce((sum, r) => sum + r.rating, 0) / total).toFixed(1)
            : '--';
        document.getElementById('avgRating').textContent = avgRating;
        
        // Positive count
        const positiveCount = this.reviewsData.filter(r => r.type === 'Positive').length;
        const positivePercent = total > 0 ? ((positiveCount / total) * 100).toFixed(0) : 0;
        document.getElementById('positiveCount').textContent = positiveCount;
        document.getElementById('positivePercent').textContent = `${positivePercent}% of total`;
        
        // Redirected count
        const redirectedCount = this.reviewsData.filter(r => r.redirected).length;
        const redirectPercent = total > 0 ? ((redirectedCount / total) * 100).toFixed(0) : 0;
        document.getElementById('redirectedCount').textContent = redirectedCount;
        document.getElementById('redirectPercent').textContent = `${redirectPercent}% conversion`;
    }

    renderCharts() {
        this.renderRatingChart();
        this.renderSentimentChart();
        this.renderDailyChart();
        this.renderStrengthsChart();
    }

    renderRatingChart() {
        const ctx = document.getElementById('ratingChart');
        
        // Count ratings
        const ratingCounts = [0, 0, 0, 0, 0];
        this.reviewsData.forEach(r => {
            if (r.rating >= 1 && r.rating <= 5) {
                ratingCounts[r.rating - 1]++;
            }
        });
        
        if (this.charts.rating) this.charts.rating.destroy();
        
        this.charts.rating = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: ['1 Star', '2 Stars', '3 Stars', '4 Stars', '5 Stars'],
                datasets: [{
                    label: 'Number of Reviews',
                    data: ratingCounts,
                    backgroundColor: [
                        '#fca5a5',
                        '#fdba74',
                        '#fcd34d',
                        '#93c5fd',
                        '#86efac'
                    ]
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: { stepSize: 1 }
                    }
                }
            }
        });
    }

    renderSentimentChart() {
        const ctx = document.getElementById('sentimentChart');
        
        const positiveCount = this.reviewsData.filter(r => r.type === 'Positive').length;
        const negativeCount = this.reviewsData.filter(r => r.type === 'Negative').length;
        
        if (this.charts.sentiment) this.charts.sentiment.destroy();
        
        this.charts.sentiment = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['Positive (4-5★)', 'Negative (1-3★)'],
                datasets: [{
                    data: [positiveCount, negativeCount],
                    backgroundColor: ['#86efac', '#fca5a5']
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: {
                        position: 'bottom'
                    }
                }
            }
        });
    }

    renderDailyChart() {
        const ctx = document.getElementById('dailyChart');
        
        // Get last 7 days
        const days = [];
        const counts = [];
        
        for (let i = 6; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            date.setHours(0, 0, 0, 0);
            
            const dayLabel = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            days.push(dayLabel);
            
            const count = this.reviewsData.filter(r => {
                const reviewDate = new Date(r.timestamp);
                reviewDate.setHours(0, 0, 0, 0);
                return reviewDate.getTime() === date.getTime();
            }).length;
            
            counts.push(count);
        }
        
        if (this.charts.daily) this.charts.daily.destroy();
        
        this.charts.daily = new Chart(ctx, {
            type: 'line',
            data: {
                labels: days,
                datasets: [{
                    label: 'Submissions',
                    data: counts,
                    borderColor: '#3b82f6',
                    backgroundColor: 'rgba(59, 130, 246, 0.1)',
                    fill: true,
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: { stepSize: 1 }
                    }
                }
            }
        });
    }

    renderStrengthsChart() {
        const ctx = document.getElementById('strengthsChart');
        
        // Count all strengths and improvements
        const strengthCounts = {};
        
        this.reviewsData.forEach(r => {
            if (r.strengths && Array.isArray(r.strengths)) {
                r.strengths.forEach(s => {
                    strengthCounts[s] = (strengthCounts[s] || 0) + 1;
                });
            }
            if (r.improvementAreas && Array.isArray(r.improvementAreas)) {
                r.improvementAreas.forEach(i => {
                    strengthCounts[i] = (strengthCounts[i] || 0) + 1;
                });
            }
        });
        
        // Get top 6
        const sorted = Object.entries(strengthCounts)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 6);
        
        const labels = sorted.map(s => s[0]);
        const data = sorted.map(s => s[1]);
        
        if (this.charts.strengths) this.charts.strengths.destroy();
        
        this.charts.strengths = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Mentions',
                    data: data,
                    backgroundColor: '#3b82f6'
                }]
            },
            options: {
                indexAxis: 'y',
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    x: {
                        beginAtZero: true,
                        ticks: { stepSize: 1 }
                    }
                }
            }
        });
    }

    renderTable(filteredData = null) {
        const data = filteredData || this.reviewsData;
        const container = document.getElementById('tableContent');
        
        if (data.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">📭</div>
                    <p>No reviews found</p>
                </div>
            `;
            return;
        }
        
        const rows = data.slice(0, 50).map(r => {
            const date = new Date(r.timestamp);
            const strengthsText = (r.strengths || []).join(', ') || '--';
            const improvementsText = (r.improvementAreas || []).join(', ') || '--';
            
            return `
                <tr>
                    <td>${date.toLocaleDateString()} ${date.toLocaleTimeString()}</td>
                    <td><span class="rating-badge rating-${r.rating}">${r.rating} ⭐</span></td>
                    <td>${r.type}</td>
                    <td>${strengthsText}</td>
                    <td>${improvementsText}</td>
                    <td>${r.redirected ? '✅' : '❌'}</td>
                    <td>${r.redirectDestination || '--'}</td>
                </tr>
            `;
        }).join('');
        
        container.innerHTML = `
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Date & Time</th>
                        <th>Rating</th>
                        <th>Type</th>
                        <th>Strengths</th>
                        <th>Improvements</th>
                        <th>Redirected</th>
                        <th>Platform</th>
                    </tr>
                </thead>
                <tbody>
                    ${rows}
                </tbody>
            </table>
        `;
    }

    applyFilters() {
        const typeFilter = document.getElementById('typeFilter').value;
        const ratingFilter = document.getElementById('ratingFilter').value;
        
        let filtered = this.reviewsData;
        
        if (typeFilter) {
            filtered = filtered.filter(r => r.type === typeFilter);
        }
        
        if (ratingFilter) {
            filtered = filtered.filter(r => r.rating === parseInt(ratingFilter));
        }
        
        this.renderTable(filtered);
    }

    exportToCSV() {
        if (this.reviewsData.length === 0) {
            this.showToast('No data to export');
            return;
        }
        
        const headers = ['Timestamp', 'Rating', 'Type', 'Strengths', 'Improvement Areas', 'Comment', 'Redirected', 'Platform'];
        const rows = this.reviewsData.map(r => [
            r.timestamp,
            r.rating,
            r.type,
            (r.strengths || []).join('; '),
            (r.improvementAreas || []).join('; '),
            r.comment || '',
            r.redirected ? 'Yes' : 'No',
            r.redirectDestination || ''
        ]);
        
        let csv = headers.join(',') + '\n';
        rows.forEach(row => {
            csv += row.map(cell => `"${cell}"`).join(',') + '\n';
        });
        
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `samyak-reviews-${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
        
        this.showToast('Exported successfully!');
    }

    showToast(message) {
        const toast = document.getElementById('toast');
        toast.textContent = message;
        toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), 3000);
    }
}

// Initialize dashboard
document.addEventListener('DOMContentLoaded', () => {
    new AdminDashboard();
});
