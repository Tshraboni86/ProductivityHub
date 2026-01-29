const API_URL = 'http://localhost:3000/api/tasks';

let tasksData = {
    tasks: [],
    currentFilter: 'all',
    editingTaskId: null
};

// Initialize tasks page
async function initTasks() {
    await loadTasks();
    renderTasks();
    updateTaskCounts();
    setupEventListeners();
}

// Load tasks from the backend
async function loadTasks() {
    try {
        const response = await fetchWithAuth(API_URL);
        if (!response.ok) throw new Error('Failed to load tasks');
        tasksData.tasks = await response.json();
    } catch (error) {
        console.error('Error loading tasks:', error);
        showToast('Error loading tasks. Please try again later.', 'error');
    }
}

// Add new task
async function addTask() {
    const titleInput = document.getElementById('newTaskInput');
    const categorySelect = document.getElementById('taskCategory');
    const dueDateInput = document.getElementById('taskDueDate');
    const title = titleInput.value.trim();
    const category = categorySelect.value;
    const dueDate = dueDateInput.value;

    if (!title) {
        showToast('Please enter a task title', 'warning');
        titleInput.focus();
        return;
    }

    try {
        const response = await fetchWithAuth(API_URL, {
            method: 'POST',
            body: JSON.stringify({ title, category, dueDate })
        });
        if (!response.ok) throw new Error('Failed to add task');
        const createdTask = await response.json();
        tasksData.tasks.unshift(createdTask);

        titleInput.value = '';
        categorySelect.selectedIndex = 0;
        dueDateInput.value = '';
        renderTasks();
        updateTaskCounts();
        showToast('Task added successfully!', 'success');
        titleInput.focus();
    } catch (error) {
        console.error('Error adding task:', error);
        showToast('Error adding task. Please try again later.', 'error');
    }
}

// Toggle task completion
async function toggleTask(taskId) {
    const task = tasksData.tasks.find(t => t.ID === taskId);
    if (!task) return;

    const newCompletedStatus = task.COMPLETED === 1 ? 0 : 1;

    try {
        await fetchWithAuth(`${API_URL}/${taskId}`, {
            method: 'PUT',
            body: JSON.stringify({ completed: newCompletedStatus })
        });
        task.COMPLETED = newCompletedStatus;
        renderTasks();
        updateTaskCounts();
        
        const action = newCompletedStatus === 1 ? 'completed' : 'marked as pending';
        showToast(`Task ${action}!`, 'success');
    } catch (error) {
        console.error('Error toggling task:', error);
        showToast('Error updating task. Please try again later.', 'error');
    }
}

// Delete task
async function deleteTask(taskId) {
    if (!confirm('Are you sure you want to delete this task?')) return;
    
    try {
        await fetchWithAuth(`${API_URL}/${taskId}`, { method: 'DELETE' });
        tasksData.tasks = tasksData.tasks.filter(t => t.ID !== taskId);
        renderTasks();
        updateTaskCounts();
        showToast('Task deleted!', 'success');
    } catch (error) {
        console.error('Error deleting task:', error);
        showToast('Error deleting task. Please try again later.', 'error');
    }
}

// Edit task
function editTask(taskId) {
    const task = tasksData.tasks.find(t => t.ID === taskId);
    if (!task) return;
    
    tasksData.editingTaskId = taskId;
    document.getElementById('editTaskTitle').value = task.TITLE;
    document.getElementById('editTaskCategory').value = task.CATEGORY;
    document.getElementById('editTaskDueDate').value = task.DUEDATE ? new Date(task.DUEDATE).toISOString().split('T')[0] : '';
    showModal('taskModal');
}

// Save edited task
async function saveTask() {
    if (!tasksData.editingTaskId) return;
    
    const title = document.getElementById('editTaskTitle').value.trim();
    const category = document.getElementById('editTaskCategory').value;
    const dueDate = document.getElementById('editTaskDueDate').value;
    
    if (!title) {
        showToast('Please enter a task title', 'warning');
        return;
    }
    
    const task = tasksData.tasks.find(t => t.ID === tasksData.editingTaskId);
    if (task) {
        try {
            await fetchWithAuth(`${API_URL}/${tasksData.editingTaskId}`, {
                method: 'PUT',
                body: JSON.stringify({ title, category, dueDate })
            });
            task.TITLE = title;
            task.CATEGORY = category;
            task.DUEDATE = dueDate;
            renderTasks();
            updateTaskCounts();
            showToast('Task updated successfully!', 'success');
        } catch (error) {
            console.error('Error saving task:', error);
            showToast('Error saving task. Please try again later.', 'error');
        }
    }
    
    closeTaskModal();
}

// Close task modal
function closeTaskModal() {
    hideModal('taskModal');
    tasksData.editingTaskId = null;
    document.getElementById('editTaskTitle').value = '';
    document.getElementById('editTaskCategory').selectedIndex = 0;
}

// Filter tasks
function filterTasks(filter) {
    tasksData.currentFilter = filter;
    document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelector(`[data-filter="${filter}"]`).classList.add('active');
    renderTasks();
}

// Render tasks
function renderTasks() {
    const pendingContainer = document.getElementById('pendingTasks');
    const completedContainer = document.getElementById('completedTasks');
    if (!pendingContainer || !completedContainer) return;

    let filteredTasks = tasksData.tasks;
    if (tasksData.currentFilter !== 'all') {
        if (tasksData.currentFilter === 'pending') {
            filteredTasks = tasksData.tasks.filter(t => t.COMPLETED === 0);
        } else if (tasksData.currentFilter === 'completed') {
            filteredTasks = tasksData.tasks.filter(t => t.COMPLETED === 1);
        } else {
            filteredTasks = tasksData.tasks.filter(t => t.CATEGORY === tasksData.currentFilter);
        }
    }
    
    const pendingTasks = filteredTasks.filter(t => t.COMPLETED === 0);
    const completedTasks = filteredTasks.filter(t => t.COMPLETED === 1);
    
    pendingContainer.innerHTML = pendingTasks.length === 0
        ? `<div class="empty-state"><div class="empty-state-icon">✅</div><h4>No pending tasks</h4><p>All caught up! Add a new task to get started.</p></div>`
        : pendingTasks.map(createTaskElement).join('');
    
    completedContainer.innerHTML = completedTasks.length === 0
        ? `<div class="empty-state"><div class="empty-state-icon">🎉</div><h4>No completed tasks</h4><p>Complete some tasks to see them here.</p></div>`
        : completedTasks.map(createTaskElement).join('');
}

// Create task element HTML
function createTaskElement(task) {
    const createdDate = formatDate(new Date(task.CREATEDAT));
    const dueDate = task.DUEDATE ? formatDate(new Date(task.DUEDATE)) : '';
    const isCompleted = task.COMPLETED === 1;
    
    return `
        <div class="task-item ${isCompleted ? 'completed' : ''}" data-task-id="${task.ID}">
            <div class="task-checkbox ${isCompleted ? 'completed' : ''}" onclick="toggleTask(${task.ID})"></div>
            <div class="task-content">
                <div class="task-title ${isCompleted ? 'completed' : ''}">${task.TITLE}</div>
                <div class="task-meta">
                    <span class="task-category ${task.CATEGORY}">${task.CATEGORY}</span>
                    <span class="task-date">Created: ${createdDate}</span>
                    ${dueDate ? `<span class="task-date">Due: ${dueDate}</span>` : ''}
                </div>
            </div>
            <div class="task-actions">
                <button class="task-action-btn" onclick="editTask(${task.ID})" title="Edit task">✏️</button>
                <button class="task-action-btn delete" onclick="deleteTask(${task.ID})" title="Delete task">🗑️</button>
            </div>
        </div>
    `;
}

// Update task counts
function updateTaskCounts() {
    const pendingCount = tasksData.tasks.filter(t => t.COMPLETED === 0).length;
    const completedCount = tasksData.tasks.filter(t => t.COMPLETED === 1).length;
    
    document.getElementById('pendingCount').textContent = pendingCount;
    document.getElementById('completedCount').textContent = completedCount;
}

// Setup event listeners
function setupEventListeners() {
    document.getElementById('newTaskInput').addEventListener('keypress', e => {
        if (e.key === 'Enter') {
            e.preventDefault();
            addTask();
        }
    });
    
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', () => filterTasks(btn.dataset.filter));
    });
    
    document.getElementById('taskModal').addEventListener('keypress', e => {
        if (e.key === 'Enter' && e.target.tagName === 'INPUT') {
            e.preventDefault();
            saveTask();
        }
    });
}

// Keyboard shortcuts
document.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'n') {
        event.preventDefault();
        document.getElementById('newTaskInput').focus();
    }
    if (event.key === 'Escape') {
        closeTaskModal();
    }
});

// Initialize when page loads
document.addEventListener('DOMContentLoaded', initTasks);
