import pg from 'pg';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Store local db.json in the project root
const DB_FILE = path.join(__dirname, '../db.json');

const isPostgresAvailable = !!process.env.POSTGRES_URL;

let pool = null;
if (isPostgresAvailable) {
  let connectionString = process.env.POSTGRES_URL;
  try {
    const parsedUrl = new URL(connectionString);
    parsedUrl.searchParams.delete('sslmode');
    connectionString = parsedUrl.toString();
  } catch (err) {
    console.error('Error parsing POSTGRES_URL connection string:', err);
  }

  pool = new pg.Pool({
    connectionString: connectionString,
    ssl: {
      rejectUnauthorized: false
    }
  });
}

export async function initDb() {
  if (isPostgresAvailable) {
    const client = await pool.connect();
    try {
      await client.query(`
        CREATE TABLE IF NOT EXISTS todos (
          id VARCHAR(255) PRIMARY KEY,
          title TEXT NOT NULL,
          content TEXT,
          description TEXT,
          status VARCHAR(50) DEFAULT 'todo',
          priority VARCHAR(50) DEFAULT 'medium',
          category VARCHAR(255) DEFAULT 'Chung',
          steps TEXT DEFAULT '',
          note TEXT DEFAULT '',
          logs JSONB DEFAULT '[]',
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
          username VARCHAR(255) DEFAULT 'default'
        );
      `);
      // Run migration for existing database structure
      await client.query(`
        ALTER TABLE todos ADD COLUMN IF NOT EXISTS username VARCHAR(255) DEFAULT 'default';
      `);
      console.log('Postgres table "todos" initialized and migrated successfully');
    } catch (err) {
      console.error('Error initializing Postgres database:', err);
    } finally {
      client.release();
    }
  } else {
    if (!fs.existsSync(DB_FILE)) {
      fs.writeFileSync(DB_FILE, JSON.stringify([], null, 2));
      console.log('Local JSON database initialized at:', DB_FILE);
    }
  }
}

export async function getTodos(username = 'default') {
  if (isPostgresAvailable) {
    try {
      const { rows } = await pool.query('SELECT * FROM todos WHERE username = $1 ORDER BY created_at DESC', [username]);
      // Normalize logs from string/json
      return rows.map(row => ({
        ...row,
        logs: typeof row.logs === 'string' ? JSON.parse(row.logs) : (row.logs || [])
      }));
    } catch (err) {
      console.error('Error querying Postgres:', err);
      throw err;
    }
  } else {
    try {
      const data = fs.readFileSync(DB_FILE, 'utf8');
      const allTodos = JSON.parse(data);
      return allTodos.filter(t => (t.username || 'default') === username);
    } catch (err) {
      console.error('Error reading local JSON DB:', err);
      return [];
    }
  }
}

export async function saveTodo(todo) {
  const username = todo.username || 'default';
  if (isPostgresAvailable) {
    const query = `
      INSERT INTO todos (id, title, content, description, status, priority, category, steps, note, logs, created_at, updated_at, username)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
      ON CONFLICT (id) DO UPDATE SET
        title = EXCLUDED.title,
        content = EXCLUDED.content,
        description = EXCLUDED.description,
        status = EXCLUDED.status,
        priority = EXCLUDED.priority,
        category = EXCLUDED.category,
        steps = EXCLUDED.steps,
        note = EXCLUDED.note,
        logs = EXCLUDED.logs,
        updated_at = EXCLUDED.updated_at,
        username = EXCLUDED.username
      RETURNING *
    `;
    const values = [
      todo.id,
      todo.title,
      todo.content || '',
      todo.description || '',
      todo.status || 'todo',
      todo.priority || 'medium',
      todo.category || 'Chung',
      todo.steps || '',
      todo.note || '',
      JSON.stringify(todo.logs || []),
      todo.created_at || new Date().toISOString(),
      new Date().toISOString(),
      username
    ];
    const { rows } = await pool.query(query, values);
    const saved = rows[0];
    return {
      ...saved,
      logs: typeof saved.logs === 'string' ? JSON.parse(saved.logs) : (saved.logs || [])
    };
  } else {
    let allTodos = [];
    try {
      const data = fs.readFileSync(DB_FILE, 'utf8');
      allTodos = JSON.parse(data);
    } catch (err) {
      console.error('Error reading local JSON DB on save:', err);
    }
    
    const index = allTodos.findIndex(t => t.id === todo.id);
    const updatedTodo = {
      ...todo,
      username,
      content: todo.content || '',
      description: todo.description || '',
      status: todo.status || 'todo',
      priority: todo.priority || 'medium',
      category: todo.category || 'Chung',
      steps: todo.steps || '',
      note: todo.note || '',
      logs: todo.logs || [],
      updated_at: new Date().toISOString()
    };
    if (index > -1) {
      updatedTodo.created_at = allTodos[index].created_at || updatedTodo.created_at || new Date().toISOString();
      allTodos[index] = updatedTodo;
    } else {
      updatedTodo.created_at = updatedTodo.created_at || new Date().toISOString();
      allTodos.unshift(updatedTodo);
    }
    fs.writeFileSync(DB_FILE, JSON.stringify(allTodos, null, 2));
    return updatedTodo;
  }
}

export async function deleteTodo(id, username = 'default') {
  if (isPostgresAvailable) {
    await pool.query('DELETE FROM todos WHERE id = $1 AND username = $2', [id, username]);
    return { success: true };
  } else {
    let allTodos = [];
    try {
      const data = fs.readFileSync(DB_FILE, 'utf8');
      allTodos = JSON.parse(data);
    } catch (err) {
      console.error('Error reading local JSON DB on delete:', err);
    }
    const filtered = allTodos.filter(t => !(t.id === id && (t.username || 'default') === username));
    fs.writeFileSync(DB_FILE, JSON.stringify(filtered, null, 2));
    return { success: true };
  }
}
