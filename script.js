// Modern To-Do App JavaScript
// key: modern_todos
(() => {
  const lsKey = 'modern_todos_v1';
  let todos = JSON.parse(localStorage.getItem(lsKey) || '[]');

  // elements
  const todoForm = document.getElementById('todoForm');
  const todoTitle = document.getElementById('todoTitle');
  const todoDesc = document.getElementById('todoDesc');
  const todoDue = document.getElementById('todoDue');
  const todoPriority = document.getElementById('todoPriority');

  const todoList = document.getElementById('todoList');
  const searchInput = document.getElementById('searchInput');
  const clearSearch = document.getElementById('clearSearch');
  const filters = document.querySelectorAll('.filter-btn');

  const pendingCountEl = document.getElementById('pendingCount');
  const completedCountEl = document.getElementById('completedCount');
  const progressFill = document.getElementById('progressFill');
  const clearCompletedBtn = document.getElementById('clearCompleted');

  // Edit modal
  const editModal = document.getElementById('editModal');
  const editForm = document.getElementById('editForm');
  const editTitleInput = document.getElementById('editTitleInput');
  const editDescInput = document.getElementById('editDescInput');
  const editDueInput = document.getElementById('editDueInput');
  const editPriorityInput = document.getElementById('editPriorityInput');
  const editCancel = document.getElementById('editCancel');
  let editingId = null;

  // Theme
  const themeToggle = document.getElementById('themeToggle');
  const root = document.documentElement;
  const savedTheme = localStorage.getItem('modern_todo_theme') || 'dark';
  root.setAttribute('data-theme', savedTheme);

  themeToggle.addEventListener('click', () => {
    const current = root.getAttribute('data-theme') || 'dark';
    const next = current === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    localStorage.setItem('modern_todo_theme', next);
  });

  // Utilities
  function save() {
    localStorage.setItem(lsKey, JSON.stringify(todos));
  }

  function uid() {
    return Math.random().toString(36).slice(2, 9);
  }

  function formatDate(d) {
    if (!d) return '';
    try {
      const dt = new Date(d + 'T00:00:00');
      return dt.toLocaleDateString();
    } catch (e) { return d; }
  }

  // Rendering
  function render(filter = 'all', query = '') {
    // filter + search
    let visible = todos.slice();
    if (filter === 'pending') visible = visible.filter(t => !t.completed);
    if (filter === 'completed') visible = visible.filter(t => t.completed);
    if (filter === 'high') visible = visible.filter(t => t.priority === 'high');

    if (query) {
      const q = query.trim().toLowerCase();
      visible = visible.filter(t => (t.title + ' ' + (t.desc||'')).toLowerCase().includes(q));
    }

    // sort by order (we maintain array order)
    todoList.innerHTML = '';
    visible.forEach(t => {
      const li = document.createElement('li');
      li.className = 'todo-item' + (t.completed ? ' completed' : '');
      li.setAttribute('draggable', 'true');
      li.dataset.id = t.id;

      li.innerHTML = `
        <div class="todo-left">
          <div class="checkbox ${t.completed ? 'checked' : ''}" data-action="toggle">${t.completed ? '✓' : ''}</div>
          <div class="todo-body">
            <div class="todo-title">${escapeHtml(t.title)}</div>
            <div class="todo-meta">
              ${t.desc ? `<div class="small-muted">${escapeHtml(truncate(t.desc, 80))}</div>` : ''}
              ${t.due ? `<div class="small-muted">Due: ${formatDate(t.due)}</div>` : ''}
              <div class="badge ${t.priority}">${capitalize(t.priority)}</div>
            </div>
          </div>
        </div>
        <div class="todo-actions">
          <button class="icon-btn-small" data-action="edit" title="Edit">✎</button>
          <button class="icon-btn-small delete-btn" data-action="delete" title="Delete">🗑</button>
        </div>
      `;

      // events via delegation below
      todoList.appendChild(li);
    });

    updateStats();
    save();
  }

  function updateStats() {
    const total = todos.length;
    const completed = todos.filter(t => t.completed).length;
    const pending = total - completed;
    pendingCountEl.textContent = pending;
    completedCountEl.textContent = completed;
    const pct = total === 0 ? 0 : Math.round((completed / total) * 100);
    progressFill.style.width = pct + '%';
  }

  // escape for safety
  function escapeHtml(str = '') {
    return String(str)
      .replaceAll('&','&amp;')
      .replaceAll('<','&lt;')
      .replaceAll('>','&gt;')
      .replaceAll('"','&quot;')
      .replaceAll("'",'&#039;');
  }

  function truncate(s, n) {
    return s.length > n ? s.slice(0,n-1) + '…' : s;
  }

  function capitalize(s='') {
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  // form submit
  todoForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const title = todoTitle.value.trim();
    if (!title) return;
    const newTask = {
      id: uid(),
      title,
      desc: todoDesc.value.trim(),
      due: todoDue.value || '',
      priority: todoPriority.value,
      completed: false,
      createdAt: Date.now()
    };
    todos.unshift(newTask); // newest on top
    todoForm.reset();
    render(currentFilter(), searchInput.value);
  });

  // delegated click handlers on list
  todoList.addEventListener('click', (e) => {
    const action = e.target.dataset.action;
    if (!action) return;
    const li = e.target.closest('.todo-item');
    if (!li) return;
    const id = li.dataset.id;
    const idx = todos.findIndex(t => t.id === id);
    if (idx === -1) return;

    if (action === 'toggle') {
      todos[idx].completed = !todos[idx].completed;
      render(currentFilter(), searchInput.value);
    } else if (action === 'delete') {
      if (confirm('Remove this task?')) {
        todos.splice(idx,1);
        render(currentFilter(), searchInput.value);
      }
    } else if (action === 'edit') {
      editingId = id;
      const t = todos[idx];
      editTitleInput.value = t.title;
      editDescInput.value = t.desc || '';
      editDueInput.value = t.due || '';
      editPriorityInput.value = t.priority || 'medium';
      openModal();
    }
  });

  // Edit modal handlers
  editForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!editingId) return;
    const idx = todos.findIndex(t => t.id === editingId);
    if (idx === -1) return;
    todos[idx].title = editTitleInput.value.trim();
    todos[idx].desc = editDescInput.value.trim();
    todos[idx].due = editDueInput.value || '';
    todos[idx].priority = editPriorityInput.value;
    closeModal();
    render(currentFilter(), searchInput.value);
  });

  editCancel.addEventListener('click', () => {
    closeModal();
  });

  function openModal(){
    editModal.classList.remove('hidden');
  }
  function closeModal(){
    editingId = null;
    editModal.classList.add('hidden');
  }

  // filters
  filters.forEach(btn => btn.addEventListener('click', () => {
    filters.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    render(btn.dataset.filter, searchInput.value);
  }));

  function currentFilter(){
    const act = document.querySelector('.filter-btn.active');
    return act ? act.dataset.filter : 'all';
  }

  // search
  searchInput.addEventListener('input', () => {
    render(currentFilter(), searchInput.value);
  });
  clearSearch.addEventListener('click', () => {
    searchInput.value = '';
    render(currentFilter(), '');
  });

  // clear completed
  clearCompletedBtn.addEventListener('click', () => {
    if (!todos.some(t => t.completed)) return alert('No completed tasks to clear.');
    if (!confirm('Clear all completed tasks?')) return;
    todos = todos.filter(t => !t.completed);
    render(currentFilter(), searchInput.value);
  });

  // Drag and drop reorder (HTML5)
  let dragSrcEl = null;
  todoList.addEventListener('dragstart', (e) => {
    const li = e.target.closest('.todo-item');
    if (!li) return;
    dragSrcEl = li;
    li.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
  });
  todoList.addEventListener('dragend', (e) => {
    const li = e.target.closest('.todo-item');
    if (li) li.classList.remove('dragging');
    dragSrcEl = null;
  });

  todoList.addEventListener('dragover', (e) => {
    e.preventDefault();
    const over = e.target.closest('.todo-item');
    if (!over || over === dragSrcEl) return;
    const rect = over.getBoundingClientRect();
    const offset = e.clientY - rect.top;
    const insertBefore = offset < rect.height / 2;
    if (insertBefore) {
      over.parentNode.insertBefore(dragSrcEl, over);
    } else {
      over.parentNode.insertBefore(dragSrcEl, over.nextSibling);
    }
  });

  todoList.addEventListener('drop', (e) => {
    e.preventDefault();
    // After drop, rebuild todos order based on DOM
    const ids = Array.from(todoList.children).map(li => li.dataset.id);
    todos = ids.map(id => todos.find(t => t.id === id)).filter(Boolean);
    save();
    render(currentFilter(), searchInput.value);
  });

  // initial render
  render('all','');

  // helper: seed if empty (optional — comment out if undesired)
  if (todos.length === 0) {
    // small starter tasks (only first time)
    todos = [
      { id: uid(), title: 'Welcome — try adding a task', desc:'This is a sample todo. Edit or delete it.', due:'', priority:'medium', completed:false, createdAt:Date.now() },
      { id: uid(), title: 'Complete daily study', desc:'Practice HTML / CSS / JS for 1 hour', due:'', priority:'high', completed:false, createdAt:Date.now() },
      { id: uid(), title: 'Buy groceries', desc:'Milk, eggs, rice', due:'', priority:'low', completed:false, createdAt:Date.now() }
    ];
    save();
    render(currentFilter(), searchInput.value);
  }

})();
