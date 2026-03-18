const express = require('express');
const path = require('path');
const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const db = new Map();

function sortStudents(list) {
  return [...list].sort((a, b) => {
    if (b.grade !== a.grade) return b.grade - a.grade;
    return a.name.localeCompare(b.name, 'es', { sensitivity: 'base' });
  });
}

app.get('/api/students', (req, res) => {
  const clientId = req.query.clientId;
  if (!clientId) {
    return res.status(400).json({ error: 'clientId query required' });
  }
  const list = db.get(clientId) || [];
  return res.json({ students: sortStudents(list) });
});

app.post('/api/students', (req, res) => {
  const { clientId, name, age, grade } = req.body;
  if (!clientId || !name || !age || typeof grade !== 'number') {
    return res.status(400).json({ error: 'clientId, name, age, grade required' });
  }
  const parsedAge = Number(age);
  if (!name.trim() || Number.isNaN(parsedAge) || parsedAge <= 0) {
    return res.status(400).json({ error: 'Invalid age or name' });
  }

  const student = {
    name: name.trim(),
    age: parsedAge,
    grade,
    createdAt: Date.now(),
  };

  const current = db.get(clientId) || [];
  current.push(student);
  db.set(clientId, current);

  return res.json({ students: sortStudents(current) });
});

app.use((req, res, next) => {
  if (req.path.startsWith('/api')) return next();
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(port, '0.0.0.0', () => {
  console.log(`Server running on http://localhost:${port}`);
});
