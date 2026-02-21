const API = '/api';

// ─── State ──────────────────────────────────────────────────────────────
let tasks = [];
let currentView = 'board';

// ─── Init ───────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  fetchTasks();
  fetchHealth();
  setInterval(fetchHealth, 30000);

  // View switching
  document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
      item.classList.add('active');
      currentView = item.dataset.view;
      render();
    });
  });
});

// ─── API Calls ──────────────────────────────────────────────────────────
async function fetchTasks() {
  try {
    const res = await fetch(`${API}/tasks`);
    const data = await res.json();
    tasks = data.tasks;
    render();
    fetchStats();
  } catch (err) {
    console.error('Failed to fetch tasks:', err);
  }
}

async function fetchStats() {
  try {
    const res = await fetch(`${API}/tasks/stats`);
    const data = await res.json();
    renderStats(data.stats);
  } catch (err) {
    console.error('Failed to fetch stats:', err);
  }
}

async function fetchHealth() {
  try {
    const res = await fetch(`${API}/health`);
    const data = await res.json();
    const badge = document.getElementById('healthBadge');
    const dot = badge.querySelector('.health-dot');
    const text = badge.querySelector('span');
    if (data.status === 'healthy') {
      dot.style.background = '#22c55e';
      text.textContent = 'System Healthy';
    } else {
      dot.style.background = '#ef4444';
      text.textContent = 'System Error';
    }
  } catch {
    const badge = document.getElementById('healthBadge');
    badge.querySelector('.health-dot').style.background = '#ef4444';
    badge.querySelector('span').textContent = 'Offline';
  }
}

async function createTask(e) {
  e.preventDefault();
  const title = document.getElementById('taskTitle').value.trim();
  const description = document.getElementById('taskDesc').value.trim();
  const priority = document.getElementById('taskPriority').value;

  if (!title) return;

  try {
    await fetch(`${API}/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, description, priority }),
    });
    closeModal();
    document.getElementById('taskTitle').value = '';
    document.getElementById('taskDesc').value = '';
    fetchTasks();
  } catch (err) {
    console.error('Failed to create task:', err);
  }
}

async function updateStatus(id, status) {
  try {
    await fetch(`${API}/tasks/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    fetchTasks();
  } catch (err) {
    console.error('Failed to update task:', err);
  }
}

async function deleteTask(id) {
  try {
    await fetch(`${API}/tasks/${id}`, { method: 'DELETE' });
    fetchTasks();
  } catch (err) {
    console.error('Failed to delete task:', err);
  }
}

// ─── Rendering ──────────────────────────────────────────────────────────
function render() {
  if (currentView === 'board') {
    document.getElementById('boardView').classList.remove('hidden');
    document.getElementById('listView').classList.add('hidden');
    renderBoard();
  } else {
    document.getElementById('boardView').classList.add('hidden');
    document.getElementById('listView').classList.remove('hidden');
    renderList();
  }
}

function renderStats(stats) {
  document.getElementById('statsRow').innerHTML = `
    <div class="stat-card purple">
      <div class="stat-label">Total Tasks</div>
      <div class="stat-value">${stats.total}</div>
    </div>
    <div class="stat-card blue">
      <div class="stat-label">In Progress</div>
      <div class="stat-value">${stats.inProgress}</div>
    </div>
    <div class="stat-card amber">
      <div class="stat-label">To Do</div>
      <div class="stat-value">${stats.todo}</div>
    </div>
    <div class="stat-card green">
      <div class="stat-label">Completed</div>
      <div class="stat-value">${stats.completed}</div>
    </div>
  `;
}

function renderBoard() {
  const todo = tasks.filter(t => t.status === 'todo');
  const inProgress = tasks.filter(t => t.status === 'in-progress');
  const completed = tasks.filter(t => t.status === 'completed');

  document.getElementById('todoCount').textContent = todo.length;
  document.getElementById('inProgressCount').textContent = inProgress.length;
  document.getElementById('completedCount').textContent = completed.length;

  document.getElementById('todoList').innerHTML = todo.map(t => taskCard(t, 'todo')).join('');
  document.getElementById('inProgressList').innerHTML = inProgress.map(t => taskCard(t, 'in-progress')).join('');
  document.getElementById('completedList').innerHTML = completed.map(t => taskCard(t, 'completed')).join('');
}

function taskCard(task, status) {
  const nextStatus = status === 'todo' ? 'in-progress' : status === 'in-progress' ? 'completed' : null;
  const prevStatus = status === 'completed' ? 'in-progress' : status === 'in-progress' ? 'todo' : null;

  return `
    <div class="task-card">
      <h4>${escapeHtml(task.title)}</h4>
      ${task.description ? `<p>${escapeHtml(task.description)}</p>` : ''}
      <div class="card-footer">
        <span class="priority-badge ${task.priority}">${task.priority}</span>
        <div class="card-actions">
          ${prevStatus ? `<button class="card-btn" onclick="updateStatus('${task.id}', '${prevStatus}')" title="Move back">◀</button>` : ''}
          ${nextStatus ? `<button class="card-btn" onclick="updateStatus('${task.id}', '${nextStatus}')" title="Move forward">▶</button>` : ''}
          <button class="card-btn delete" onclick="deleteTask('${task.id}')" title="Delete">✕</button>
        </div>
      </div>
    </div>
  `;
}

function renderList() {
  document.getElementById('taskTableBody').innerHTML = tasks.map(task => `
    <tr>
      <td>
        <div class="task-title">${escapeHtml(task.title)}</div>
        ${task.description ? `<div class="task-desc">${escapeHtml(task.description)}</div>` : ''}
      </td>
      <td><span class="priority-badge ${task.priority}">${task.priority}</span></td>
      <td><span class="status-pill ${task.status}">${formatStatus(task.status)}</span></td>
      <td style="color:#64748b">${new Date(task.createdAt).toLocaleDateString()}</td>
      <td>
        <div class="card-actions">
          ${task.status !== 'completed' ? `<button class="card-btn" onclick="updateStatus('${task.id}', '${task.status === 'todo' ? 'in-progress' : 'completed'}')" title="Advance">▶</button>` : ''}
          <button class="card-btn delete" onclick="deleteTask('${task.id}')" title="Delete">✕</button>
        </div>
      </td>
    </tr>
  `).join('');
}

// ─── Modal ──────────────────────────────────────────────────────────────
function openModal() {
  document.getElementById('modalOverlay').classList.remove('hidden');
}
function closeModal() {
  document.getElementById('modalOverlay').classList.add('hidden');
}

// ─── Helpers ────────────────────────────────────────────────────────────
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
function formatStatus(s) {
  return s.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}
