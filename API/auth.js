/**
 * Authentication Module - JWT-based auth with SQLite persistence
 * Handles signup, login, token verification
 */

const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// SQLite DB initialization
const dbPath = path.join(__dirname, '..', 'karma-users.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) console.error('DB connection error:', err);
  else {
    console.log('✓ Connected to SQLite database:', dbPath);
    // Auto-create users table if not exists
    db.run(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        username TEXT UNIQUE NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        last_login DATETIME
      )
    `, (err) => {
      if (err) console.error('Table creation error:', err);
      else console.log('✓ Users table ready');
    });
  }
});

const JWT_SECRET = process.env.JWT_SECRET || 'karma-fx-t-secret-key-change-in-prod';
const JWT_EXPIRY = '30d';

// Middleware: Verify JWT Token
const verifyToken = (req, res, next) => {
  const token = req.headers['authorization']?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token provided' });
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    res.status(403).json({ error: 'Invalid token' });
  }
};

// POST /api/auth/signup - Register new user
router.post('/signup', async (req, res) => {
  const { email, username, password } = req.body;
  
  // Validation
  if (!email || !username || !password) {
    return res.status(400).json({ error: 'Email, username, and password required' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }

  try {
    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);
    
    // Insert into DB
    db.run(
      `INSERT INTO users (email, username, password_hash) VALUES (?, ?, ?)`,
      [email, username, passwordHash],
      function (err) {
        if (err) {
              // Handle SQLite constraint errors more explicitly
              if (err.code === 'SQLITE_CONSTRAINT' || (err.message && err.message.includes('UNIQUE'))) {
                // Try to detect which field caused the constraint failure
                const lower = (err.message || '').toLowerCase();
                const field = lower.includes('email') ? 'email' : (lower.includes('username') ? 'username' : 'email/username');
                return res.status(409).json({ error: `${field} already exists` });
              }
              console.error('DB insert error:', err);
              return res.status(500).json({ error: 'Signup failed' });
            }
        
        // Generate JWT
        const token = jwt.sign(
          { id: this.lastID, email, username },
          JWT_SECRET,
          { expiresIn: JWT_EXPIRY }
        );
        
        res.status(201).json({ 
          message: 'Signup successful',
          token,
          user: { id: this.lastID, email, username }
        });
      }
    );
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/auth/login - Authenticate user
router.post('/login', (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password required' });
  }

  db.get(
    `SELECT id, email, username, password_hash FROM users WHERE email = ?`,
    [email],
    async (err, user) => {
      if (err) return res.status(500).json({ error: 'Database error' });
      if (!user) return res.status(401).json({ error: 'Invalid email or password' });

      // Check password
      const isValid = await bcrypt.compare(password, user.password_hash);
      if (!isValid) return res.status(401).json({ error: 'Invalid email or password' });

      // Update last_login
      db.run(`UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?`, [user.id]);

      // Generate JWT
      const token = jwt.sign(
        { id: user.id, email: user.email, username: user.username },
        JWT_SECRET,
        { expiresIn: JWT_EXPIRY }
      );

      res.json({
        message: 'Login successful',
        token,
        user: { id: user.id, email: user.email, username: user.username }
      });
    }
  );
});

// POST /api/auth/verify - Verify current token
router.post('/verify', verifyToken, (req, res) => {
  res.json({ valid: true, user: req.user });
});

// GET /api/auth/me - Get current user profile (requires auth)
router.get('/me', verifyToken, (req, res) => {
  db.get(
    `SELECT id, email, username, created_at, last_login FROM users WHERE id = ?`,
    [req.user.id],
    (err, user) => {
      if (err || !user) return res.status(404).json({ error: 'User not found' });
      res.json(user);
    }
  );
});

// POST /api/auth/logout - Client-side token deletion (server-side: token expires naturally)
router.post('/logout', (req, res) => {
  res.json({ message: 'Logout successful - token should be deleted client-side' });
});

module.exports = router;
