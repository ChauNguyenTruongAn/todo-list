import express from 'express';
import cors from 'cors';
import { getTodos, saveTodo, deleteTodo, initDb } from './db.js';

const app = express();

app.use(cors());
app.use(express.json());

// Initialize DB schema on startup
initDb();

// Endpoints
app.get('/api/todos', async (req, res) => {
  try {
    const username = req.headers['x-username'] || 'default';
    const todos = await getTodos(username);
    res.json(todos);
  } catch (err) {
    console.error('Error getting todos:', err);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/todos', async (req, res) => {
  try {
    const username = req.headers['x-username'] || 'default';
    const todo = req.body;
    todo.username = username; // Enforce user scoping
    const saved = await saveTodo(todo);
    res.json(saved);
  } catch (err) {
    console.error('Error saving todo:', err);
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/todos/:id', async (req, res) => {
  try {
    const username = req.headers['x-username'] || 'default';
    const todo = req.body;
    todo.id = req.params.id;
    todo.username = username; // Enforce user scoping
    const saved = await saveTodo(todo);
    res.json(saved);
  } catch (err) {
    console.error('Error updating todo:', err);
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/todos/:id', async (req, res) => {
  try {
    const username = req.headers['x-username'] || 'default';
    const result = await deleteTodo(req.params.id, username);
    res.json(result);
  } catch (err) {
    console.error('Error deleting todo:', err);
    res.status(500).json({ error: err.message });
  }
});

// A fallback error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal Server Error' });
});

export default app;
