// Review Generator Module - Gemini AI + Template Fallback

const ReviewGenerator = {
    /**
     * Generate review suggestions based on rating and selected strengths
     */
    async generateReviews(rating, selectedStrengths = []) {
        // Try Apps Script proxy first (highly secure, prevents API key leakage)
        if (CONFIG.FEATURES.useGeminiAI && CONFIG.APPS_SCRIPT_URL && !CONFIG.APPS_SCRIPT_URL.includes('REPLACE_WITH')) {
            try {
                const result = await API.generateReviews(rating, selectedStrengths);
                if (result.success && result.data && Array.isArray(result.data) && result.data.length > 0) {
                    console.log('✅ Generated reviews via secure Apps Script proxy:', result.data);
                    return result.data;
                }
            } catch (error) {
                console.warn('Apps Script Gemini proxy failed, attempting client-side fallback:', error);
            }
        }

        // Try direct client-side Gemini API (if key is configured locally)
        if (CONFIG.FEATURES.useGeminiAI && CONFIG.GEMINI_API_KEY && !CONFIG.GEMINI_API_KEY.includes('REPLACE_WITH')) {
            try {
                return await this.generateWithGemini(rating, selectedStrengths);
            } catch (error) {
                console.warn('Client-side Gemini API failed, falling back to templates:', error);
            }
        }
        
        // Fallback to template generation
        return this.generateWithTemplates(rating, selectedStrengths);
    },

    /**
     * Generate reviews using Google Gemini API
     */
    async generateWithGemini(rating, selectedStrengths) {
        const prompt = this.buildGeminiPrompt(rating, selectedStrengths);
        
        try {
            const response = await fetch(
                `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${CONFIG.GEMINI_API_KEY}`,
                {
                    method: 'POST',
                    headers: { 
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        contents: [{
                            parts: [{ text: prompt }]
                        }],
                        generationConfig: {
                            temperature: 0.9,
                            maxOutputTokens: 800,
                            topK: 40,
                            topP: 0.95
                        }
                    })
                }
            );

            if (!response.ok) {
                const errorText = await response.text();
                console.error('Gemini API error:', errorText);
                throw new Error(`API returned ${response.status}: ${errorText}`);
            }

            const data = await response.json();
            
            if (!data.candidates || !data.candidates[0] || !data.candidates[0].content) {
                console.error('Invalid Gemini API response:', data);
                throw new Error('Invalid API response structure');
            }

            const text = data.candidates[0].content.parts[0].text;
            const reviews = this.parseGeminiResponse(text);
            
            console.log('✅ Gemini API generated reviews:', reviews);
            return reviews;
        } catch (error) {
            console.error('❌ Gemini API failed:', error);
            throw error; // Re-throw to trigger fallback
        }
    },

    /**
     * Build prompt for Gemini API
     */
    buildGeminiPrompt(rating, selectedStrengths) {
        const strengthsText = selectedStrengths.length > 0 
            ? `focusing on: ${selectedStrengths.join(', ')}` 
            : '';

        return `Generate exactly 3 short, natural Google review suggestions for ${CONFIG.BUSINESS.name}, ${CONFIG.BUSINESS.location}.

Rating: ${rating}/5 stars
${strengthsText}

Requirements:
- Each review should be 40-80 words
- Write in a natural, conversational tone as a real student
- Include specific details about the coaching experience
- Vary the writing style for each review
- Sound genuine and authentic, not promotional
- Include course-related details (computers, programming, practical training)
- Mention the location (Sambalpur) naturally

Format your response as exactly 3 reviews separated by "---" (three dashes on a new line).

Example format:
First review text here...
---
Second review text here...
---
Third review text here...`;
    },

    /**
     * Parse Gemini API response into array of reviews
     */
    parseGeminiResponse(text) {
        const reviews = text.split('---')
            .map(r => r.trim())
            .filter(r => r.length > 20 && r.length < 500);
        
        // Ensure we have exactly 3 reviews
        while (reviews.length < 3) {
            reviews.push(this.generateSingleTemplateReview(5, []));
        }
        
        return reviews.slice(0, 3);
    },

    /**
     * Generate reviews using templates (fallback method)
     */
    generateWithTemplates(rating, selectedStrengths) {
        const reviews = [];
        
        for (let i = 0; i < 3; i++) {
            reviews.push(this.generateSingleTemplateReview(rating, selectedStrengths));
        }
        
        return reviews;
    },

    /**
     * Generate a single review using templates
     */
    generateSingleTemplateReview(rating, selectedStrengths) {
        const templates = this.getTemplatesByRating(rating);
        const template = this.randomChoice(templates);
        
        // Replace placeholders
        let review = template;
        
        // Add strength-specific content
        if (selectedStrengths.length > 0) {
            const strengthDetails = this.getStrengthDetails(selectedStrengths);
            review = review.replace('{STRENGTH_DETAIL}', strengthDetails);
        } else {
            review = review.replace('{STRENGTH_DETAIL}', '');
        }
        
        // Add random course mentions
        const courses = ['programming', 'web development', 'computer basics', 'coding', 'software courses', 'IT training'];
        review = review.replace('{COURSE}', this.randomChoice(courses));
        
        return review.trim().replace(/\s+/g, ' ');
    },

    /**
     * Get review templates based on rating
     */
    getTemplatesByRating(rating) {
        if (rating >= 5) {
            return [
                "Excellent institute for {COURSE} in Sambalpur! {STRENGTH_DETAIL} The trainers are very knowledgeable and the hands-on practice really helped me build confidence. Highly recommended for anyone serious about learning computers.",
                "I'm really happy I chose Samyak Computer Classes. {STRENGTH_DETAIL} The teaching method is practical and easy to understand. Great environment for learning {COURSE} and the location in Sambalpur is convenient.",
                "One of the best computer institutes in Sambalpur. {STRENGTH_DETAIL} The faculty explains concepts clearly and gives personal attention. I learned {COURSE} here and now feel industry-ready. Worth every penny!",
                "Amazing experience at Samyak! {STRENGTH_DETAIL} The course structure is well-planned and the lab facilities are good. Perfect place to start your {COURSE} journey in Sambalpur.",
                "Superb coaching for {COURSE}! {STRENGTH_DETAIL} The trainers are patient and supportive. I gained practical skills that helped me in my career. Definitely the best choice in Sambalpur."
            ];
        } else if (rating >= 4) {
            return [
                "Good institute for learning {COURSE} in Sambalpur. {STRENGTH_DETAIL} The teaching is solid and I learned a lot of practical skills. Would recommend to others looking for computer training.",
                "Very satisfied with my experience at Samyak. {STRENGTH_DETAIL} The trainers know their subject well and the course helped me understand {COURSE} fundamentals clearly.",
                "Nice place to learn computers in Sambalpur. {STRENGTH_DETAIL} Good faculty and decent infrastructure. I completed my {COURSE} course here and feel confident now.",
                "I had a good learning experience here. {STRENGTH_DETAIL} The practical sessions in {COURSE} were particularly helpful. Reasonable fees and quality training make it a good option."
            ];
        }
        
        return ["Thank you for your feedback. We appreciate your honest review."];
    },

    /**
     * Get detailed text for selected strengths
     */
    getStrengthDetails(strengths) {
        const details = {
            'Excellent Teaching': 'The instructors explain complex topics in a simple way.',
            'Practical Training': 'Lots of hands-on practice with real projects.',
            'Friendly Staff': 'The staff is very helpful and approachable.',
            'Placement Support': 'Good placement assistance and career guidance.',
            'Affordable Fees': 'Very reasonable fees with flexible payment options.',
            'Good Infrastructure': 'Well-equipped computer labs with modern systems.',
            'Flexible Timings': 'Batch timings are convenient and flexible.'
        };
        
        const selectedDetails = strengths
            .filter(s => details[s])
            .map(s => details[s]);
        
        if (selectedDetails.length === 0) return '';
        if (selectedDetails.length === 1) return selectedDetails[0];
        if (selectedDetails.length === 2) return selectedDetails.join(' ');
        
        // Join multiple details naturally
        return this.randomChoice([
            selectedDetails.slice(0, 2).join(' '),
            selectedDetails[0] + ' ' + selectedDetails[1]
        ]);
    },

    /**
     * Generate feedback suggestions for negative reviews
     */
    async generateFeedbackSuggestion(rating, improvementAreas, existingComment) {
        if (existingComment && existingComment.length > 20) {
            return existingComment; // User already wrote detailed feedback
        }
        
        // Template-based suggestion
        const areaTexts = improvementAreas.map(area => {
            const suggestions = {
                'Teaching Quality': 'the teaching methods could be more engaging',
                'Batch Timing': 'more flexible batch timings would be helpful',
                'Infrastructure': 'the lab equipment needs upgrading',
                'Fees': 'the course fees are a bit high',
                'Placement Support': 'more placement opportunities would be beneficial',
                'Staff Behaviour': 'staff could be more responsive to queries',
                'Lab Facilities': 'better lab facilities with updated software needed'
            };
            return suggestions[area] || area.toLowerCase();
        });
        
        if (areaTexts.length === 0) {
            return "I have some suggestions for improvement.";
        }
        
        return `I think ${areaTexts.join(', and ')}. Overall ${existingComment || 'there is room for improvement'}.`.trim();
    },

    /**
     * Helper: Random choice from array
     */
    randomChoice(array) {
        return array[Math.floor(Math.random() * array.length)];
    }
};
