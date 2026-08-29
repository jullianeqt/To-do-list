// ===== State =====
let tasks = JSON.parse(localStorage.getItem('tasks') || '[]');
let currentFilter = 'all';

// Preset emojis for the emoji picker
const EMOJIS = [
    '📌', '📝', '💼', '💻', '🚀', '🎯',
    '🔥', '⭐', '📚', '💡', '🛒', '🏋️',
    '🎨', '🍕', '✈️', '🏠', '⏰', '❤️',
    '🌿', '🎉', '🛠️', '✨', '⚡', '☕'
];
let selectedEmoji = '📌';

// ===== DOM References =====
const taskInput = document.getElementById('taskInput');
const descInput = document.getElementById('descInput');
const deadlineInput = document.getElementById('deadlineInput');
const priorityInput = document.getElementById('priorityInput');
const addBtn = document.getElementById('addBtn');
const taskList = document.getElementById('taskList');
const themeToggle = document.getElementById('themeToggle');
const statsEl = document.getElementById('stats');
const emojiPickerBtn = document.getElementById('emojiPickerBtn');
const emojiDropdown = document.getElementById('emojiDropdown');
const emojiGrid = document.getElementById('emojiGrid');

// ===== Emoji Picker Logic =====
function initEmojiPicker() {
    emojiGrid.innerHTML = EMOJIS.map(emoji => `
        <button type="button" class="emoji-opt ${emoji === selectedEmoji ? 'selected' : ''}" data-emoji="${emoji}">
            ${emoji}
        </button>
    `).join('');

    emojiPickerBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        emojiDropdown.classList.toggle('open');
    });

    emojiGrid.addEventListener('click', (e) => {
        const btn = e.target.closest('.emoji-opt');
        if (!btn) return;
        selectedEmoji = btn.dataset.emoji;
        emojiPickerBtn.textContent = selectedEmoji;

        // Update selected state in grid
        document.querySelectorAll('.emoji-opt').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');

        emojiDropdown.classList.remove('open');
        taskInput.focus();
    });

    // Close dropdown on click outside
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.emoji-picker-container')) {
            emojiDropdown.classList.remove('open');
        }
    });
}

// ===== Theme =====
function loadTheme() {
    const saved = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', saved);
    themeToggle.textContent = saved === 'dark' ? '☀️' : '🌙';
}

themeToggle.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('theme', next);
    themeToggle.textContent = next === 'dark' ? '☀️' : '🌙';
});

// ===== Add Task =====
function addTask() {
    const title = taskInput.value.trim();
    if (!title) {
        taskInput.focus();
        taskInput.style.borderColor = 'var(--danger)';
        setTimeout(() => taskInput.style.borderColor = '', 1500);
        return;
    }

    const task = {
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        title,
        emoji: selectedEmoji || '📌',
        description: descInput.value.trim(),
        deadline: deadlineInput.value || null,
        priority: priorityInput.value,
        done: false,
        createdAt: new Date().toISOString()
    };

    tasks.unshift(task);
    save();
    render();

    // Reset form
    taskInput.value = '';
    descInput.value = '';
    deadlineInput.value = '';
    priorityInput.value = 'medium';
    selectedEmoji = '📌';
    emojiPickerBtn.textContent = '📌';
    document.querySelectorAll('.emoji-opt').forEach(b => {
        b.classList.toggle('selected', b.dataset.emoji === '📌');
    });
    taskInput.focus();
}

addBtn.addEventListener('click', addTask);
taskInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') addTask();
});

// ===== Toggle Done =====
function toggleDone(id) {
    const task = tasks.find(t => t.id === id);
    if (task) {
        task.done = !task.done;
        save();
        render();
    }
}

// ===== Delete Task =====
function deleteTask(id) {
    tasks = tasks.filter(t => t.id !== id);
    save();
    render();
}

// ===== Filter =====
document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentFilter = btn.dataset.filter;
        render();
    });
});

function getFilteredTasks() {
    switch (currentFilter) {
        case 'active': return tasks.filter(t => !t.done);
        case 'done': return tasks.filter(t => t.done);
        case 'high': return tasks.filter(t => t.priority === 'high');
        case 'medium': return tasks.filter(t => t.priority === 'medium');
        case 'low': return tasks.filter(t => t.priority === 'low');
        default: return tasks;
    }
}

// ===== Render =====
function render() {
    const filtered = getFilteredTasks();

    if (filtered.length === 0) {
        const isFiltered = currentFilter !== 'all';
        taskList.innerHTML = `
            <div class="empty-state">
                <div class="icon">${isFiltered ? '🔍' : '📝'}</div>
                <p>${isFiltered ? 'No tasks match this filter' : 'No tasks yet — add one above!'}</p>
            </div>
        `;
    } else {
        taskList.innerHTML = filtered.map(task => {
            const deadlineHTML = task.deadline ? (() => {
                const today = new Date();
                today.setHours(0,0,0,0);
                const dl = new Date(task.deadline + 'T00:00:00');
                const isOverdue = !task.done && dl < today;
                const formatted = dl.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
                return `<span class="task-deadline ${isOverdue ? 'overdue' : ''}">📅 ${formatted}${isOverdue ? ' (overdue)' : ''}</span>`;
            })() : '';

            const descHTML = task.description
                ? `<div class="task-desc">${escapeHTML(task.description)}</div>`
                : '';

            const taskEmoji = task.emoji || '📌';

            return `
                <div class="task-item ${task.done ? 'done' : ''}" data-priority="${task.priority}">
                    <input type="checkbox" class="task-check" ${task.done ? 'checked' : ''}
                           onchange="toggleDone('${task.id}')"
                           aria-label="Mark task as ${task.done ? 'incomplete' : 'complete'}">
                    <div class="task-content">
                        <div class="task-title">
                            <span class="task-emoji">${escapeHTML(taskEmoji)}</span>
                            <span class="task-title-text">${escapeHTML(task.title)}</span>
                        </div>
                        ${descHTML}
                        <div class="task-meta">
                            <span class="badge badge-${task.priority}">${task.priority}</span>
                            ${deadlineHTML}
                        </div>
                    </div>
                    <button class="btn-delete" onclick="deleteTask('${task.id}')"
                            aria-label="Delete task" title="Delete task">✕</button>
                </div>
            `;
        }).join('');
    }

    updateStats();
}

// ===== Stats =====
function updateStats() {
    const total = tasks.length;
    const done = tasks.filter(t => t.done).length;
    const active = total - done;

    if (total === 0) {
        statsEl.textContent = 'No tasks yet';
    } else {
        statsEl.textContent = `${active} active · ${done} completed · ${total} total`;
    }
}

// ===== Helpers =====
function save() {
    localStorage.setItem('tasks', JSON.stringify(tasks));
}

function escapeHTML(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

// ===== Init =====
initEmojiPicker();
loadTheme();
render();
