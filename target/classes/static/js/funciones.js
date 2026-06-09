
// CONSTANTES DE ESTADO 
const STATUS_LABELS = {
    pendiente: 'PENDIENTE',
    proceso:   'EN PROCESO',
    completa:  'COMPLETADA'
};

const STATUS_BADGES = {
    pendiente: 'bg-info',
    proceso:   'bg-warning text-dark',
    completa:  'bg-success'
};

const STATUS_COLORS = {
    pendiente: 'text-info',
    proceso:   'text-warning',
    completa:  'text-success'
};

//  STORAGE HELPERS 
const Storage = {
    getUsers:    ()        => JSON.parse(localStorage.getItem('gestar_users') || '[]'),
    saveUsers:   (users)   => localStorage.setItem('gestar_users', JSON.stringify(users)),
    getSession:  ()        => JSON.parse(localStorage.getItem('gestar_session') || 'null'),
    saveSession: (user)    => localStorage.setItem('gestar_session', JSON.stringify(user)),
    clearSession:()        => localStorage.removeItem('gestar_session')
};

// LOGIN / REGISTRO
function switchTab(tab) {
    const isLogin = tab === 'login';
    document.getElementById('loginForm').classList.toggle('d-none', !isLogin);
    document.getElementById('registerForm').classList.toggle('d-none', isLogin);
    document.getElementById('tab-login').classList.toggle('active', isLogin);
    document.getElementById('tab-register').classList.toggle('active', !isLogin);
}

function togglePassword(inputId, btn) {
    const input = document.getElementById(inputId);
    const isHidden = input.type === 'password';
    input.type = isHidden ? 'text' : 'password';
    btn.querySelector('i').className = isHidden ? 'fas fa-eye-slash text-info' : 'fas fa-eye text-info';
}

function showAlert(id, message, type = 'danger') {
    const el = document.getElementById(id);
    el.className = `alert alert-${type} small py-2`;
    el.textContent = message;
    el.classList.remove('d-none');
}

function handleLogin() {
    const email    = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;

    if (!email || !password) {
        showAlert('loginAlert', 'Completa todos los campos.');
        return;
    }

    const users = Storage.getUsers();
    const user  = users.find(u => u.email === email && u.password === password);

    if (!user) {
        showAlert('loginAlert', 'Correo o contraseña incorrectos.');
        return;
    }

    Storage.saveSession(user);
    launchApp(user);
}

function handleRegister() {
    const name     = document.getElementById('regName').value.trim();
    const role     = document.getElementById('regRole').value.trim();
    const email    = document.getElementById('regEmail').value.trim();
    const password = document.getElementById('regPassword').value;
    const confirm  = document.getElementById('regConfirm').value;

    if (!name || !role || !email || !password || !confirm) {
        showAlert('registerAlert', 'Completa todos los campos.');
        return;
    }
    if (password.length < 6) {
        showAlert('registerAlert', 'La contraseña debe tener al menos 6 caracteres.');
        return;
    }
    if (password !== confirm) {
        showAlert('registerAlert', 'Las contraseñas no coinciden.');
        return;
    }

    const users = Storage.getUsers();
    if (users.find(u => u.email === email)) {
        showAlert('registerAlert', 'Este correo ya está registrado.');
        return;
    }

    const newUser = { name, role, email, password };
    users.push(newUser);
    Storage.saveUsers(users);

    showAlert('registerAlert', '¡Cuenta creada con éxito! Inicia sesión.', 'success');
    setTimeout(() => switchTab('login'), 1500);
}

function handleLogout() {
    Storage.clearSession();
    document.getElementById('mainApp').classList.add('d-none');
    document.getElementById('loginPage').classList.remove('d-none');
    document.getElementById('loginEmail').value    = '';
    document.getElementById('loginPassword').value = '';
    document.getElementById('loginAlert').classList.add('d-none');
}

function launchApp(user) {
    document.getElementById('loginPage').classList.add('d-none');
    document.getElementById('mainApp').classList.remove('d-none');
    document.getElementById('navUserName').textContent = `${user.name} · ${user.role}`;
}

// ─── NAV HELPERS 
function reloadHome() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function navPlaceholder(moduleName) {
    document.getElementById('comingSoonName').textContent = moduleName;
    new bootstrap.Modal(document.getElementById('comingSoonModal')).show();
}

//  APP PRINCIPAL 
document.addEventListener('DOMContentLoaded', () => {

    // Verificar sesión activa
    const session = Storage.getSession();
    if (session) launchApp(session);

    //  ELEMENTOS 
    const taskForm    = document.getElementById('taskForm');
    const taskTable   = document.getElementById('taskTable').querySelector('tbody');
    const deleteModal = new bootstrap.Modal(document.getElementById('deleteModal'));
    const editModal   = new bootstrap.Modal(document.getElementById('editModal'));
    const editForm    = document.getElementById('editTaskForm');

    let rowToDelete = null;
    let rowToEdit   = null;

    // CHART.JS
    const taskChart = new Chart(
        document.getElementById('taskChart').getContext('2d'),
        {
            type: 'doughnut',
            data: {
                labels: ['Pendientes', 'En Proceso', 'Completas'],
                datasets: [{
                    data: [0, 0, 0],
                    backgroundColor: ['#58a6ff', '#d29922', '#3fb950'],
                    borderWidth: 0,
                    hoverOffset: 8
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: '80%',
                plugins: { legend: { display: false } }
            }
        }
    );

    // ── DASHBOARD
    function updateDashboard() {
        const rows   = taskTable.querySelectorAll('tr:not(#emptyRow)');
        const counts = { pendiente: 0, proceso: 0, completa: 0 };

        rows.forEach(row => counts[row.dataset.status]++);

        document.getElementById('countPend').textContent = counts.pendiente;
        document.getElementById('countProc').textContent = counts.proceso;
        document.getElementById('countComp').textContent = counts.completa;

        taskChart.data.datasets[0].data = [counts.pendiente, counts.proceso, counts.completa];
        taskChart.update();
    }

    // ── CREAR TAREA 
    taskForm.addEventListener('submit', e => {
        e.preventDefault();

        const empty = document.getElementById('emptyRow');
        if (empty) empty.style.display = 'none';

        const task = {
            id:         Date.now(),
            title:      document.getElementById('taskTitle').value,
            priority:   document.getElementById('taskPriority').value,
            date:       document.getElementById('taskDate').value,
            time:       document.getElementById('taskTime').value,
            person:     document.getElementById('taskPerson').value,
            personRole: document.getElementById('taskPersonRole').value,
            status:     'pendiente'
        };

        createRow(task);
        taskForm.reset();
        updateDashboard();
    });

    // ── CREAR FILA 
    function createRow(task) {
        const row = document.createElement('tr');
        renderRow(row, task);
        taskTable.appendChild(row);
    }

    // ── RENDERIZAR FILA 
    function renderRow(row, task) {
        row.dataset.status = task.status;
        row.className = `prio-${task.priority}${task.status === 'completa' ? ' task-completed' : ''}`;

        const badge      = STATUS_BADGES[task.status];
        const label      = STATUS_LABELS[task.status];
        const isComplete = task.status === 'completa';

        row.innerHTML = `
            <td class="ps-4 py-3">
                <strong class="text-white d-block mb-1">${task.title}</strong>
                <span class="text-white-50 small"><i class="fas fa-layer-group me-1"></i>${task.priority}</span>
            </td>
            <td class="py-3">
                <div class="text-white small mb-1"><i class="fas fa-calendar-day me-2 text-info"></i>${task.date}</div>
                <div class="text-info small fw-bold"><i class="fas fa-clock me-2"></i>${task.time}</div>
            </td>
            <td class="py-3">
                <div class="text-white small mb-1"><i class="fas fa-user-tie me-2 text-info"></i>${task.person}</div>
                <div class="text-white-50 small"><i class="fas fa-id-badge me-2"></i>${task.personRole}</div>
            </td>
            <td class="py-3">
                <div class="dropdown">
                    <span class="badge ${badge}">${label}</span>
                    <i class="fas fa-caret-down status-trigger" data-bs-toggle="dropdown"></i>
                    <ul class="dropdown-menu dropdown-menu-dark">
                        <li><a class="dropdown-item" href="#" data-status="pendiente">Pendiente</a></li>
                        <li><a class="dropdown-item" href="#" data-status="proceso">En Proceso</a></li>
                        <li><a class="dropdown-item" href="#" data-status="completa">Completada</a></li>
                    </ul>
                </div>
            </td>
            <td class="text-center py-3">
                <button class="btn btn-link text-info p-1 edit-btn" ${isComplete ? 'disabled' : ''} title="Editar">
                    <i class="fas fa-pen-to-square"></i>
                </button>
                <button class="btn btn-link text-danger p-1 delete-btn" title="Eliminar">
                    <i class="fas fa-trash-can"></i>
                </button>
            </td>
        `;

        // Guardar datos en la fila
        row.taskData = task;

        // Cambiar estado desde dropdown
        row.querySelectorAll('.dropdown-item').forEach(item => {
            item.addEventListener('click', e => {
                e.preventDefault();
                row.taskData.status = item.dataset.status;
                renderRow(row, row.taskData);
                updateDashboard();
            });
        });

        // Abrir modal edición
        row.querySelector('.edit-btn').addEventListener('click', () => {
            rowToEdit = row;
            document.getElementById('editTaskTitle').value      = task.title;
            document.getElementById('editTaskPriority').value   = task.priority;
            document.getElementById('editTaskDate').value       = task.date;
            document.getElementById('editTaskTime').value       = task.time;
            document.getElementById('editTaskPerson').value     = task.person;
            document.getElementById('editTaskPersonRole').value = task.personRole;
            editModal.show();
        });

        // Abrir modal eliminación
        row.querySelector('.delete-btn').addEventListener('click', () => {
            rowToDelete = row;
            const statusColor = STATUS_COLORS[task.status] || 'text-white';
            document.getElementById('deleteTaskName').textContent   = task.title;
            document.getElementById('deleteTaskStatus').className   = `small fw-bold ${statusColor}`;
            document.getElementById('deleteTaskStatus').textContent = STATUS_LABELS[task.status];
            deleteModal.show();
        });
    }

    // ── GUARDAR EDICIÓN
    editForm.addEventListener('submit', e => {
        e.preventDefault();
        const updated = {
            ...rowToEdit.taskData,
            title:      document.getElementById('editTaskTitle').value,
            priority:   document.getElementById('editTaskPriority').value,
            date:       document.getElementById('editTaskDate').value,
            time:       document.getElementById('editTaskTime').value,
            person:     document.getElementById('editTaskPerson').value,
            personRole: document.getElementById('editTaskPersonRole').value
        };
        renderRow(rowToEdit, updated);
        editModal.hide();
        updateDashboard();
    });

    // ── CONFIRMAR ELIMINACIÓN 
    document.getElementById('confirmDeleteBtn').addEventListener('click', () => {
        if (!rowToDelete) return;
        rowToDelete.remove();
        updateDashboard();
        if (taskTable.querySelectorAll('tr:not(#emptyRow)').length === 0)
            document.getElementById('emptyRow').style.display = 'table-row';
        deleteModal.hide();
    });

}); // fin DOMContentLoaded