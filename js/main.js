// Main JavaScript functions used across all pages

// ============================================================================
// GLOBAL CONFIGURATION
// ============================================================================

const APP_CONFIG = {
    name: 'ProductivityHub',
    version: '1.0.0',
    storagePrefix: 'ph_',
    defaultPreferences: {
        emailNotifications: true,
        darkMode: false,
        weeklyReports: true,
        timezone: 'utc'
    }
};

// ============================================================================
// Utility functions
// ============================================================================

function formatDate(date) {
    return new Intl.DateTimeFormat('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    }).format(date);
}

function formatTime(date) {
    return new Intl.DateTimeFormat('en-US', {
        hour: '2-digit',
        minute: '2-digit'
    }).format(date);
}

function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Local Storage helpers
function getFromStorage(key, defaultValue = null) {
    try {
        const item = localStorage.getItem(APP_CONFIG.storagePrefix + key);
        return item ? JSON.parse(item) : defaultValue;
    } catch (error) {
        console.error('Error reading from localStorage:', error);
        return defaultValue;
    }
}

function saveToStorage(key, value) {
    try {
        localStorage.setItem(APP_CONFIG.storagePrefix + key, JSON.stringify(value));
        return true;
    } catch (error) {
        console.error('Error saving to localStorage:', error);
        return false;
    }
}

// Navigation functions
function goHome() {
    window.location.href = 'index.html';
}

function goToDashboard() {
    window.location.href = 'dashboard.html';
}

function logout() {
    localStorage.removeItem(APP_CONFIG.storagePrefix + 'accessToken');
    window.location.href = 'index.html';
}

// Modal functions
function showModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'block';
        document.body.style.overflow = 'hidden';
    }
}

function hideModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'none';
        document.body.style.overflow = 'auto';
    }
}

function closeModal() {
    const modals = document.querySelectorAll('.modal');
    modals.forEach(modal => {
        modal.style.display = 'none';
    });
    document.body.style.overflow = 'auto';
}

// Click outside modal to close
document.addEventListener('click', function(event) {
    if (event.target.classList.contains('modal')) {
        closeModal();
    }
});

// Escape key to close modal
document.addEventListener('keydown', function(event) {
    if (event.key === 'Escape') {
        closeModal();
    }
});

// Toast notification system
function showToast(message, type = 'info', duration = 3000) {
    // Create toast element
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    
    // Add styles
    Object.assign(toast.style, {
        position: 'fixed',
        top: '20px',
        right: '20px',
        padding: '12px 20px',
        borderRadius: '8px',
        color: 'white',
        fontWeight: '500',
        fontSize: '14px',
        zIndex: '10000',
        opacity: '0',
        transform: 'translateY(-20px)',
        transition: 'all 0.3s ease',
        maxWidth: '400px',
        wordWrap: 'break-word'
    });
    
    // Set background color based on type
    const colors = {
        success: '#10b981',
        error: '#ef4444',
        warning: '#f59e0b',
        info: '#3b82f6'
    };
    toast.style.backgroundColor = colors[type] || colors.info;
    
    // Add to DOM
    document.body.appendChild(toast);
    
    // Animate in
    setTimeout(() => {
        toast.style.opacity = '1';
        toast.style.transform = 'translateY(0)';
    }, 100);
    
    // Animate out and remove
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(-20px)';
        setTimeout(() => {
            if (toast.parentNode) {
                toast.parentNode.removeChild(toast);
            }
        }, 300);
    }, duration);
}

// Form validation helpers
function validateEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}

function validateRequired(value) {
    return value && value.trim().length > 0;
}

// Data management functions
function initializeDefaultData() {
    // Initialize default tasks if none exist
    if (!getFromStorage('tasks')) {
        const defaultTasks = [
            {
                id: generateId(),
                title: 'Review project requirements',
                category: 'work',
                completed: false,
                createdAt: new Date().toISOString(),
                dueDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
            },
            {
                id: generateId(),
                title: 'Complete JavaScript assignment',
                category: 'study',
                completed: true,
                createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
                completedAt: new Date().toISOString()
            },
            {
                id: generateId(),
                title: 'Plan weekend activities',
                category: 'personal',
                completed: false,
                createdAt: new Date().toISOString()
            }
        ];
        saveToStorage('tasks', defaultTasks);
    }
    
    // Initialize default notes if none exist
    if (!getFromStorage('notes')) {
        const defaultNotes = [
            {
                id: generateId(),
                title: 'Welcome to ProductivityHub',
                content: 'Welcome to your productivity hub! Use this space for ideas, thoughts, and important information.',
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            },
            {
                id: generateId(),
                title: 'Project Ideas',
                content: 'Future project ideas:\n- Weather app\n- Portfolio website\n- Learn new framework\n- Practice animations',
                createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
                updatedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
            }
        ];
        saveToStorage('notes', defaultNotes);
    }
    
    // Initialize user preferences if none exist
    if (!getFromStorage('userPreferences')) {
        saveToStorage('userPreferences', APP_CONFIG.defaultPreferences);
    }
}

// Initialize default data when the page loads
document.addEventListener('DOMContentLoaded', function() {
    initializeDefaultData();
});

// Mobile sidebar toggle
function toggleSidebar() {
    const sidebar = document.querySelector('.sidebar');
    if (sidebar) {
        sidebar.classList.toggle('open');
    }
}

// Add mobile menu button if on mobile
function addMobileMenuButton() {
    if (window.innerWidth <= 768 && document.querySelector('.sidebar')) {
        const header = document.querySelector('.content-header');
        if (header && !header.querySelector('.mobile-menu-btn')) {
            const menuBtn = document.createElement('button');
            menuBtn.className = 'mobile-menu-btn btn btn-outline btn-small';
            menuBtn.innerHTML = '☰ Menu';
            menuBtn.onclick = toggleSidebar;
            header.insertBefore(menuBtn, header.firstChild);
        }
    }
}

// Handle window resize
window.addEventListener('resize', function() {
    addMobileMenuButton();
});

// Add mobile menu button on page load
document.addEventListener('DOMContentLoaded', function() {
    addMobileMenuButton();
});

async function fetchWithAuth(url, options = {}) {
    const token = getFromStorage('accessToken');

    const headers = {
        'Content-Type': 'application/json',
        ...options.headers,
    };

    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(url, { ...options, headers });

    if (response.status === 401 || response.status === 403) {
        // Token is invalid or expired, redirect to login
        showToast('Session expired. Please log in again.', 'error');
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 2000);
        return Promise.reject(new Error('Unauthorized'));
    }

    return response;
}
