// Main Application Logic

class ReviewApp {
    constructor() {
        this.currentRating = 0;
        this.selectedStrengths = [];
        this.selectedImprovements = [];
        this.generatedReviews = [];
        this.currentStep = 1;
        
        this.init();
    }

    init() {
        this.bindEvents();
        this.checkRateLimit();
    }

    bindEvents() {
        // Star rating
        const stars = document.querySelectorAll('.star');
        stars.forEach(star => {
            star.addEventListener('click', (e) => this.handleStarClick(e));
            star.addEventListener('mouseenter', (e) => this.handleStarHover(e));
        });
        
        document.querySelector('#starRating').addEventListener('mouseleave', () => {
            this.updateStarDisplay(this.currentRating);
        });

        // Back buttons
        document.getElementById('backFromPositive').addEventListener('click', () => {
            this.goBackToRating();
        });
        
        document.getElementById('backFromNegative').addEventListener('click', () => {
            this.goBackToRating();
        });

        // Strength chips
        document.querySelectorAll('#strengthChips .chip').forEach(chip => {
            chip.addEventListener('click', (e) => this.toggleChip(e, 'strength'));
        });

        // Improvement chips
        document.querySelectorAll('#improvementChips .chip').forEach(chip => {
            chip.addEventListener('click', (e) => this.toggleChip(e, 'improvement'));
        });

        // Generate reviews button
        document.getElementById('generateReviewsBtn').addEventListener('click', () => {
            this.generateReviews();
        });

        // Help write feedback button
        document.getElementById('helpWriteFeedbackBtn').addEventListener('click', () => {
            this.helpWriteFeedback();
        });

        // Submit feedback button
        document.getElementById('submitFeedbackBtn').addEventListener('click', () => {
            this.submitFeedback();
        });

        // Submit another review button
        document.getElementById('submitAnotherBtn').addEventListener('click', () => {
            this.reset();
        });
    }

    checkRateLimit() {
        if (!canSubmit()) {
            const minutes = getTimeUntilNextSubmission();
            this.showToast(`Please wait ${minutes} minutes before submitting another review.`);
            
            // Optionally disable the form
            setTimeout(() => {
                this.showToast('You can submit a review now!');
            }, minutes * 60 * 1000);
        }
    }

    handleStarClick(e) {
        const rating = parseInt(e.currentTarget.dataset.rating);
        this.currentRating = rating;
        this.updateStarDisplay(rating);
        this.updateRatingText(rating);
        
        // Progress to next step after short delay
        setTimeout(() => {
            this.progressToStep2();
        }, 500);
    }

    handleStarHover(e) {
        const rating = parseInt(e.currentTarget.dataset.rating);
        this.updateStarDisplay(rating, true);
    }

    updateStarDisplay(rating, isHover = false) {
        const stars = document.querySelectorAll('.star');
        stars.forEach((star, index) => {
            if (index < rating) {
                star.classList.add(isHover ? 'hover' : 'selected');
                if (!isHover) star.classList.remove('hover');
            } else {
                star.classList.remove('selected', 'hover');
            }
        });
    }

    updateRatingText(rating) {
        const texts = {
            1: 'Poor 😞',
            2: 'Below Average 😕',
            3: 'Average 😐',
            4: 'Good 😊',
            5: 'Excellent! 🌟'
        };
        document.getElementById('ratingText').textContent = texts[rating] || 'Tap to rate';
    }

    goBackToRating() {
        // Hide current sections
        document.getElementById('positiveSection').classList.remove('active');
        document.getElementById('negativeSection').classList.remove('active');
        
        // Show rating section
        document.getElementById('ratingSection').classList.add('active');
        
        // Update progress
        this.updateProgress(1);
        this.currentStep = 1;
        
        // Scroll to top
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    progressToStep2() {
        // Hide rating section
        document.getElementById('ratingSection').classList.remove('active');
        
        // Show appropriate section based on rating
        if (this.currentRating >= 4) {
            document.getElementById('positiveSection').classList.add('active');
        } else {
            document.getElementById('negativeSection').classList.add('active');
        }
        
        // Update progress indicators
        this.updateProgress(2);
        this.currentStep = 2;
    }

    toggleChip(e, type) {
        const chip = e.currentTarget;
        const value = chip.dataset[type === 'strength' ? 'strength' : 'issue'];
        
        chip.classList.toggle('selected');
        
        if (type === 'strength') {
            if (this.selectedStrengths.includes(value)) {
                this.selectedStrengths = this.selectedStrengths.filter(s => s !== value);
            } else {
                this.selectedStrengths.push(value);
            }
        } else {
            if (this.selectedImprovements.includes(value)) {
                this.selectedImprovements = this.selectedImprovements.filter(i => i !== value);
            } else {
                this.selectedImprovements.push(value);
            }
        }
    }

    async generateReviews() {
        if (!canSubmit()) {
            const minutes = getTimeUntilNextSubmission();
            this.showToast(`Please wait ${minutes} minutes before submitting another review.`);
            return;
        }

        this.showLoading(true);
        
        try {
            const reviews = await ReviewGenerator.generateReviews(
                this.currentRating,
                this.selectedStrengths
            );
            
            this.generatedReviews = reviews;
            this.displayReviewCards(reviews);
            
            this.showLoading(false);
            
            // Scroll to review suggestions
            setTimeout(() => {
                document.getElementById('reviewSuggestions').scrollIntoView({ 
                    behavior: 'smooth',
                    block: 'nearest'
                });
            }, 100);
        } catch (error) {
            console.error('Error generating reviews:', error);
            this.showLoading(false);
            this.showToast('Failed to generate reviews. Please try again.');
        }
    }

    displayReviewCards(reviews) {
        const container = document.getElementById('reviewCards');
        const suggestionsSection = document.getElementById('reviewSuggestions');
        
        container.innerHTML = '';
        
        reviews.forEach((review, index) => {
            const card = document.createElement('div');
            card.className = 'review-card';
            card.innerHTML = `
                <p class="review-text">${review}</p>
                <div class="review-actions">
                    <button class="review-btn review-btn-use" data-index="${index}">
                        ✨ Use This Review
                    </button>
                </div>
            `;
            container.appendChild(card);
        });
        
        // Bind events to new buttons
        container.querySelectorAll('.review-btn-use').forEach(btn => {
            btn.addEventListener('click', (e) => this.useReview(e));
        });
        
        suggestionsSection.classList.remove('hidden');
    }

    async useReview(e) {
        const index = parseInt(e.currentTarget.dataset.index);
        const review = this.generatedReviews[index];
        const btn = e.currentTarget;
        
        // Copy to clipboard
        try {
            await navigator.clipboard.writeText(review);
            
            // Visual feedback
            if (btn) {
                const originalText = btn.innerHTML;
                btn.innerHTML = '✅ Copied!';
                btn.disabled = true;
                
                setTimeout(() => {
                    btn.innerHTML = originalText;
                    btn.disabled = false;
                }, 2000);
            }
            
            // Show instruction toast
            this.showToast('Review copied! Now paste it on the review page that opens', 5000);
            
        } catch (error) {
            console.error('Copy failed:', error);
            // Continue anyway - some browsers may block clipboard
            this.showToast('Opening review page. Please copy your review manually.', 4000);
        }
        
        // Save to analytics (don't wait for it)
        this.saveReviewData(review, true, true).catch(err => {
            console.error('Failed to save analytics:', err);
        });
        
        // Wait a moment for user to read the instruction
        setTimeout(() => {
            this.redirectToReviewPlatform(review);
        }, 2000);
    }

    redirectToReviewPlatform(review) {
        // Determine redirect destination based on probability
        const rand = Math.random() * 100;
        const destination = rand < CONFIG.REDIRECT_PROBABILITIES.google ? 'google' : 'justdial';
        
        const url = destination === 'google' 
            ? CONFIG.GOOGLE_REVIEW_URL 
            : CONFIG.JUSTDIAL_REVIEW_URL;
        
        // Check if URLs are configured
        if (url.includes('REPLACE_WITH')) {
            this.showToast('Review platform URLs not configured. Please contact administrator.');
            this.showThankYou();
            return;
        }
        
        // Save redirect info
        this.saveRedirectData(destination);
        
        // Show thank you message
        this.showThankYou();
        
        // Open review platform in new tab
        setTimeout(() => {
            window.open(url, '_blank');
        }, 1000);
    }

    async saveReviewData(review, copied, redirected) {
        const data = {
            rating: this.currentRating,
            strengths: this.selectedStrengths,
            generatedReview: review,
            copied: copied,
            redirected: redirected
        };
        
        await API.saveReview(data);
        recordSubmission();
    }

    async saveRedirectData(destination) {
        const data = {
            rating: this.currentRating,
            strengths: this.selectedStrengths,
            redirected: true,
            redirectDestination: destination
        };
        
        await API.saveReview(data);
    }

    async helpWriteFeedback() {
        this.showLoading(true, 'Generating feedback suggestion...');
        
        try {
            const comment = document.getElementById('feedbackComment').value;
            const suggestion = await ReviewGenerator.generateFeedbackSuggestion(
                this.currentRating,
                this.selectedImprovements,
                comment
            );
            
            document.getElementById('feedbackComment').value = suggestion;
            this.showLoading(false);
            this.showToast('Feedback suggestion added!');
        } catch (error) {
            console.error('Error generating feedback:', error);
            this.showLoading(false);
            this.showToast('Failed to generate suggestion. Please write manually.');
        }
    }

    async submitFeedback() {
        if (!canSubmit()) {
            const minutes = getTimeUntilNextSubmission();
            this.showToast(`Please wait ${minutes} minutes before submitting another review.`);
            return;
        }

        const comment = document.getElementById('feedbackComment').value;
        
        if (this.selectedImprovements.length === 0 && !comment.trim()) {
            this.showToast('Please select at least one area for improvement or add a comment.');
            return;
        }
        
        this.showLoading(true, 'Submitting your feedback...');
        
        try {
            const data = {
                rating: this.currentRating,
                improvementAreas: this.selectedImprovements,
                comment: comment,
                redirected: false
            };
            
            await API.saveReview(data);
            recordSubmission();
            
            this.showLoading(false);
            this.showThankYou('Thank you for your honest feedback. We will work on your suggestions.');
        } catch (error) {
            console.error('Error submitting feedback:', error);
            this.showLoading(false);
            this.showToast('Submission failed. Please try again.');
        }
    }

    showThankYou(message = 'Thank you for taking the time to share your experience!') {
        document.getElementById('positiveSection').classList.remove('active');
        document.getElementById('negativeSection').classList.remove('active');
        
        const thankYouSection = document.getElementById('thankYouSection');
        document.getElementById('thankYouMessage').textContent = message;
        thankYouSection.classList.add('active');
        
        this.updateProgress(3);
        this.currentStep = 3;
        
        // Scroll to top
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    reset() {
        this.currentRating = 0;
        this.selectedStrengths = [];
        this.selectedImprovements = [];
        this.generatedReviews = [];
        this.currentStep = 1;
        
        // Reset UI
        document.querySelectorAll('.section').forEach(section => {
            section.classList.remove('active');
        });
        document.getElementById('ratingSection').classList.add('active');
        
        document.querySelectorAll('.star').forEach(star => {
            star.classList.remove('selected');
        });
        
        document.querySelectorAll('.chip').forEach(chip => {
            chip.classList.remove('selected');
        });
        
        document.getElementById('feedbackComment').value = '';
        document.getElementById('reviewSuggestions').classList.add('hidden');
        
        this.updateRatingText(0);
        this.updateProgress(1);
        
        // Scroll to top
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    updateProgress(step) {
        document.querySelectorAll('.progress-step').forEach((stepEl, index) => {
            if (index < step) {
                stepEl.classList.add('completed');
                stepEl.classList.remove('active');
            } else if (index === step - 1) {
                stepEl.classList.add('active');
                stepEl.classList.remove('completed');
            } else {
                stepEl.classList.remove('active', 'completed');
            }
        });
    }

    showLoading(show, message = 'Generating personalized reviews...') {
        const overlay = document.getElementById('loadingOverlay');
        const text = overlay.querySelector('.loading-text');
        
        if (show) {
            text.textContent = message;
            overlay.classList.remove('hidden');
        } else {
            overlay.classList.add('hidden');
        }
    }

    showToast(message, duration = 3000) {
        const toast = document.getElementById('toast');
        toast.textContent = message;
        toast.classList.add('show');
        
        setTimeout(() => {
            toast.classList.remove('show');
        }, duration);
    }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    new ReviewApp();
});

// Register service worker for PWA
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('service-worker.js')
            .then(registration => console.log('SW registered:', registration))
            .catch(error => console.log('SW registration failed:', error));
    });
}
