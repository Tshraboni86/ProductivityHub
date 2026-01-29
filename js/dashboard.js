const API_URL_TASKS = 'http://localhost:3000/api/tasks';
const API_URL_NOTES = 'http://localhost:3000/api/notes';

let dashboardData = {
    tasks: [],
    notes: [],
    stats: {
        completedToday: 0,
        totalTasks: 0,
        goalProgress: 0,
        streak: 0
    }
};

// Initialize dashboard
async function initDashboard() {
    await loadDashboardData();
    if (getFromStorage('accessToken')) {
        updateStats();
        loadTodaysTasks();
        loadRecentNotes();
        updateProgressChart();
        startAutoRefresh();
    }
}

// Load data from the backend
async function loadDashboardData() {
    try {
        const profileResponse = await fetchWithAuth('http://localhost:3000/api/profile');
        if (!profileResponse.ok) throw new Error('Failed to load profile data.');
        const userProfile = await profileResponse.json();

        const tasksResponse = await fetchWithAuth(API_URL_TASKS);
        if (!tasksResponse.ok) throw new Error('Failed to load tasks.');
        dashboardData.tasks = await tasksResponse.json();

        const notesResponse = await fetchWithAuth(API_URL_NOTES);
        if (!notesResponse.ok) throw new Error('Failed to load notes.');
        dashboardData.notes = await notesResponse.json();

        const welcomeMessage = document.querySelector('.content-header h1');
        if (welcomeMessage && userProfile.FULLNAME) {
            welcomeMessage.textContent = `Welcome back, ${userProfile.FULLNAME}!`;
        }

    } catch (error) {
        console.error('Error loading dashboard data:', error);
        showToast(error.message, 'error');
    }
}

// Update statistics
function updateStats() {
    const tasks = dashboardData.tasks;
    const today = new Date().toDateString();
    
    const completedToday = tasks.filter(task => 
        task.COMPLETED === 1 && 
        task.COMPLETEDAT && 
        new Date(task.COMPLETEDAT).toDateString() === today
    ).length;
    
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter(task => task.COMPLETED === 1).length;
    const goalProgress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
    
    // Mock streak for now
    const streak = 7;
    
    updateStatCard('completedTasks', completedToday);
    updateStatCard('totalTasks', totalTasks);
    updateStatCard('goalProgress', goalProgress + '%');
    updateStatCard('streak', streak);
}

// Update individual stat card
function updateStatCard(elementId, value) {
    const element = document.getElementById(elementId);
    if (element) {
        element.textContent = value;
    }
}

// Load today's tasks
function loadTodaysTasks() {
    const container = document.getElementById('todaysTasks');
    if (!container) return;
    
    const today = new Date();
    const todayTasks = dashboardData.tasks.filter(task => {
        if (task.DUEDATE) {
            const dueDate = new Date(task.DUEDATE);
            
            return dueDate.getFullYear() === today.getFullYear() &&
                   dueDate.getMonth() === today.getMonth() &&
                   dueDate.getDate() === today.getDate() &&
                   task.COMPLETED === 0;
        }
        return false;
    });
    
    if (todayTasks.length === 0) {
        container.innerHTML = `<div class="empty-state"><div class="empty-state-icon">📅</div><h4>No tasks due today</h4><p>Great! You're all caught up.</p></div>`;
        return;
    }
    
    container.innerHTML = todayTasks.map(task => `
        <div class="task-item" data-task-id="${task.ID}">
            <div class="task-checkbox" onclick="toggleDashboardTask('${task.ID}')"></div>
            <div class="task-content">
                <div class="task-text">${task.TITLE}</div>
                <div class="task-category ${task.CATEGORY.toLowerCase()}">${task.CATEGORY}</div>
            </div>
        </div>
    `).join('');
}

// Toggle task completion from dashboard
async function toggleDashboardTask(taskId) {
    const task = dashboardData.tasks.find(t => t.ID === taskId);
    if (!task) return;

    try {
        await fetchWithAuth(`${API_URL_TASKS}/${taskId}`, {
            method: 'PUT',
            body: JSON.stringify({ completed: 1 })
        });
        task.COMPLETED = 1;
        task.COMPLETEDAT = new Date().toISOString();
        
        updateStats();
        loadTodaysTasks();
        updateProgressChart();
        showToast('Task completed!', 'success');
    } catch (error) {
        console.error('Error toggling task:', error);
        showToast('Error updating task.', 'error');
    }
}

// Update progress chart
function updateProgressChart() {
    const tasks = dashboardData.tasks;
    const barsContainer = document.querySelector('.chart-bars');
    const labelsContainer = document.querySelector('.chart-labels');
    if (!tasks || !barsContainer || !labelsContainer) return;

    // 1. Get data for the last 7 days
    const dailyData = [];
    for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        date.setHours(0, 0, 0, 0);

        const dayLabel = date.toLocaleDateString('en-US', { weekday: 'short' });
        
        const completedCount = tasks.filter(task => {
            if (task.COMPLETED === 1 && task.COMPLETEDAT) {
                const completedDate = new Date(task.COMPLETEDAT);
                return completedDate.getFullYear() === date.getFullYear() &&
                       completedDate.getMonth() === date.getMonth() &&
                       completedDate.getDate() === date.getDate();
            }
            return false;
        }).length;

        dailyData.push({ label: dayLabel, count: completedCount });
    }

    // 2. Calculate max count for scaling
    const maxCount = Math.max(...dailyData.map(d => d.count));

    // 3. Generate HTML for bars and labels
    let barsHTML = '';
    let labelsHTML = '';

    dailyData.forEach(data => {
        const barHeight = maxCount > 0 ? (data.count / maxCount) * 100 : 0;
        const displayHeight = Math.max(barHeight, 5); // Use a minimum height for visual feedback
        
        barsHTML += `<div class="bar" style="height: ${displayHeight}%;" title="${data.count} tasks on ${data.label}"></div>`;
        labelsHTML += `<span>${data.label}</span>`;
    });

    // 4. Update DOM
    barsContainer.innerHTML = barsHTML;
    labelsContainer.innerHTML = labelsHTML;
}

// Quick note functions
async function saveQuickNote() {
    const quickNoteTextarea = document.getElementById('quickNote');
    if (!quickNoteTextarea) return;
    
    const content = quickNoteTextarea.value.trim();
    if (!content) {
        showToast('Please enter some content for the note', 'warning');
        return;
    }
    
    const newNote = {
        title: content.split('\n')[0].substring(0, 50),
        content: content
    };

    try {
        const response = await fetchWithAuth(API_URL_NOTES, {
            method: 'POST',
            body: JSON.stringify(newNote)
        });
        const createdNote = await response.json();
        dashboardData.notes.unshift(createdNote);
        
        quickNoteTextarea.value = '';
        loadRecentNotes();
        showToast('Quick note saved!', 'success');
    } catch (error) {
        console.error('Error saving quick note:', error);
        showToast('Error saving note.', 'error');
    }
}

// Load recent notes
function loadRecentNotes() {
    const container = document.getElementById('recentNotes');
    if (!container) return;
    
    dashboardData.notes.sort((a, b) => new Date(b.UPDATEDAT) - new Date(a.UPDATEDAT));
    const recentNotes = dashboardData.notes.slice(0, 3);
    
    if (recentNotes.length === 0) {
        container.innerHTML = `<div class="empty-state"><div class="empty-state-icon">📝</div><p>No recent notes</p></div>`;
        return;
    }
    
    container.innerHTML = recentNotes.map(note => `
        <div class="note-item" onclick="openNote('${note.ID}')">
            <div class="note-title">${note.TITLE}</div>
            <div class="note-preview">${note.CONTENT ? note.CONTENT.substring(0, 100) + '...' : ''}</div>
            <div class="note-date">${formatDate(new Date(note.UPDATEDAT))}</div>
        </div>
    `).join('');
}

// Open note in notes page
function openNote(noteId) {
    sessionStorage.setItem('selectedNoteId', noteId);
    window.location.href = 'notes.html';
}

// Auto-refresh dashboard data
function startAutoRefresh() {
    setInterval(loadDashboardData, 60000); // Refresh every 60 seconds
}

// Initialize dashboard when page loads
document.addEventListener('DOMContentLoaded', initDashboard);
