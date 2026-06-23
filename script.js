// ===== État de l'application =====
let tasks = [];
let currentFilter = 'all';
let hasUnsavedChanges = false;
let editingId = null;

// ===== Éléments du DOM =====
const taskInput = document.getElementById('taskInput');
const prioritySelect = document.getElementById('prioritySelect');
const addBtn = document.getElementById('addBtn');
const tasksList = document.getElementById('tasksList');
const countActive = document.getElementById('countActive');
const saveBar = document.getElementById('saveBar');
const saveBtn = document.getElementById('saveBtn');
const clearAllBtn = document.getElementById('clearAllBtn');
const modalOverlay = document.getElementById('modalOverlay');
const modalCancel = document.getElementById('modalCancel');
const modalConfirm = document.getElementById('modalConfirm');
const toastContainer = document.getElementById('toastContainer');

// ===== Particules flottantes =====
function createParticles() {
    const container = document.getElementById('particles');
    for (let i = 0; i < 35; i++) {
        const p = document.createElement('div');
        p.classList.add('particle');
        p.style.left = Math.random() * 100 + '%';
        const size = Math.random() * 3 + 1.5;
        p.style.width = size + 'px';
        p.style.height = size + 'px';
        p.style.animationDuration = (Math.random() * 14 + 8) + 's';
        p.style.animationDelay = (Math.random() * 12) + 's';
        p.style.opacity = 0;
        container.appendChild(p);
    }
}
createParticles();

// ===== Toast =====
function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.classList.add('toast', type);
    const icons = { success: 'fa-circle-check', error: 'fa-circle-xmark', info: 'fa-circle-info' };
    toast.innerHTML = `<i class="fa-solid ${icons[type]}"></i> ${message}`;
    toastContainer.appendChild(toast);
    setTimeout(() => {
        toast.classList.add('leaving');
        setTimeout(() => toast.remove(), 350);
    }, 2800);
}

// ===== Génération d'ID =====
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
}

// ===== Formatage de date =====
function formatDate(timestamp) {
    const d = new Date(timestamp);
    const jour = d.getDate().toString().padStart(2, '0');
    const mois = (d.getMonth() + 1).toString().padStart(2, '0');
    const heure = d.getHours().toString().padStart(2, '0');
    const min = d.getMinutes().toString().padStart(2, '0');
    return `${jour}/${mois} à ${heure}:${min}`;
}

// ===== Labels de priorité =====
const priorityLabels = { high: 'Urgente', medium: 'Normale', low: 'Basse' };

// ===== Charger depuis localStorage =====
function loadTasks() {
    try {
        const saved = localStorage.getItem('taskflow_tasks');
        if (saved) tasks = JSON.parse(saved);
    } catch (e) {
        tasks = [];
    }
}

// ===== Marquer modifications non sauvegardées =====
function markUnsaved() {
    hasUnsavedChanges = true;
    saveBar.classList.add('visible');
}

// ===== Sauvegarder dans localStorage =====
function saveTasks() {
    try {
        localStorage.setItem('taskflow_tasks', JSON.stringify(tasks));
        hasUnsavedChanges = false;
        saveBar.classList.remove('visible');
        showToast('Tâches sauvegardées avec succès', 'success');
    } catch (e) {
        showToast('Erreur lors de la sauvegarde', 'error');
    }
}

// ===== Ajouter une tâche =====
function addTask() {
    const text = taskInput.value.trim();
    if (!text) {
        showToast('Veuillez saisir une tâche', 'error');
        taskInput.focus();
        return;
    }
    const task = {
        id: generateId(),
        text: text,
        priority: prioritySelect.value,
        completed: false,
        createdAt: Date.now()
    };
    tasks.unshift(task);
    taskInput.value = '';
    taskInput.focus();
    markUnsaved();
    renderTasks();
    showToast('Tâche ajoutée', 'success');
}

// ===== Supprimer une tâche =====
function deleteTask(id) {
    const card = document.querySelector(`[data-id="${id}"]`);
    if (card) {
        card.classList.add('removing');
        setTimeout(() => {
            tasks = tasks.filter(t => t.id !== id);
            markUnsaved();
            renderTasks();
            showToast('Tâche supprimée', 'info');
        }, 400);
    }
}

// ===== Toggle complétion =====
function toggleTask(id) {
    const task = tasks.find(t => t.id === id);
    if (task) {
        task.completed = !task.completed;
        markUnsaved();
        renderTasks();
    }
}

// ===== Mode édition =====
function startEdit(id) {
    editingId = id;
    renderTasks();
    setTimeout(() => {
        const editInput = document.querySelector(`[data-id="${id}"] .edit-row input`);
        if (editInput) { editInput.focus(); editInput.select(); }
    }, 50);
}

function saveEdit(id) {
    const editInput = document.querySelector(`[data-id="${id}"] .edit-row input`);
    if (!editInput) return;
    const newText = editInput.value.trim();
    if (!newText) {
        showToast('La tâche ne peut pas être vide', 'error');
        return;
    }
    const task = tasks.find(t => t.id === id);
    if (task) {
        task.text = newText;
        markUnsaved();
        showToast('Tâche modifiée', 'success');
    }
    editingId = null;
    renderTasks();
}

function cancelEdit() {
    editingId = null;
    renderTasks();
}

// ===== Filtrer les tâches =====
function getFilteredTasks() {
    switch (currentFilter) {
        case 'active': return tasks.filter(t => !t.completed);
        case 'completed': return tasks.filter(t => t.completed);
        case 'high': return tasks.filter(t => t.priority === 'high');
        default: return tasks;
    }
}

// ===== Rendu de la liste =====
function renderTasks() {
    const filtered = getFilteredTasks();
    const activeCount = tasks.filter(t => !t.completed).length;
    countActive.textContent = activeCount;
    clearAllBtn.style.display = tasks.length > 0 ? 'flex' : 'none';

    if (filtered.length === 0) {
        const messages = {
            all: { title: 'Aucune tâche', desc: 'Ajoutez votre première tâche pour commencer' },
            active: { title: 'Aucune tâche en cours', desc: 'Toutes vos tâches sont terminées' },
            completed: { title: 'Aucune tâche terminée', desc: 'Cochez une tâche pour la marquer comme terminée' },
            high: { title: 'Aucune tâche urgente', desc: 'Aucune tâche marquée comme urgente pour le moment' }
        };
        const msg = messages[currentFilter];
        tasksList.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon"><i class="fa-regular fa-clipboard"></i></div>
                <h3>${msg.title}</h3>
                <p>${msg.desc}</p>
            </div>
        `;
        return;
    }

    tasksList.innerHTML = filtered.map((task, index) => {
        const isEditing = editingId === task.id;
        return `
            <article class="task-card priority-${task.priority} ${task.completed ? 'completed' : ''}" data-id="${task.id}" style="animation-delay: ${index * 0.05}s">
                ${isEditing ? `
                    <div class="edit-row">
                        <input type="text" value="${task.text.replace(/"/g, '&quot;')}" maxlength="200" 
                            onkeydown="if(event.key==='Enter')saveEdit('${task.id}');if(event.key==='Escape')cancelEdit();"
                            aria-label="Modifier la tâche">
                        <button class="btn-save-edit" onclick="saveEdit('${task.id}')" aria-label="Enregistrer">
                            <i class="fa-solid fa-check"></i>
                        </button>
                        <button class="btn-cancel-edit" onclick="cancelEdit()" aria-label="Annuler">
                            <i class="fa-solid fa-xmark"></i>
                        </button>
                    </div>
                ` : `
                    <label class="task-checkbox" aria-label="Marquer comme terminée">
                        <input type="checkbox" ${task.completed ? 'checked' : ''} onchange="toggleTask('${task.id}')">
                        <div class="checkmark"><i class="fa-solid fa-check"></i></div>
                    </label>
                    <div class="task-body">
                        <div class="task-text">${escapeHtml(task.text)}</div>
                        <div class="task-meta">
                            <span class="priority-tag">${priorityLabels[task.priority]}</span>
                            <span class="task-date">${formatDate(task.createdAt)}</span>
                        </div>
                    </div>
                    <div class="task-actions">
                        <button class="action-btn btn-edit" onclick="startEdit('${task.id}')" aria-label="Modifier" title="Modifier">
                            <i class="fa-solid fa-pen"></i>
                        </button>
                        <button class="action-btn btn-delete" onclick="deleteTask('${task.id}')" aria-label="Supprimer" title="Supprimer">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                    </div>
                `}
            </article>
        `;
    }).join('');
}

// ===== Échapper le HTML =====
function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

// ===== Filtres =====
document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentFilter = btn.dataset.filter;
        editingId = null;
        renderTasks();
    });
});

// ===== Événements =====
addBtn.addEventListener('click', addTask);
taskInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') addTask();
});
saveBtn.addEventListener('click', saveTasks);

// Ctrl+S pour sauvegarder
document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        if (hasUnsavedChanges) saveTasks();
    }
});

// ===== Modal "tout supprimer" =====
clearAllBtn.addEventListener('click', () => {
    modalOverlay.classList.add('open');
    modalConfirm.focus();
});

modalCancel.addEventListener('click', () => {
    modalOverlay.classList.remove('open');
});

modalConfirm.addEventListener('click', () => {
    tasks = [];
    editingId = null;
    markUnsaved();
    renderTasks();
    modalOverlay.classList.remove('open');
    showToast('Toutes les tâches ont été supprimées', 'info');
});

modalOverlay.addEventListener('click', (e) => {
    if (e.target === modalOverlay) modalOverlay.classList.remove('open');
});

// Fermer modal avec Escape
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modalOverlay.classList.contains('open')) {
        modalOverlay.classList.remove('open');
    }
});

// ===== Initialisation =====
loadTasks();
renderTasks();
saveBar.classList.remove('visible');
