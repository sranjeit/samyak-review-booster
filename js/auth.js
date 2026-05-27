// Authentication Module

const Auth = {
    /**
     * Hash password using SHA-256
     */
    async hashPassword(password) {
        const encoder = new TextEncoder();
        const data = encoder.encode(password);
        const hashBuffer = await crypto.subtle.digest('SHA-256', data);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
        return hashHex;
    },

    /**
     * Verify admin password
     */
    async verifyPassword(password) {
        const hash = await this.hashPassword(password);
        return hash === CONFIG.ADMIN_PASSWORD_HASH;
    },

    /**
     * Check if user is logged in
     */
    isLoggedIn() {
        const loginData = sessionStorage.getItem('adminLoggedIn');
        if (!loginData) return false;
        
        try {
            const data = JSON.parse(loginData);
            const now = Date.now();
            
            // Session expires after 8 hours
            if (now - data.timestamp > 8 * 60 * 60 * 1000) {
                this.logout();
                return false;
            }
            
            return data.loggedIn === true;
        } catch {
            return false;
        }
    },

    /**
     * Log in admin
     */
    login(hash) {
        sessionStorage.setItem('adminLoggedIn', JSON.stringify({
            loggedIn: true,
            hash: hash || '',
            timestamp: Date.now()
        }));
    },

    /**
     * Log out admin
     */
    logout() {
        sessionStorage.removeItem('adminLoggedIn');
        window.location.href = 'login.html';
    },

    /**
     * Get cached password hash
     */
    getPasswordHash() {
        const loginData = sessionStorage.getItem('adminLoggedIn');
        if (!loginData) return '';
        try {
            return JSON.parse(loginData).hash || '';
        } catch {
            return '';
        }
    },

    /**
     * Protect admin page - redirect if not logged in
     */
    protectPage() {
        if (!this.isLoggedIn()) {
            window.location.href = 'login.html';
        }
    }
};

// Login form handler
if (document.getElementById('loginForm')) {
    document.getElementById('loginForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const password = document.getElementById('password').value;
        const errorMessage = document.getElementById('errorMessage');
        const submitBtn = e.target.querySelector('button[type="submit"]');
        
        // Disable submit button
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span class="btn-icon">⏳</span> Verifying...';
        
        try {
            const hash = await Auth.hashPassword(password);
            const isValid = hash === CONFIG.ADMIN_PASSWORD_HASH; // client-side fallback
            
            // Check server-side password validity
            let serverValid = false;
            try {
                const serverVerify = await API.verifyPassword(hash);
                serverValid = serverVerify.success;
            } catch (err) {
                console.warn('Server password verification failed, falling back to local:', err);
                serverValid = isValid;
            }
            
            if (serverValid) {
                Auth.login(hash);
                
                // Show success and redirect
                const toast = document.getElementById('toast');
                toast.textContent = 'Login successful! Redirecting...';
                toast.classList.add('show');
                
                setTimeout(() => {
                    window.location.href = 'admin.html';
                }, 1000);
            } else {
                // Show error
                errorMessage.classList.add('show');
                document.getElementById('password').value = '';
                document.getElementById('password').focus();
                
                // Re-enable button
                submitBtn.disabled = false;
                submitBtn.innerHTML = '<span class="btn-icon">🔓</span> Login';
                
                // Hide error after 3 seconds
                setTimeout(() => {
                    errorMessage.classList.remove('show');
                }, 3000);
            }
        } catch (error) {
            console.error('Login error:', error);
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<span class="btn-icon">🔓</span> Login';
            
            const toast = document.getElementById('toast');
            toast.textContent = 'An error occurred. Please try again.';
            toast.classList.add('show');
            setTimeout(() => toast.classList.remove('show'), 3000);
        }
    });
}
