async function initProfile() {
    if (!getFromStorage('accessToken')) {
        window.location.href = 'index.html';
        return;
    }

    try {
        // 1. Fetch Profile Data
        const profileRes = await fetchWithAuth('http://localhost:3000/api/profile');
        if (!profileRes.ok) throw new Error('Failed to load profile data.');
        const user = await profileRes.json();
        populateProfileForm(user);

        // 2. Fetch Tasks Data
        const tasksRes = await fetchWithAuth('http://localhost:3000/api/tasks');
        if (!tasksRes.ok) throw new Error('Failed to load tasks.');
        const tasks = await tasksRes.json();

        // 3. Fetch Notes Data
        const notesRes = await fetchWithAuth('http://localhost:3000/api/notes');
        if (!notesRes.ok) throw new Error('Failed to load notes.');
        const notes = await notesRes.json();

        // 4. Update UI with all data
        updateStatsDisplay(user, tasks, notes);
        setupEventListeners();

    } catch (error) {
        console.error('Error initializing profile:', error);
        showToast(error.message, 'error');
    }
}

function populateProfileForm(user) {
    if (!user) return;
    document.getElementById('fullName').value = user.FULLNAME || '';
    document.getElementById('email').value = user.EMAIL || '';
}

function updateStatsDisplay(user, tasks, notes) {
    const totalTasksCompleted = tasks.filter(task => task.COMPLETED === 1).length;
    const notesCreated = notes.length;
    const daysActive = user.CREATEDAT ? Math.max(1, Math.floor((new Date() - new Date(user.CREATEDAT)) / (1000 * 60 * 60 * 24))) : 0;

    document.querySelector('[data-stat="tasks-completed"]').textContent = totalTasksCompleted;
    document.querySelector('[data-stat="days-active"]').textContent = daysActive;
    document.querySelector('[data-stat="notes-created"]').textContent = notesCreated;
    document.querySelector('[data-stat="current-streak"]').textContent = `0 days`; // Mocked
}

async function saveProfile(event) {
    event.preventDefault();
    const fullName = document.getElementById('fullName').value.trim();
    const email = document.getElementById('email').value.trim();

    if (!validateRequired(fullName) || !validateEmail(email)) {
        showToast('Please provide a valid full name and email.', 'error');
        return;
    }

    const button = event.target.querySelector('button[type="submit"]');
    button.textContent = 'Saving...';
    button.disabled = true;

    try {
        const response = await fetchWithAuth('http://localhost:3000/api/profile', {
            method: 'PUT',
            body: JSON.stringify({ fullName, email })
        });

        if (!response.ok) {
            const errData = await response.json();
            throw new Error(errData.error || 'Could not update profile.');
        }

        showToast('Profile updated successfully!', 'success');
    } catch (error) {
        showToast(error.message, 'error');
    } finally {
        button.textContent = 'Save Changes';
        button.disabled = false;
    }
}

function setupEventListeners() {
    const profileForm = document.querySelector('.profile-form');
    if(profileForm) {
        profileForm.addEventListener('submit', saveProfile);
    }
}

document.addEventListener('DOMContentLoaded', initProfile);
