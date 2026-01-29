const API_URL_NOTES = 'http://localhost:3000/api/notes';

let notesData = {
    notes: [],
    currentNoteId: null,
    autoSaveTimer: null
};

// Initialize notes page
async function initNotes() {
    await loadNotes();
    renderNotesList();
    setupAutoSave();
    
    const selectedNoteId = sessionStorage.getItem('selectedNoteId');
    if (selectedNoteId) {
        selectNote(selectedNoteId);
        sessionStorage.removeItem('selectedNoteId');
    } else if (notesData.notes.length > 0) {
        selectNote(notesData.notes[0].ID);
    } else {
        showEmptyEditor();
    }
}

// Load notes from the backend
async function loadNotes() {
    try {
        const response = await fetchWithAuth(API_URL_NOTES);
        notesData.notes = await response.json();
    } catch (error) {
        console.error('Error loading notes:', error);
        showToast('Error loading notes. Please try again later.', 'error');
    }
}

// Create new note
async function createNewNote() {
    const newNote = { title: 'Untitled Note', content: '' };

    try {
        const response = await fetchWithAuth(API_URL_NOTES, {
            method: 'POST',
            body: JSON.stringify(newNote)
        });
        const createdNote = await response.json();
        notesData.notes.unshift(createdNote);
        renderNotesList();
        selectNote(createdNote.ID);
        
        const titleInput = document.getElementById('noteTitle');
        if (titleInput) {
            titleInput.select();
        }
        
        showToast('New note created!', 'success');
    } catch (error) {
        console.error('Error creating new note:', error);
        showToast('Error creating note. Please try again later.', 'error');
    }
}

// Select note
function selectNote(noteId) {
    const note = notesData.notes.find(n => n.ID === Number(noteId));
    if (!note) return;
    
    notesData.currentNoteId = note.ID;
    
    document.querySelectorAll('.note-list-item').forEach(item => {
        item.classList.remove('active');
    });
    const selectedItem = document.querySelector(`[data-note-id="${noteId}"]`);
    if (selectedItem) {
        selectedItem.classList.add('active');
    }
    
    document.getElementById('noteTitle').value = note.TITLE;
    document.getElementById('noteContent').value = note.CONTENT;
    document.getElementById('deleteBtn').style.display = 'block';
    
    updateWordCount();
    updateSaveStatus('All changes saved');
}

// Save current note
async function saveCurrentNote() {
    if (!notesData.currentNoteId) return;
    
    const note = notesData.notes.find(n => n.ID === notesData.currentNoteId);
    if (!note) return;
    
    const title = document.getElementById('noteTitle').value.trim() || 'Untitled Note';
    const content = document.getElementById('noteContent').value;

    try {
        await fetchWithAuth(`${API_URL_NOTES}/${notesData.currentNoteId}`, {
            method: 'PUT',
            body: JSON.stringify({ title, content })
        });
        note.TITLE = title;
        note.CONTENT = content;
        note.UPDATEDAT = new Date().toISOString(); // Manually update timestamp for immediate UI feedback
        renderNotesList();
        
        const selectedItem = document.querySelector(`[data-note-id="${notesData.currentNoteId}"]`);
        if (selectedItem) {
            selectedItem.classList.add('active');
        }
        
        updateSaveStatus('Saved');
        showToast('Note saved!', 'success');
    } catch (error) {
        console.error('Error saving note:', error);
        showToast('Error saving note. Please try again later.', 'error');
    }
}

// Delete current note
async function deleteCurrentNote() {
    if (!notesData.currentNoteId) return;
    
    const note = notesData.notes.find(n => n.ID === notesData.currentNoteId);
    if (!note) return;
    
    if (!confirm(`Are you sure you want to delete "${note.TITLE}"?`)) {
        return;
    }
    
    try {
        await fetchWithAuth(`${API_URL_NOTES}/${notesData.currentNoteId}`, { method: 'DELETE' });
        notesData.notes = notesData.notes.filter(n => n.ID !== notesData.currentNoteId);
        renderNotesList();
        
        if (notesData.notes.length > 0) {
            selectNote(notesData.notes[0].ID);
        } else {
            showEmptyEditor();
        }
        
        showToast('Note deleted!', 'success');
    } catch (error) {
        console.error('Error deleting note:', error);
        showToast('Error deleting note. Please try again later.', 'error');
    }
}

// Render notes list
function renderNotesList() {
    const notesList = document.getElementById('notesList');
    if (!notesList) return;
    
    if (notesData.notes.length === 0) {
        notesList.innerHTML = `<div class="empty-notes"><div class="empty-notes-icon">📝</div><p>No notes yet. Create your first note!</p></div>`;
        return;
    }
    
    // Sort notes by most recently updated
    notesData.notes.sort((a, b) => new Date(b.UPDATEDAT) - new Date(a.UPDATEDAT));

    notesList.innerHTML = notesData.notes.map(note => {
        const preview = note.CONTENT ? (note.CONTENT.length > 100 ? note.CONTENT.substring(0, 100) + '...' : note.CONTENT) : 'No content';
            
        return `
            <div class="note-list-item" data-note-id="${note.ID}" onclick="selectNote('${note.ID}')">
                <div class="note-list-title">${note.TITLE}</div>
                <div class="note-list-preview">${preview}</div>
                <div class="note-list-date">${formatDate(new Date(note.UPDATEDAT))}</div>
            </div>
        `;
    }).join('');
}

// Show empty editor
function showEmptyEditor() {
    notesData.currentNoteId = null;
    document.getElementById('noteTitle').value = '';
    document.getElementById('noteContent').value = '';
    document.getElementById('deleteBtn').style.display = 'none';
    updateWordCount();
    updateSaveStatus('');
}

// Setup auto-save
function setupAutoSave() {
    const titleInput = document.getElementById('noteTitle');
    const contentTextarea = document.getElementById('noteContent');
    
    if (titleInput) {
        titleInput.addEventListener('input', handleNoteChange);
    }
    
    if (contentTextarea) {
        contentTextarea.addEventListener('input', handleNoteChange);
    }
}

// Handle note changes
function handleNoteChange() {
    if (!notesData.currentNoteId) return;
    
    updateWordCount();
    updateSaveStatus('Saving...', 'saving');
    
    if (notesData.autoSaveTimer) {
        clearTimeout(notesData.autoSaveTimer);
    }
    
    notesData.autoSaveTimer = setTimeout(() => {
        autoSaveNote();
    }, 1000);
}

// Auto-save note
async function autoSaveNote() {
    if (!notesData.currentNoteId) return;
    
    const note = notesData.notes.find(n => n.ID === notesData.currentNoteId);
    if (!note) return;
    
    const title = document.getElementById('noteTitle').value.trim() || 'Untitled Note';
    const content = document.getElementById('noteContent').value;
    
    if (note.TITLE === title && note.CONTENT === content) {
        updateSaveStatus('All changes saved');
        return;
    }

    try {
        await fetchWithAuth(`${API_URL_NOTES}/${notesData.currentNoteId}`, {
            method: 'PUT',
            body: JSON.stringify({ title, content })
        });
        note.TITLE = title;
        note.CONTENT = content;
        note.UPDATEDAT = new Date().toISOString(); // Manually update timestamp for immediate UI feedback
        renderNotesList();
        
        const selectedItem = document.querySelector(`[data-note-id="${notesData.currentNoteId}"]`);
        if (selectedItem) {
            selectedItem.classList.add('active');
        }
        
        updateSaveStatus('All changes saved');
        showAutoSaveIndicator();
    } catch (error) {
        console.error('Error auto-saving note:', error);
        updateSaveStatus('Error saving', 'error');
    }
}

// Update word count
function updateWordCount() {
    const content = document.getElementById('noteContent').value;
    const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0;
    const charCount = content.length;
    
    document.getElementById('wordCount').textContent = `${wordCount} words, ${charCount} characters`;
}

// Update save status
function updateSaveStatus(message, type = 'success') {
    const saveStatus = document.getElementById('saveStatus');
    if (saveStatus) {
        saveStatus.textContent = message;
        saveStatus.className = `save-status ${type}`;
    }
}

// Show auto-save indicator
function showAutoSaveIndicator() {
    let indicator = document.querySelector('.auto-save-indicator');
    if (!indicator) {
        indicator = document.createElement('div');
        indicator.className = 'auto-save-indicator';
        document.body.appendChild(indicator);
    }
    
    indicator.textContent = 'Auto-saved';
    indicator.classList.add('show');
    
    setTimeout(() => {
        indicator.classList.remove('show');
    }, 2000);
}

// Search notes
function searchNotes(query) {
    if (!query.trim()) {
        renderNotesList();
        return;
    }
    
    const filteredNotes = notesData.notes.filter(note =>
        note.TITLE.toLowerCase().includes(query.toLowerCase()) ||
        (note.CONTENT && note.CONTENT.toLowerCase().includes(query.toLowerCase()))
    );
    
    const notesList = document.getElementById('notesList');
    if (filteredNotes.length === 0) {
        notesList.innerHTML = `<div class="empty-notes"><div class="empty-notes-icon">🔍</div><p>No notes found matching "${query}"</p></div>`;
        return;
    }
    
    notesList.innerHTML = filteredNotes.map(note => {
        const preview = note.CONTENT ? (note.CONTENT.length > 100 ? note.CONTENT.substring(0, 100) + '...' : note.CONTENT) : 'No content';
            
        return `
            <div class="note-list-item" data-note-id="${note.ID}" onclick="selectNote('${note.ID}')">
                <div class="note-list-title">${note.TITLE}</div>
                <div class="note-list-preview">${preview}</div>
                <div class="note-list-date">${formatDate(new Date(note.UPDATEDAT))}</div>
            </div>
        `;
    }).join('');
}

// Keyboard shortcuts
document.addEventListener('keydown', function(event) {
    if ((event.ctrlKey || event.metaKey) && event.key === 'n') {
        event.preventDefault();
        createNewNote();
    }
    
    if ((event.ctrlKey || event.metaKey) && event.key === 's') {
        event.preventDefault();
        saveCurrentNote();
    }
    
    if ((event.ctrlKey || event.metaKey) && event.key === 'd') {
        event.preventDefault();
        deleteCurrentNote();
    }
    
    if (event.key === 'Escape') {
        document.getElementById('noteContent').blur();
        document.getElementById('noteTitle').blur();
    }
});

// Export note as text file
function exportNote() {
    if (!notesData.currentNoteId) {
        showToast('No note selected to export', 'warning');
        return;
    }
    
    const note = notesData.notes.find(n => n.ID === notesData.currentNoteId);
    if (!note) return;
    
    const content = `${note.TITLE}\n\n${note.CONTENT}`;
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = `${note.TITLE.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.txt`;
    link.click();
    
    URL.revokeObjectURL(url);
    showToast('Note exported!', 'success');
}

// Initialize when page loads
document.addEventListener('DOMContentLoaded', async function() {
    await initNotes();
});
