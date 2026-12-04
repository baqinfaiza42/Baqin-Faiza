import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../db/database.ts';
import {
  type AuthenticatedRequest,
  requireAuth,
  signAdminToken,
} from '../middleware/auth.ts';

const router = Router();

// Check whether an admin account has been configured yet
router.get('/status', (_req, res) => {
  const row = db
    .prepare("SELECT COUNT(*) as total FROM admins WHERE role = 'admin'")
    .get() as { total: number };
  res.json({
    hasAdmin: row.total > 0,
    adminCount: row.total,
  });
});

// One-time first-run admin setup (atomically locks once an admin exists)
router.post('/setup', async (req, res) => {
  try {
    const existing = db
      .prepare("SELECT COUNT(*) as total FROM admins WHERE role = 'admin'")
      .get() as { total: number };
    if (existing.total > 0) {
      res.status(409).json({
        error: 'Akun admin utama sudah dibuat. Silakan login menggunakan akun yang terdaftar.',
      });
      return;
    }

    const username = String(req.body?.username || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const fullName = String(req.body?.fullName || '').trim();
    const password = String(req.body?.password || '');

    if (username.length < 3 || username.length > 40) {
      res.status(400).json({ error: 'Username harus 3–40 karakter.' });
      return;
    }
    if (!email.includes('@') || email.length < 5) {
      res.status(400).json({ error: 'Alamat email tidak valid.' });
      return;
    }
    if (fullName.length < 2) {
      res.status(400).json({ error: 'Nama lengkap minimal 2 karakter.' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'Password minimal 6 karakter.' });
      return;
    }

    const dup = db
      .prepare('SELECT id FROM admins WHERE lower(username) = lower(?) OR lower(email) = lower(?)')
      .get(username, email);
    if (dup) {
      res.status(409).json({ error: 'Username atau email sudah digunakan.' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const result = db
      .prepare(
        'INSERT INTO admins (username, email, full_name, password_hash, role) VALUES (?, ?, ?, ?, ?)'
      )
      .run(username, email, fullName, passwordHash, 'admin');

    const adminId = Number(result.lastInsertRowid);
    const payload = {
      adminId,
      username,
      email,
      fullName,
      role: 'admin',
    };
    const token = signAdminToken(payload);

    res.status(201).json({
      token,
      admin: payload,
    });
  } catch (error) {
    console.error('Admin setup error:', error);
    res.status(500).json({ error: 'Gagal menyimpan akun admin pertama.' });
  }
});

// Public visitor account registration (always assigns 'user' role on server)
router.post('/register', async (req, res) => {
  try {
    const username = String(req.body?.username || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const fullName = String(req.body?.fullName || '').trim();
    const password = String(req.body?.password || '');

    if (username.length < 3 || username.length > 40) {
      res.status(400).json({ error: 'Username harus 3–40 karakter.' });
      return;
    }
    if (!email.includes('@') || email.length < 5) {
      res.status(400).json({ error: 'Alamat email tidak valid.' });
      return;
    }
    if (fullName.length < 2) {
      res.status(400).json({ error: 'Nama lengkap minimal 2 karakter.' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'Password minimal 6 karakter.' });
      return;
    }

    const dup = db
      .prepare('SELECT id FROM admins WHERE lower(username) = lower(?) OR lower(email) = lower(?)')
      .get(username, email);
    if (dup) {
      res.status(409).json({ error: 'Username atau email sudah terdaftar.' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const result = db
      .prepare(
        'INSERT INTO admins (username, email, full_name, password_hash, role) VALUES (?, ?, ?, ?, ?)'
      )
      .run(username, email, fullName, passwordHash, 'user');

    const adminId = Number(result.lastInsertRowid);
    const payload = {
      adminId,
      username,
      email,
      fullName,
      role: 'user',
    };
    const token = signAdminToken(payload);

    res.status(201).json({
      token,
      admin: payload,
    });
  } catch (error) {
    console.error('User register error:', error);
    res.status(500).json({ error: 'Gagal membuat akun baru.' });
  }
});

// Login using username or email + password (supports both admin and user roles)
router.post('/login', async (req, res) => {
  try {
    const identifier = String(req.body?.identifier || '').trim();
    const password = String(req.body?.password || '');

    if (!identifier || !password) {
      res.status(400).json({ error: 'Username/email dan password wajib diisi.' });
      return;
    }

    const account = db
      .prepare(
        'SELECT id, username, email, full_name, password_hash, role FROM admins WHERE lower(email) = lower(?) OR lower(username) = lower(?)'
      )
      .get(identifier, identifier) as
      | {
          id: number;
          username: string;
          email: string;
          full_name: string;
          password_hash: string;
          role: string;
        }
      | undefined;

    if (!account) {
      res.status(401).json({ error: 'Username/email atau password tidak sesuai.' });
      return;
    }

    const isValid = await bcrypt.compare(password, account.password_hash);
    if (!isValid) {
      res.status(401).json({ error: 'Username/email atau password tidak sesuai.' });
      return;
    }

    const payload = {
      adminId: account.id,
      username: account.username,
      email: account.email,
      fullName: account.full_name,
      role: account.role,
    };
    const token = signAdminToken(payload);

    res.json({
      token,
      admin: payload,
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Terjadi kesalahan saat proses login.' });
  }
});

router.get('/me', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({ admin: req.admin });
});

export default router;
