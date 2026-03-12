(() => {
	const STORAGE_KEY = 'tasks_v1';
	let tasks = [];
	let viewFilter = 'all';
	let priorityFilter = 'all-priority';

	const $ = (s) => document.querySelector(s);

	function save() { localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks)); }
	function load() { const raw = localStorage.getItem(STORAGE_KEY); tasks = raw ? JSON.parse(raw) : []; }

	function escapeHtml(s){ return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

	const PRIORITY_ORDER = { urgent: 0, high: 1, medium: 2, low: 3 };

	function sortTasks(a,b){
		if (PRIORITY_ORDER[a.priority] !== PRIORITY_ORDER[b.priority]) return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
		if (a.due && b.due) return new Date(a.due) - new Date(b.due);
		if (a.due) return -1; if (b.due) return 1;
		return b.created - a.created;
	}

	function render(){
		const list = $('#task-list'); list.innerHTML = '';
		const visible = tasks
			.filter(t => (viewFilter === 'all' ? true : (viewFilter === 'pending' ? !t.done : t.done)))
			.filter(t => (priorityFilter === 'all-priority' ? true : t.priority === priorityFilter))
			.sort(sortTasks);

		visible.forEach(task => {
			const li = document.createElement('li');
			li.className = 'task-item';
			li.dataset.id = task.id;

			const checkedClass = task.done ? 'checkbox checked' : 'checkbox';
			li.innerHTML = `
				<div class="task-top">
					<div class="checkbox ${task.done ? 'checked' : ''}" data-action="toggle"></div>
					<div class="task-title">${escapeHtml(task.title)}</div>
					<div class="task-meta">
						${task.due ? `<div class="task-due">Due ${escapeHtml(task.due)}</div>` : ''}
						<span class="badge ${task.priority}">${task.priority}</span>
						<div class="task-actions">
							<button class="btn edit">Edit</button>
							<button class="btn delete">Delete</button>
						</div>
					</div>
				</div>
				<div class="task-body">${escapeHtml(task.note || '')}</div>
			`;

			list.appendChild(li);
		});

		$('#count').textContent = `${tasks.filter(t => !t.done).length} pending • ${tasks.length} total`;
	}

	function add(title, due, priority){
		const t = (title || '').trim(); if (!t) return;
		tasks.push({ id: Date.now().toString(), title: t, due: due || '', priority: priority || 'medium', note: '', done: false, created: Date.now() });
		save(); render();
	}

	function remove(id){ tasks = tasks.filter(x => x.id !== id); save(); render(); }

	function toggleDone(id){ const t = tasks.find(x => x.id === id); if (t) { t.done = !t.done; save(); render(); } }

	function startEdit(li, id){
		const task = tasks.find(t => t.id === id); if (!task) return;
		li.innerHTML = '';
		const titleIn = document.createElement('input'); titleIn.className = 'edit-input'; titleIn.value = task.title;
		const dueIn = document.createElement('input'); dueIn.type = 'date'; dueIn.className = 'edit-input'; dueIn.value = task.due || '';
		const sel = document.createElement('select'); sel.className = 'edit-input'; ['urgent','high','medium','low'].forEach(v => { const o = document.createElement('option'); o.value = v; o.text = v; if (v === task.priority) o.selected = true; sel.appendChild(o); });
		const noteIn = document.createElement('textarea'); noteIn.className = 'edit-input'; noteIn.value = task.note || '';
		const saveBtn = document.createElement('button'); saveBtn.textContent = 'Save'; saveBtn.className = 'primary';
		const cancelBtn = document.createElement('button'); cancelBtn.textContent = 'Cancel'; cancelBtn.className = 'ghost';

		li.appendChild(titleIn); li.appendChild(dueIn); li.appendChild(sel); li.appendChild(noteIn);
		const row = document.createElement('div'); row.style.display='flex'; row.style.gap='8px'; row.style.marginTop='8px'; row.appendChild(saveBtn); row.appendChild(cancelBtn); li.appendChild(row);

		saveBtn.addEventListener('click', () => { task.title = titleIn.value.trim(); task.due = dueIn.value || ''; task.priority = sel.value; task.note = noteIn.value.trim(); save(); render(); });
		cancelBtn.addEventListener('click', () => render());
	}

	document.addEventListener('DOMContentLoaded', () => {
		load(); render();

		$('#add-btn').addEventListener('click', () => { add($('#new-title').value, $('#new-due').value, $('#priority-select').value); $('#new-title').value=''; $('#new-due').value=''; $('#new-title').focus(); });
		$('#new-title').addEventListener('keydown', (e) => { if (e.key === 'Enter') { add($('#new-title').value, $('#new-due').value, $('#priority-select').value); $('#new-title').value=''; $('#new-due').value=''; } });

		document.body.addEventListener('click', (e) => {
			const li = e.target.closest('.task-item');
			if (!li) return;
			const id = li.dataset.id;
			if (e.target.dataset && e.target.dataset.action === 'toggle') { toggleDone(id); return; }
			if (e.target.classList.contains('delete')) { remove(id); return; }
			if (e.target.classList.contains('edit')) { startEdit(li, id); return; }
		});

		document.querySelector('.filters').addEventListener('click', (e) => { if (e.target.tagName !== 'BUTTON') return; document.querySelectorAll('.filters button').forEach(b=>b.classList.remove('active')); e.target.classList.add('active'); viewFilter = e.target.dataset.filter; render(); });

		document.querySelector('.priority-filters').addEventListener('click', (e) => { if (e.target.tagName !== 'BUTTON') return; document.querySelectorAll('.priority-filters button').forEach(b=>b.classList.remove('active')); e.target.classList.add('active'); priorityFilter = e.target.dataset.filter; render(); });

		$('#clear-all').addEventListener('click', () => { if (confirm('Clear all tasks?')) { tasks = []; save(); render(); } });
	});

})();
