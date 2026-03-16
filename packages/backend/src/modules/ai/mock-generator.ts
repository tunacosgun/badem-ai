import { GeneratedFile } from './agents/base-agent';

export function generateMockProject(prompt: string): GeneratedFile[] {
  const appName = 'todo-app';

  return [
    {
      path: 'architecture.md',
      content: `# ${appName} Architecture\n\nGenerated from: "${prompt}"\n\n## Stack\n- Frontend: React + Tailwind\n- Backend: Express + SQLite\n- Auth: JWT\n\n## Endpoints\n- POST /api/auth/login\n- POST /api/auth/register\n- GET /api/todos\n- POST /api/todos\n- PATCH /api/todos/:id\n- DELETE /api/todos/:id\n`,
    },
    {
      path: 'package.json',
      content: JSON.stringify(
        {
          name: appName,
          version: '1.0.0',
          scripts: {
            dev: 'node server.js',
            start: 'node server.js',
          },
          dependencies: {
            express: '^4.21.0',
            cors: '^2.8.5',
            'better-sqlite3': '^11.0.0',
            jsonwebtoken: '^9.0.0',
            bcryptjs: '^2.4.3',
          },
        },
        null,
        2,
      ),
    },
    {
      path: 'server.js',
      content: `const express = require('express');
const cors = require('cors');
const Database = require('better-sqlite3');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const path = require('path');
const fs = require('fs');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const db = new Database(':memory:');
const SECRET = 'todo-secret-key';

// Initialize database
db.exec(\`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    name TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS todos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    completed INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );
\`);

// Seed a demo user
const hash = bcrypt.hashSync('demo123', 10);
db.prepare('INSERT OR IGNORE INTO users (email, password, name) VALUES (?, ?, ?)').run('demo@example.com', hash, 'Demo User');
db.prepare('INSERT INTO todos (user_id, title, completed) VALUES (1, ?, ?)').run('Learn Badem AI', 0);
db.prepare('INSERT INTO todos (user_id, title, completed) VALUES (1, ?, ?)').run('Build something amazing', 0);
db.prepare('INSERT INTO todos (user_id, title, completed) VALUES (1, ?, ?)').run('Ship to production', 0);

// Auth middleware
function auth(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token' });
  try {
    req.user = jwt.verify(token, SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid token' });
  }
}

// Auth routes
app.post('/api/auth/register', (req, res) => {
  const { email, password, name } = req.body;
  if (!email || !password || !name) return res.status(400).json({ error: 'Missing fields' });
  const hashed = bcrypt.hashSync(password, 10);
  try {
    const result = db.prepare('INSERT INTO users (email, password, name) VALUES (?, ?, ?)').run(email, hashed, name);
    const token = jwt.sign({ id: result.lastInsertRowid, email, name }, SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: result.lastInsertRowid, email, name } });
  } catch (err) {
    res.status(409).json({ error: 'Email already exists' });
  }
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user || !bcrypt.compareSync(password, user.password)) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  const token = jwt.sign({ id: user.id, email: user.email, name: user.name }, SECRET, { expiresIn: '7d' });
  res.json({ token, user: { id: user.id, email: user.email, name: user.name } });
});

// Todo routes
app.get('/api/todos', auth, (req, res) => {
  const todos = db.prepare('SELECT * FROM todos WHERE user_id = ? ORDER BY created_at DESC').all(req.user.id);
  res.json(todos);
});

app.post('/api/todos', auth, (req, res) => {
  const { title } = req.body;
  if (!title) return res.status(400).json({ error: 'Title required' });
  const result = db.prepare('INSERT INTO todos (user_id, title) VALUES (?, ?)').run(req.user.id, title);
  const todo = db.prepare('SELECT * FROM todos WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(todo);
});

app.patch('/api/todos/:id', auth, (req, res) => {
  const { completed, title } = req.body;
  const todo = db.prepare('SELECT * FROM todos WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!todo) return res.status(404).json({ error: 'Not found' });
  if (completed !== undefined) db.prepare('UPDATE todos SET completed = ? WHERE id = ?').run(completed ? 1 : 0, req.params.id);
  if (title) db.prepare('UPDATE todos SET title = ? WHERE id = ?').run(title, req.params.id);
  const updated = db.prepare('SELECT * FROM todos WHERE id = ?').get(req.params.id);
  res.json(updated);
});

app.delete('/api/todos/:id', auth, (req, res) => {
  const todo = db.prepare('SELECT * FROM todos WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!todo) return res.status(404).json({ error: 'Not found' });
  db.prepare('DELETE FROM todos WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// Dashboard stats
app.get('/api/stats', auth, (req, res) => {
  const total = db.prepare('SELECT COUNT(*) as count FROM todos WHERE user_id = ?').get(req.user.id);
  const completed = db.prepare('SELECT COUNT(*) as count FROM todos WHERE user_id = ? AND completed = 1').get(req.user.id);
  res.json({ total: total.count, completed: completed.count, pending: total.count - completed.count });
});

// Serve SPA
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => console.log(\`Server running on port \${PORT}\`));
`,
    },
    {
      path: 'public/index.html',
      content: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Todo App</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <script>tailwindcss.config={theme:{extend:{colors:{primary:'#6366f1',accent:'#22d3ee'}}}}</script>
</head>
<body class="bg-gray-950 text-white min-h-screen">
  <div id="app"></div>
  <script>
    let token = localStorage.getItem('token');
    let user = null;
    const API = '';

    async function api(path, opts = {}) {
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = 'Bearer ' + token;
      const res = await fetch(API + path, { ...opts, headers });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Request failed');
      }
      return res.json();
    }

    function render() {
      if (!token) return renderLogin();
      renderDashboard();
    }

    function renderLogin() {
      document.getElementById('app').innerHTML = \`
        <div class="min-h-screen flex items-center justify-center p-4">
          <div class="w-full max-w-sm bg-gray-900 rounded-2xl p-8 border border-gray-800">
            <h1 class="text-2xl font-bold mb-1">Welcome back</h1>
            <p class="text-gray-400 text-sm mb-6">Sign in to your todo dashboard</p>
            <div id="login-error" class="hidden text-red-400 text-sm mb-4 p-2 bg-red-900/20 rounded"></div>
            <input id="email" type="email" placeholder="Email" value="demo@example.com" class="w-full mb-3 px-4 py-2.5 rounded-lg bg-gray-800 border border-gray-700 focus:border-primary focus:outline-none text-sm">
            <input id="password" type="password" placeholder="Password" value="demo123" class="w-full mb-4 px-4 py-2.5 rounded-lg bg-gray-800 border border-gray-700 focus:border-primary focus:outline-none text-sm">
            <button onclick="login()" class="w-full py-2.5 bg-primary hover:bg-indigo-500 rounded-lg font-medium transition-colors text-sm">Sign In</button>
            <p class="text-center text-gray-500 text-xs mt-4">Demo: demo@example.com / demo123</p>
          </div>
        </div>\`;
    }

    async function login() {
      const email = document.getElementById('email').value;
      const password = document.getElementById('password').value;
      try {
        const data = await api('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
        token = data.token;
        user = data.user;
        localStorage.setItem('token', token);
        render();
      } catch (e) {
        const el = document.getElementById('login-error');
        el.textContent = e.message;
        el.classList.remove('hidden');
      }
    }

    async function renderDashboard() {
      const [todos, stats] = await Promise.all([api('/api/todos'), api('/api/stats')]);
      document.getElementById('app').innerHTML = \`
        <div class="max-w-2xl mx-auto p-4 py-8">
          <div class="flex items-center justify-between mb-8">
            <div>
              <h1 class="text-2xl font-bold">Dashboard</h1>
              <p class="text-gray-400 text-sm">Manage your tasks</p>
            </div>
            <button onclick="logout()" class="px-3 py-1.5 text-sm bg-gray-800 hover:bg-gray-700 rounded-lg transition-colors">Logout</button>
          </div>

          <div class="grid grid-cols-3 gap-4 mb-8">
            <div class="bg-gray-900 rounded-xl p-4 border border-gray-800">
              <p class="text-gray-400 text-xs uppercase tracking-wider">Total</p>
              <p class="text-2xl font-bold mt-1">\${stats.total}</p>
            </div>
            <div class="bg-gray-900 rounded-xl p-4 border border-gray-800">
              <p class="text-gray-400 text-xs uppercase tracking-wider">Completed</p>
              <p class="text-2xl font-bold mt-1 text-green-400">\${stats.completed}</p>
            </div>
            <div class="bg-gray-900 rounded-xl p-4 border border-gray-800">
              <p class="text-gray-400 text-xs uppercase tracking-wider">Pending</p>
              <p class="text-2xl font-bold mt-1 text-amber-400">\${stats.pending}</p>
            </div>
          </div>

          <div class="flex gap-2 mb-6">
            <input id="new-todo" type="text" placeholder="Add a new task..." class="flex-1 px-4 py-2.5 rounded-lg bg-gray-900 border border-gray-800 focus:border-primary focus:outline-none text-sm" onkeypress="if(event.key==='Enter')addTodo()">
            <button onclick="addTodo()" class="px-5 py-2.5 bg-primary hover:bg-indigo-500 rounded-lg font-medium transition-colors text-sm">Add</button>
          </div>

          <div class="space-y-2">
            \${todos.map(t => \`
              <div class="flex items-center gap-3 bg-gray-900 rounded-lg px-4 py-3 border border-gray-800 group">
                <button onclick="toggleTodo(\${t.id}, \${!t.completed})" class="w-5 h-5 rounded border-2 flex-shrink-0 flex items-center justify-center transition-colors \${t.completed ? 'bg-primary border-primary' : 'border-gray-600 hover:border-primary'}">
                  \${t.completed ? '<svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7"/></svg>' : ''}
                </button>
                <span class="flex-1 text-sm \${t.completed ? 'line-through text-gray-500' : ''}">\${t.title}</span>
                <button onclick="deleteTodo(\${t.id})" class="opacity-0 group-hover:opacity-100 text-gray-500 hover:text-red-400 transition-all text-sm">Delete</button>
              </div>
            \`).join('')}
            \${todos.length === 0 ? '<p class="text-center text-gray-500 py-8">No todos yet. Add one above!</p>' : ''}
          </div>
        </div>\`;
    }

    async function addTodo() {
      const input = document.getElementById('new-todo');
      const title = input.value.trim();
      if (!title) return;
      await api('/api/todos', { method: 'POST', body: JSON.stringify({ title }) });
      input.value = '';
      renderDashboard();
    }

    async function toggleTodo(id, completed) {
      await api('/api/todos/' + id, { method: 'PATCH', body: JSON.stringify({ completed }) });
      renderDashboard();
    }

    async function deleteTodo(id) {
      await api('/api/todos/' + id, { method: 'DELETE' });
      renderDashboard();
    }

    function logout() {
      token = null;
      user = null;
      localStorage.removeItem('token');
      render();
    }

    render();
  </script>
</body>
</html>`,
    },
    {
      path: 'Dockerfile',
      content: `FROM node:22-alpine
WORKDIR /app
COPY package.json ./
RUN npm install --production
COPY . .
EXPOSE 3000
CMD ["node", "server.js"]
`,
    },
    {
      path: '.dockerignore',
      content: `node_modules
.git
`,
    },
  ];
}
