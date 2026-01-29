const express = require('express');
const cors = require('cors');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('./db');
const oracledb = require('oracledb');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = 'your_super_secret_key'; // CHANGE THIS IN PRODUCTION

// Middleware
app.use(cors());
app.use(express.json());

// Authentication middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (token == null) return res.sendStatus(401); // if there isn't any token

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.sendStatus(403);
    req.user = user;
    next();
  });
};

// --- AUTH ROUTES ---

app.post('/api/auth/signup', async (req, res) => {
  const { fullName, email, password } = req.body;

  if (!fullName || !email || !password) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const result = await db.simpleExecute(
      'INSERT INTO users (fullName, email, password) VALUES (:fullName, :email, :password) RETURNING id INTO :id',
      { fullName, email, password: hashedPassword, id: { type: oracledb.NUMBER, dir: oracledb.BIND_OUT } }
    );
        const userId = result.outBinds.id[0];
    const accessToken = jwt.sign({ userId: userId, email: email }, JWT_SECRET, { expiresIn: '1h' });
    res.status(201).json({ message: 'User created successfully', accessToken });
  } catch (err) {
    if (err.errorNum === 1) { // Unique constraint violation
      return res.status(409).json({ error: 'Email already exists' });
    }
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  try {
    const result = await db.simpleExecute('SELECT * FROM users WHERE email = :email', { email });
    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = result.rows[0];
    const isMatch = await bcrypt.compare(password, user.PASSWORD);

    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const accessToken = jwt.sign({ userId: user.ID, email: user.EMAIL }, JWT_SECRET, { expiresIn: '1h' });
    res.json({ accessToken });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- PROFILE ROUTE ---
app.get('/api/profile', authenticateToken, async (req, res) => {
    try {
      const result = await db.simpleExecute(
        'SELECT ID, FULLNAME, EMAIL, SUBSCRIPTIONPLAN, createdAt AS CREATEDAT FROM users WHERE id = :userId',
        { userId: req.user.userId }
      );
      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'User not found' });
      }
      res.json(result.rows[0]);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

app.put('/api/profile', authenticateToken, async (req, res) => {
    const { fullName, email } = req.body;
    const userId = req.user.userId;

    if (!fullName || !email) {
        return res.status(400).json({ error: 'Full name and email are required' });
    }

    try {
        const result = await db.simpleExecute(
            'UPDATE users SET fullName = :fullName, email = :email WHERE id = :userId',
            { fullName, email, userId }
        );

        if (result.rowsAffected === 0) {
            return res.status(404).json({ error: 'User not found' });
        }

        res.json({ message: 'Profile updated successfully' });
    } catch (err) {
        if (err.errorNum === 1) { // Unique constraint violation for email
            return res.status(409).json({ error: 'Email already in use by another account.' });
        }
        res.status(500).json({ error: 'Failed to update profile' });
    }
});


// --- TASK ROUTES ---

app.get('/api/tasks', authenticateToken, async (req, res) => {
  try {
    const result = await db.simpleExecute('SELECT * FROM tasks WHERE userId = :userId', { userId: req.user.userId });
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/tasks', authenticateToken, async (req, res) => {
  const { title, category, dueDate } = req.body;
  try {
    const result = await db.simpleExecute(
      'INSERT INTO tasks (userId, title, category, completed, dueDate) VALUES (:userId, :title, :category, 0, :dueDate) RETURNING id INTO :id',
      { 
        userId: req.user.userId, 
        title, 
        category, 
        dueDate: dueDate ? new Date(dueDate) : null, // Convert string to Date object
        id: { type: oracledb.NUMBER, dir: oracledb.BIND_OUT } 
      }
    );
    const taskId = result.outBinds.id[0];
    const newTask = {
        ID: taskId,
        TITLE: title,
        CATEGORY: category,
        COMPLETED: 0,
        USERID: req.user.userId,
        CREATEDAT: new Date(),
        COMPLETEDAT: null,
        DUEDATE: dueDate || null
    };
    res.status(201).json(newTask);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/tasks/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;
  const { title, category, completed, dueDate } = req.body;

  // Build the update query dynamically based on provided fields
  let updateFields = [];
  let binds = { id, userId: req.user.userId };

  if (title !== undefined) {
    updateFields.push('title = :title');
    binds.title = title;
  }
  if (category !== undefined) {
    updateFields.push('category = :category');
    binds.category = category;
  }
  if (completed !== undefined) {
    updateFields.push('completed = :completed');
    binds.completed = completed ? 1 : 0;
    updateFields.push('completedAt = :completedAt');
    binds.completedAt = completed ? new Date() : null;
  }
  if (dueDate !== undefined) {
    updateFields.push('dueDate = :dueDate');
    binds.dueDate = dueDate ? new Date(dueDate) : null;
  }

  if (updateFields.length === 0) {
    return res.status(400).json({ error: 'No fields to update' });
  }

  const query = `UPDATE tasks SET ${updateFields.join(', ')} WHERE id = :id AND userId = :userId`;

  try {
    const result = await db.simpleExecute(query, binds);
    if (result.rowsAffected === 0) {
        return res.status(404).json({ error: 'Task not found or you do not have permission to update it' });
    }
    res.json({ message: 'Task updated successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/tasks/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;
  try {
    const result = await db.simpleExecute('DELETE FROM tasks WHERE id = :id AND userId = :userId', { id, userId: req.user.userId });
    if (result.rowsAffected === 0) {
        return res.status(404).json({ error: 'Task not found or you do not have permission to delete it' });
    }
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


// --- NOTE ROUTES ---

app.get('/api/notes', authenticateToken, async (req, res) => {
  try {
    const result = await db.simpleExecute('SELECT * FROM notes WHERE userId = :userId', { userId: req.user.userId });
    const notes = result.rows;
    if (notes) {
        for (const note of notes) {
            if (note.CONTENT && typeof note.CONTENT.getData === 'function') {
                note.CONTENT = await note.CONTENT.getData();
            }
        }
    }
    res.json(notes);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/notes', authenticateToken, async (req, res) => {
  const { title, content } = req.body;
  try {
    const result = await db.simpleExecute(
      'INSERT INTO notes (userId, title, content) VALUES (:userId, :title, :content) RETURNING id INTO :id',
      { userId: req.user.userId, title, content, id: { type: oracledb.NUMBER, dir: oracledb.BIND_OUT } }
    );
        const noteId = result.outBinds.id[0];
    const newNote = {
        ID: noteId,
        TITLE: title,
        CONTENT: content,
        USERID: req.user.userId,
        CREATEDAT: new Date(),
        UPDATEDAT: new Date()
    };
    res.status(201).json(newNote);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/notes/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;
  const { title, content } = req.body;
  try {
    const result = await db.simpleExecute(
      'UPDATE notes SET title = :title, content = :content WHERE id = :id AND userId = :userId',
      { title, content, id, userId: req.user.userId }
    );
    if (result.rowsAffected === 0) {
        return res.status(404).json({ error: 'Note not found or you do not have permission to update it' });
    }
    res.json({ message: 'Note updated successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/notes/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;
  try {
    const result = await db.simpleExecute('DELETE FROM notes WHERE id = :id AND userId = :userId', { id, userId: req.user.userId });
    if (result.rowsAffected === 0) {
        return res.status(404).json({ error: 'Note not found or you do not have permission to delete it' });
    }
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


// --- Server Initialization ---

db.initialize().then(() => {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}).catch(err => {
  console.error('Error initializing database:', err);
  process.exit(1);
});

process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  server.close(() => {
    console.log('HTTP server closed');
    db.close().then(() => {
      process.exit(0);
    });
  });
});