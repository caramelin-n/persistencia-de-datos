const clientKey = 'alumnos-client-id';
const localKey = 'alumnos-local';

function makeClientId() {
  return 'c-' + Math.random().toString(36).slice(2) + '-' + Date.now().toString(36);
}

function getClientId() {
  let current = localStorage.getItem(clientKey);
  if (!current) {
    current = makeClientId();
    localStorage.setItem(clientKey, current);
  }
  return current;
}

function sortedStudents(students) {
  return [...students].sort((a, b) => {
    if (b.grade !== a.grade) return b.grade - a.grade;
    return a.name.localeCompare(b.name, 'es', { sensitivity: 'base' });
  });
}

function saveLocal(students) {
  localStorage.setItem(localKey, JSON.stringify(students));
}

function loadLocal() {
  try {
    const raw = localStorage.getItem(localKey);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function showStatus(msg, isError = false) {
  const status = document.getElementById('status');
  status.textContent = msg;
  status.style.color = isError ? '#b00020' : '#006622';
}

function renderTable(students) {
  const tbody = document.getElementById('tbody');
  tbody.innerHTML = '';
  students.forEach((stud) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${stud.name}</td><td>${stud.age}</td><td>${Number(stud.grade).toFixed(1)}</td>`;
    tbody.appendChild(tr);
  });
}

async function loadFromServer() {
  const clientId = getClientId();
  const url = `/api/students?clientId=${encodeURIComponent(clientId)}`;
  try {
    const r = await fetch(url);
    if (!r.ok) throw new Error('Servidor respondió con error');
    const data = await r.json();
    const students = sortedStudents(data.students || []);
    saveLocal(students);
    renderTable(students);
    showStatus('Datos cargados desde backend.');
  } catch (err) {
    const local = sortedStudents(loadLocal());
    renderTable(local);
    showStatus('No se pudo conectar al backend. Uso datos locales.', true);
  }
}

async function addStudent(student) {
  const clientId = getClientId();
  const payload = { ...student, clientId };
  try {
    const r = await fetch('/api/students', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!r.ok) {
      const err = await r.json();
      throw new Error(err.error || 'Error servidor');
    }
    const data = await r.json();
    const students = sortedStudents(data.students || []);
    saveLocal(students);
    renderTable(students);
    showStatus('Alumno agregado y guardado en backend.');
  } catch (err) {
    const local = sortedStudents(loadLocal());
    local.push(student);
    const saved = sortedStudents(local);
    saveLocal(saved);
    renderTable(saved);
    showStatus('No se pudo guardar en backend. Guardado localmente.', true);
  }
}

const form = document.getElementById('alumnoForm');
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = document.getElementById('nombre').value.trim();
  const age = Number(document.getElementById('edad').value);
  const grade = Number(document.getElementById('nota').value);

  if (!name || !age || Number.isNaN(age) || Number.isNaN(grade)) {
    showStatus('Complete todos los campos correctamente.', true);
    return;
  }

  const stud = { name, age, grade };
  await addStudent(stud);
  form.reset();
});

loadFromServer();
