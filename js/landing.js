// Landing page specific JavaScript

// Authentication modal functions
function showLogin() {
    const authContent = document.getElementById('authContent');
    authContent.innerHTML = `
        <h2>Welcome Back</h2>
        <p style="margin-bottom: 2rem; color: var(--text-secondary);">Sign in to your ProductivityHub account</p>
        <form class="auth-form" onsubmit="handleLogin(event)">
            <div class="form-group">
                <label for="loginEmail">Email Address</label>
                <input type="email" id="loginEmail" class="form-input" required placeholder="your@email.com">
            </div>
            <div class="form-group">
                <label for="loginPassword">Password</label>
                <input type="password" id="loginPassword" class="form-input" required placeholder="Your password">
            </div>
            <div class="form-group">
                <label class="checkbox-label">
                    <input type="checkbox" id="rememberMe">
                    <span class="checkmark"></span>
                    Remember me
                </label>
            </div>
            <button type="submit" class="btn btn-primary" style="width: 100%; margin-bottom: 1rem;">Sign In</button>
            <div style="text-align: center;">
                <a href="#" onclick="showSignup()" style="color: var(--primary-600); text-decoration: none;">Don't have an account? Sign up</a>
            </div>
        </form>
    `;
    showModal('authModal');
}

function showSignup() {
    const authContent = document.getElementById('authContent');
    authContent.innerHTML = `
        <h2>Get Started</h2>
        <p style="margin-bottom: 2rem; color: var(--text-secondary);">Create your ProductivityHub account</p>
        <form class="auth-form" onsubmit="handleSignup(event)">
            <div class="form-group">
                <label for="signupName">Full Name</label>
                <input type="text" id="signupName" class="form-input" required placeholder="Your full name">
            </div>
            <div class="form-group">
                <label for="signupEmail">Email Address</label>
                <input type="email" id="signupEmail" class="form-input" required placeholder="your@email.com">
            </div>
            <div class="form-group">
                <label for="signupPassword">Password</label>
                <input type="password" id="signupPassword" class="form-input" required placeholder="Choose a strong password">
            </div>
            <div class="form-group">
                <label for="confirmPassword">Confirm Password</label>
                <input type="password" id="confirmPassword" class="form-input" required placeholder="Confirm your password">
            </div>
            <div class="form-group">
                <label class="checkbox-label">
                    <input type="checkbox" id="agreeTerms" required>
                    <span class="checkmark"></span>
                    I agree to the Terms of Service and Privacy Policy
                </label>
            </div>
            <button type="submit" class="btn btn-primary" style="width: 100%; margin-bottom: 1rem;">Create Account</button>
            <div style="text-align: center;">
                <a href="#" onclick="showLogin()" style="color: var(--primary-600); text-decoration: none;">Already have an account? Sign in</a>
            </div>
        </form>
    `;
    showModal('authModal');
}

async function handleLogin(event) {
    event.preventDefault();
    
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    
    if (!validateEmail(email) || !validateRequired(password)) {
        showToast('Please enter a valid email and password', 'error');
        return;
    }
    
    const button = event.target.querySelector('button[type="submit"]');
    button.textContent = 'Signing In...';
    button.disabled = true;

    try {
        const response = await fetch('http://localhost:3000/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Login failed');
        }

        saveToStorage('accessToken', data.accessToken);
        showToast('Welcome back! Redirecting to dashboard...', 'success');
        closeModal();
        
        setTimeout(() => {
            goToDashboard();
        }, 1500);

    } catch (error) {
        showToast(error.message, 'error');
        button.textContent = 'Sign In';
        button.disabled = false;
    }
}

async function handleSignup(event) {
    event.preventDefault();
    
    const name = document.getElementById('signupName').value;
    const email = document.getElementById('signupEmail').value;
    const password = document.getElementById('signupPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    
    if (!validateRequired(name) || !validateEmail(email) || password.length < 6 || password !== confirmPassword) {
        showToast('Please fill out all fields correctly', 'error');
        return;
    }
    
    const button = event.target.querySelector('button[type="submit"]');
    button.textContent = 'Creating Account...';
    button.disabled = true;

    try {
        const response = await fetch('http://localhost:3000/api/auth/signup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ fullName: name, email, password })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Signup failed');
        }

        saveToStorage('accessToken', data.accessToken);
        showToast('Account created successfully! Redirecting to dashboard...', 'success');
        closeModal();
        
        setTimeout(() => {
            goToDashboard();
        }, 1500);

    } catch (error) {
        showToast(error.message, 'error');
        button.textContent = 'Create Account';
        button.disabled = false;
    }
}

// Smooth scrolling for anchor links
document.addEventListener('DOMContentLoaded', function() {
    const links = document.querySelectorAll('a[href^="#"]');
    links.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
});

// Navbar scroll effect
window.addEventListener('scroll', function() {
    const navbar = document.querySelector('.navbar');
    if (navbar) {
        if (window.scrollY > 50) {
            navbar.style.backgroundColor = 'rgba(255, 255, 255, 0.98)';
            navbar.style.boxShadow = '0 4px 6px -1px rgba(0, 0, 0, 0.1)';
        } else {
            navbar.style.backgroundColor = 'rgba(255, 255, 255, 0.95)';
            navbar.style.boxShadow = 'none';
        }
    }
});

// Feature cards animation on scroll
function animateOnScroll() {
    const cards = document.querySelectorAll('.feature-card');
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
            }
        });
    }, {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    });

    cards.forEach(card => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(30px)';
        card.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
        observer.observe(card);
    });
}

// Initialize animations when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    animateOnScroll();
});