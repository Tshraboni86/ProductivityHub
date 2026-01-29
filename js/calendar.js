const API_URL_TASKS = 'http://localhost:3000/api/tasks';

let calendarData = {
    currentDate: new Date(),
    selectedDate: null,
    tasks: []
};

const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
];

// Initialize calendar
async function initCalendar() {
    await loadTasks();
    renderCalendar();
    updateCurrentMonthDisplay();
    
    // Auto-select today
    const today = new Date();
    selectDate(today.toISOString());
}

// Load tasks from the backend
async function loadTasks() {
    try {
        const response = await fetchWithAuth(API_URL_TASKS);
        if (!response.ok) throw new Error('Failed to load tasks');
        calendarData.tasks = await response.json();
    } catch (error) {
        console.error('Error loading tasks:', error);
        showToast('Error loading tasks. Please try again later.', 'error');
    }
}

// Navigate to previous month
function previousMonth() {
    calendarData.currentDate.setMonth(calendarData.currentDate.getMonth() - 1);
    renderCalendar();
    updateCurrentMonthDisplay();
}

// Navigate to next month
function nextMonth() {
    calendarData.currentDate.setMonth(calendarData.currentDate.getMonth() + 1);
    renderCalendar();
    updateCurrentMonthDisplay();
}

// Go to today
function goToToday() {
    calendarData.currentDate = new Date();
    selectDate(new Date().toISOString());
}

// Update current month display
function updateCurrentMonthDisplay() {
    const currentMonthElement = document.getElementById('currentMonth');
    if (currentMonthElement) {
        const monthYear = `${monthNames[calendarData.currentDate.getMonth()]} ${calendarData.currentDate.getFullYear()}`;
        currentMonthElement.textContent = monthYear;
    }
}

// Render calendar
function renderCalendar() {
    const calendarDays = document.getElementById('calendarDays');
    if (!calendarDays) return;
    
    const year = calendarData.currentDate.getFullYear();
    const month = calendarData.currentDate.getMonth();
    
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();
    
    const prevMonth = new Date(year, month, 0);
    const daysInPrevMonth = prevMonth.getDate();
    
    let calendarHTML = '';
    
    for (let i = startingDayOfWeek - 1; i >= 0; i--) {
        const day = daysInPrevMonth - i;
        const date = new Date(year, month - 1, day);
        calendarHTML += createDayElement(date, true);
    }
    
    for (let day = 1; day <= daysInMonth; day++) {
        const date = new Date(year, month, day);
        calendarHTML += createDayElement(date, false);
    }
    
    const totalCells = (startingDayOfWeek + daysInMonth);
    const remainingCells = totalCells <= 35 ? 35 - totalCells : 42 - totalCells;
    
    for (let day = 1; day <= remainingCells; day++) {
        const date = new Date(year, month + 1, day);
        calendarHTML += createDayElement(date, true);
    }
    
    calendarDays.innerHTML = calendarHTML;
}

// Create day element
function createDayElement(date, isOtherMonth) {
    const today = new Date();
    const isToday = date.toDateString() === today.toDateString();
    const isSelected = calendarData.selectedDate && date.toDateString() === calendarData.selectedDate.toDateString();
    
    const dayTasks = getTasksForDate(date);
    const hasTasks = dayTasks.length > 0;
    
    let classes = 'calendar-day';
    if (isOtherMonth) classes += ' other-month';
    if (isToday) classes += ' today';
    if (isSelected) classes += ' selected';
    
    const taskDots = dayTasks.slice(0, 3).map(task => 
        `<div class="task-dot ${task.CATEGORY.toLowerCase()}"></div>`
    ).join('');
    
    return `
        <div class="${classes}" onclick="selectDate('${date.toISOString()}')">
            <div class="day-number">${date.getDate()}</div>
            <div class="day-tasks-preview">${taskDots}</div>
        </div>
    `;
}

// Get tasks for a specific date
function getTasksForDate(date) {
    const dateString = date.toDateString();
    return calendarData.tasks.filter(task => {
        if (task.DUEDATE) {
            return new Date(task.DUEDATE).toDateString() === dateString;
        }
        return new Date(task.CREATEDAT).toDateString() === dateString;
    });
}

// Select a date
function selectDate(dateString) {
    calendarData.selectedDate = new Date(dateString);
    if (calendarData.selectedDate.getMonth() !== calendarData.currentDate.getMonth()) {
        calendarData.currentDate = new Date(calendarData.selectedDate);
        updateCurrentMonthDisplay();
    }
    renderCalendar();
    showDayTasks(calendarData.selectedDate);
}

// Show tasks for the selected day
function showDayTasks(date) {
    const selectedDateElement = document.getElementById('selectedDate');
    const dayTasksElement = document.getElementById('dayTasks');
    if (!selectedDateElement || !dayTasksElement) return;

    const dateString = formatDate(date);
    const isToday = date.toDateString() === new Date().toDateString();
    selectedDateElement.textContent = isToday ? `Today (${dateString})` : dateString;
    
    const dayTasks = getTasksForDate(date);
    
    if (dayTasks.length === 0) {
        dayTasksElement.innerHTML = '<p class="no-tasks">No tasks for this day</p>';
        return;
    }
    
    dayTasksElement.innerHTML = dayTasks.map(task => {
        const isCompleted = task.COMPLETED === 1;
        return `
            <div class="day-task-item">
                <div class="day-task-checkbox ${isCompleted ? 'completed' : ''}" onclick="toggleTaskFromCalendar(${task.ID})"></div>
                <div class="day-task-content">
                    <div class="day-task-title ${isCompleted ? 'completed' : ''}">${task.TITLE}</div>
                    <div class="day-task-category ${task.CATEGORY.toLowerCase()}">${task.CATEGORY}</div>
                </div>
            </div>
        `;
    }).join('');
}

// Toggle task completion from the calendar view
async function toggleTaskFromCalendar(taskId) {
    const task = calendarData.tasks.find(t => t.ID === taskId);
    if (!task) return;

    const newCompletedStatus = task.COMPLETED === 1 ? 0 : 1;

    try {
        await fetchWithAuth(`${API_URL_TASKS}/${taskId}`, {
            method: 'PUT',
            body: JSON.stringify({ completed: newCompletedStatus })
        });
        task.COMPLETED = newCompletedStatus;
        
        renderCalendar();
        if (calendarData.selectedDate) {
            showDayTasks(calendarData.selectedDate);
        }
        
        const action = newCompletedStatus === 1 ? 'completed' : 'uncompleted';
        showToast(`Task ${action}!`, 'success');
    } catch (error) {
        console.error('Error toggling task:', error);
        showToast('Error updating task. Please try again later.', 'error');
    }
}

// Initialize calendar when page loads
document.addEventListener('DOMContentLoaded', initCalendar);
