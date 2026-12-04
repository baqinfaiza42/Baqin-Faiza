import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';

// Use env JWT_SECRET when set, or an ephemeral cryptographic secret in memory
const JWT_SECRET = process.env.JWT_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

export interface AdminTokenPayload {
  adminId: number;
  username: string;
  email: string;
  fullName: string;
  role: string;
}

export interface AuthenticatedRequest extends Request {
  admin?: AdminTokenPayload;
}

export function signAdminToken(payload: AdminTokenPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '12h' });
}

export function verifyAdminToken(token: string): AdminTokenPayload {
  return jwt.verify(token, JWT_SECRET) as AdminTokenPayload;
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Akses ditolak. Silakan masuk terlebih dahulu.' });
    return;
  }

  const token = authHeader.slice(7).trim();
  try {
    const decoded = verifyAdminToken(token);
    if (decoded.role !== 'admin' && decoded.role !== 'user') {
      res.status(403).json({ error: 'Hak akses tidak valid.' });
      return;
    }
    req.admin = decoded;
    next();
  } catch {
    res.status(401).json({ error: 'Sesi Anda tidak valid atau sudah kedaluwarsa. Silakan login kembali.' });
  }
}

export function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Akses ditolak. Token autentikasi admin tidak ditemukan.' });
    return;
  }

  const token = authHeader.slice(7).trim();
  try {
    const decoded = verifyAdminToken(token);
    if (decoded.role !== 'admin') {
      res.status(403).json({ error: 'Hak akses khusus admin.' });
      return;
    }
    req.admin = decoded;
    next();
  } catch {
    res.status(401).json({ error: 'Sesi admin tidak valid atau sudah kedaluwarsa. Silakan login kembali.' });
  }
}

export function optionalAdmin(req: AuthenticatedRequest, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    try {
      const decoded = verifyAdminToken(token);
      if (decoded.role === 'admin') {
        req.admin = decoded;
      }
    } catch {
      // Ignore invalid optional token for public requests
    }
  }
  next();
}
