import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { db } from '../db/database.ts';
import { type AuthenticatedRequest, requireAdmin, requireAuth } from '../middleware/auth.ts';
import { removeUploadedFileIfLocal, uploadPhotoMiddleware } from '../middleware/upload.ts';
import { collectProjectFiles, createZipBuffer } from '../utils/zipBuilder.ts';
import { generatePhpMyAdminSqlDump } from '../utils/mysqlDump.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRootDir = path.resolve(__dirname, '..', '..');

const router = Router();

function isValidImageUrl(url: string): boolean {
  if (url.startsWith('/uploads/') || url.startsWith('/src/assets/')) {
    return true;
  }
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function recalculatePlacePriceRange(placeId: number) {
  const stats = db
    .prepare(
      'SELECT MIN(price) as min_p, MAX(price) as max_p FROM menus WHERE place_id = ? AND is_available = 1'
    )
    .get(placeId) as { min_p: number | null; max_p: number | null };

  if (stats && stats.min_p !== null && stats.max_p !== null) {
    db.prepare(
      "UPDATE seblak_places SET price_min = ?, price_max = ?, updated_at = datetime('now') WHERE id = ?"
    ).run(stats.min_p, stats.max_p, placeId);
  }
}

// Dashboard analytics & ringkasan jumlah tempat seblak
router.get('/dashboard', requireAdmin, (_req, res) => {
  try {
    const summary = db
      .prepare(
        `SELECT
          (SELECT COUNT(*) FROM seblak_places) AS totalPlaces,
          (SELECT COUNT(*) FROM seblak_places WHERE is_active = 1) AS activePlaces,
          (SELECT COUNT(*) FROM seblak_places WHERE is_recommended = 1) AS recommendedPlaces,
          (SELECT COUNT(*) FROM menus) AS totalMenus,
          (SELECT COUNT(*) FROM photos) AS totalPhotos,
          (SELECT COUNT(*) FROM reviews) AS totalReviews,
          (SELECT ROUND(AVG(rating), 1) FROM reviews) AS avgRating`
      )
      .get();

    const byDistrict = db
      .prepare(
        `SELECT d.id, d.name, COUNT(p.id) as count
         FROM districts d
         LEFT JOIN seblak_places p ON p.district_id = d.id
         GROUP BY d.id
         ORDER BY count DESC, d.name ASC`
      )
      .all();

    const byCategory = db
      .prepare(
        `SELECT c.id, c.name, COUNT(p.id) as count
         FROM categories c
         LEFT JOIN seblak_places p ON p.category_id = c.id
         GROUP BY c.id
         ORDER BY count DESC, c.name ASC`
      )
      .all();

    const recentReviews = db
      .prepare(
        `SELECT r.*, p.name AS place_name
         FROM reviews r
         JOIN seblak_places p ON p.id = r.place_id
         ORDER BY r.id DESC
         LIMIT 6`
      )
      .all();

    res.json({
      summary,
      byDistrict,
      byCategory,
      recentReviews,
    });
  } catch (error) {
    console.error('Admin dashboard error:', error);
    res.status(500).json({ error: 'Gagal memuat ringkasan dashboard.' });
  }
});

// Create new seblak place (available to admin & authenticated user)
router.post('/places', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const {
      categoryId,
      districtId,
      name,
      ownerName = '',
      description = '',
      address,
      subdistrict = '',
      latitude,
      longitude,
      openingHours = '',
      openHourNum = 11,
      closeHourNum = 22,
      phoneWhatsapp = '',
      instagram = '',
      facilities = '',
      spiceLevels = 'Level 1 - 5',
      priceMin = 0,
      priceMax = 0,
      isActive = true,
      isRecommended = false,
      dataSourceNote = 'Diinput oleh Admin Sistem',
    } = req.body || {};

    const cleanName = String(name || '').trim();
    const cleanAddress = String(address || '').trim();
    const catId = Number(categoryId);
    const distId = Number(districtId);
    const lat = Number(latitude);
    const lng = Number(longitude);

    if (cleanName.length < 2) {
      res.status(400).json({ error: 'Nama tempat usaha wajib diisi (min. 2 karakter).' });
      return;
    }
    if (cleanAddress.length < 5) {
      res.status(400).json({ error: 'Alamat lengkap wajib diisi.' });
      return;
    }
    if (!Number.isInteger(catId) || !Number.isInteger(distId)) {
      res.status(400).json({ error: 'Kategori dan kecamatan wajib dipilih.' });
      return;
    }
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      res.status(400).json({ error: 'Koordinat latitude dan longitude harus valid.' });
      return;
    }

    const result = db
      .prepare(
        `INSERT INTO seblak_places (
          category_id, district_id, name, owner_name, description, address, subdistrict,
          latitude, longitude, opening_hours, open_hour_num, close_hour_num,
          phone_whatsapp, instagram, facilities, spice_levels, price_min, price_max,
          is_active, is_recommended, data_source_note
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        catId,
        distId,
        cleanName,
        String(ownerName).trim(),
        String(description).trim(),
        cleanAddress,
        String(subdistrict).trim(),
        lat,
        lng,
        String(openingHours).trim(),
        Math.max(0, Math.min(23, Number(openHourNum) || 11)),
        Math.max(0, Math.min(23, Number(closeHourNum) || 22)),
        String(phoneWhatsapp).trim(),
        String(instagram).trim(),
        String(facilities).trim(),
        String(spiceLevels).trim() || 'Level 1 - 5',
        Math.max(0, Number(priceMin) || 0),
        Math.max(0, Number(priceMax) || 0),
        req.admin?.role === 'admin' ? (isActive ? 1 : 0) : 1,
        req.admin?.role === 'admin' ? (isRecommended ? 1 : 0) : 0,
        req.admin?.role === 'admin'
          ? String(dataSourceNote).trim()
          : `Ditambahkan oleh ${req.admin?.fullName || 'Pengguna'}`
      );

    const created = db
      .prepare('SELECT * FROM seblak_places WHERE id = ?')
      .get(Number(result.lastInsertRowid));
    res.status(201).json(created);
  } catch (error) {
    console.error('Create place error:', error);
    res.status(500).json({ error: 'Gagal menambahkan tempat usaha seblak.' });
  }
});

// Update seblak place (available to admin & authenticated user)
router.put('/places/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'ID tempat tidak valid.' });
      return;
    }

    const existing = db.prepare('SELECT * FROM seblak_places WHERE id = ?').get(id) as
      | { is_active: number; is_recommended: number; data_source_note: string }
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Tempat seblak tidak ditemukan.' });
      return;
    }

    const {
      categoryId,
      districtId,
      name,
      ownerName = '',
      description = '',
      address,
      subdistrict = '',
      latitude,
      longitude,
      openingHours = '',
      openHourNum = 11,
      closeHourNum = 22,
      phoneWhatsapp = '',
      instagram = '',
      facilities = '',
      spiceLevels = 'Level 1 - 5',
      priceMin = 0,
      priceMax = 0,
      isActive = true,
      isRecommended = false,
      dataSourceNote = '',
    } = req.body || {};

    const cleanName = String(name || '').trim();
    const cleanAddress = String(address || '').trim();
    const catId = Number(categoryId);
    const distId = Number(districtId);
    const lat = Number(latitude);
    const lng = Number(longitude);

    if (cleanName.length < 2 || cleanAddress.length < 5) {
      res.status(400).json({ error: 'Nama usaha dan alamat wajib diisi lengkap.' });
      return;
    }
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      res.status(400).json({ error: 'Koordinat lokasi tidak valid.' });
      return;
    }

    db.prepare(
      `UPDATE seblak_places SET
        category_id = ?, district_id = ?, name = ?, owner_name = ?, description = ?,
        address = ?, subdistrict = ?, latitude = ?, longitude = ?,
        opening_hours = ?, open_hour_num = ?, close_hour_num = ?,
        phone_whatsapp = ?, instagram = ?, facilities = ?, spice_levels = ?,
        price_min = ?, price_max = ?, is_active = ?, is_recommended = ?,
        data_source_note = ?, updated_at = datetime('now')
       WHERE id = ?`
    ).run(
      catId,
      distId,
      cleanName,
      String(ownerName).trim(),
      String(description).trim(),
      cleanAddress,
      String(subdistrict).trim(),
      lat,
      lng,
      String(openingHours).trim(),
      Math.max(0, Math.min(23, Number(openHourNum) || 11)),
      Math.max(0, Math.min(23, Number(closeHourNum) || 22)),
      String(phoneWhatsapp).trim(),
      String(instagram).trim(),
      String(facilities).trim(),
      String(spiceLevels).trim() || 'Level 1 - 5',
      Math.max(0, Number(priceMin) || 0),
      Math.max(0, Number(priceMax) || 0),
      req.admin?.role === 'admin' ? (isActive ? 1 : 0) : existing.is_active,
      req.admin?.role === 'admin' ? (isRecommended ? 1 : 0) : existing.is_recommended,
      req.admin?.role === 'admin'
        ? String(dataSourceNote).trim()
        : `Diperbarui oleh ${req.admin?.fullName || 'Pengguna'}`,
      id
    );

    const updated = db.prepare('SELECT * FROM seblak_places WHERE id = ?').get(id);
    res.json(updated);
  } catch (error) {
    console.error('Update place error:', error);
    res.status(500).json({ error: 'Gagal memperbarui data tempat seblak.' });
  }
});

// Quick toggle status (active / recommended)
router.patch('/places/:id/status', requireAdmin, (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT id, is_active, is_recommended FROM seblak_places WHERE id = ?').get(id) as
      | { id: number; is_active: number; is_recommended: number }
      | undefined;

    if (!existing) {
      res.status(404).json({ error: 'Tempat seblak tidak ditemukan.' });
      return;
    }

    const nextActive =
      req.body?.isActive !== undefined ? (req.body.isActive ? 1 : 0) : existing.is_active;
    const nextRecommended =
      req.body?.isRecommended !== undefined
        ? req.body.isRecommended
          ? 1
          : 0
        : existing.is_recommended;

    db.prepare(
      "UPDATE seblak_places SET is_active = ?, is_recommended = ?, updated_at = datetime('now') WHERE id = ?"
    ).run(nextActive, nextRecommended, id);

    res.json({ id, is_active: nextActive, is_recommended: nextRecommended });
  } catch (error) {
    console.error('Toggle status error:', error);
    res.status(500).json({ error: 'Gagal mengubah status tempat usaha.' });
  }
});

// Delete seblak place (and clean up uploaded photos)
router.delete('/places/:id', requireAdmin, (req, res) => {
  try {
    const id = Number(req.params.id);
    const photos = db
      .prepare('SELECT image_url FROM photos WHERE place_id = ?')
      .all(id) as Array<{ image_url: string }>;

    const result = db.prepare('DELETE FROM seblak_places WHERE id = ?').run(id);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Tempat seblak tidak ditemukan.' });
      return;
    }

    for (const p of photos) {
      removeUploadedFileIfLocal(p.image_url);
    }

    res.json({ deleted: true, id });
  } catch (error) {
    console.error('Delete place error:', error);
    res.status(500).json({ error: 'Gagal menghapus tempat seblak.' });
  }
});

// Admin menu management
router.get('/menus', requireAdmin, (req, res) => {
  try {
    const placeId = req.query.placeId ? Number(req.query.placeId) : null;
    if (placeId) {
      const rows = db
        .prepare(
          `SELECT m.*, p.name AS place_name
           FROM menus m JOIN seblak_places p ON p.id = m.place_id
           WHERE m.place_id = ?
           ORDER BY m.is_signature DESC, m.price ASC`
        )
        .all(placeId);
      res.json(rows);
      return;
    }

    const rows = db
      .prepare(
        `SELECT m.*, p.name AS place_name
         FROM menus m JOIN seblak_places p ON p.id = m.place_id
         ORDER BY p.name ASC, m.is_signature DESC, m.price ASC`
      )
      .all();
    res.json(rows);
  } catch (error) {
    console.error('Admin menus error:', error);
    res.status(500).json({ error: 'Gagal memuat data menu.' });
  }
});

router.post('/places/:placeId/menus', requireAdmin, (req, res) => {
  try {
    const placeId = Number(req.params.placeId);
    const place = db.prepare('SELECT id FROM seblak_places WHERE id = ?').get(placeId);
    if (!place) {
      res.status(404).json({ error: 'Tempat seblak tidak ditemukan.' });
      return;
    }

    const name = String(req.body?.name || '').trim();
    const menuType = String(req.body?.menuType || 'Seblak').trim();
    const price = Number(req.body?.price);
    const description = String(req.body?.description || '').trim();
    const isAvailable = req.body?.isAvailable !== false ? 1 : 0;
    const isSignature = req.body?.isSignature ? 1 : 0;

    if (name.length < 2) {
      res.status(400).json({ error: 'Nama menu wajib diisi.' });
      return;
    }
    if (!Number.isFinite(price) || price < 0) {
      res.status(400).json({ error: 'Harga menu harus berupa angka valid (>= 0).' });
      return;
    }

    const result = db
      .prepare(
        `INSERT INTO menus (place_id, name, menu_type, price, description, is_available, is_signature)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(placeId, name, menuType, Math.round(price), description, isAvailable, isSignature);

    recalculatePlacePriceRange(placeId);

    const created = db.prepare('SELECT * FROM menus WHERE id = ?').get(Number(result.lastInsertRowid));
    res.status(201).json(created);
  } catch (error) {
    console.error('Create menu error:', error);
    res.status(500).json({ error: 'Gagal menambahkan menu baru.' });
  }
});

router.put('/menus/:id', requireAdmin, (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM menus WHERE id = ?').get(id) as
      | { id: number; place_id: number }
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Menu tidak ditemukan.' });
      return;
    }

    const name = String(req.body?.name || '').trim();
    const menuType = String(req.body?.menuType || 'Seblak').trim();
    const price = Number(req.body?.price);
    const description = String(req.body?.description || '').trim();
    const isAvailable = req.body?.isAvailable !== false ? 1 : 0;
    const isSignature = req.body?.isSignature ? 1 : 0;

    if (name.length < 2 || !Number.isFinite(price) || price < 0) {
      res.status(400).json({ error: 'Nama menu dan harga valid wajib diisi.' });
      return;
    }

    db.prepare(
      `UPDATE menus SET name = ?, menu_type = ?, price = ?, description = ?, is_available = ?, is_signature = ?
       WHERE id = ?`
    ).run(name, menuType, Math.round(price), description, isAvailable, isSignature, id);

    recalculatePlacePriceRange(existing.place_id);

    const updated = db.prepare('SELECT * FROM menus WHERE id = ?').get(id);
    res.json(updated);
  } catch (error) {
    console.error('Update menu error:', error);
    res.status(500).json({ error: 'Gagal memperbarui menu.' });
  }
});

router.delete('/menus/:id', requireAdmin, (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT place_id FROM menus WHERE id = ?').get(id) as
      | { place_id: number }
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Menu tidak ditemukan.' });
      return;
    }

    db.prepare('DELETE FROM menus WHERE id = ?').run(id);
    recalculatePlacePriceRange(existing.place_id);
    res.json({ deleted: true, id });
  } catch (error) {
    console.error('Delete menu error:', error);
    res.status(500).json({ error: 'Gagal menghapus menu.' });
  }
});

// Photo management (Multer upload + metadata, available to admin & authenticated user)
router.get('/photos', requireAuth, (req, res) => {
  try {
    const placeId = req.query.placeId ? Number(req.query.placeId) : null;
    if (placeId) {
      const rows = db
        .prepare(
          `SELECT ph.*, p.name AS place_name
           FROM photos ph JOIN seblak_places p ON p.id = ph.place_id
           WHERE ph.place_id = ?
           ORDER BY ph.is_cover DESC, ph.id DESC`
        )
        .all(placeId);
      res.json(rows);
      return;
    }

    const rows = db
      .prepare(
        `SELECT ph.*, p.name AS place_name
         FROM photos ph JOIN seblak_places p ON p.id = ph.place_id
         ORDER BY ph.id DESC`
      )
      .all();
    res.json(rows);
  } catch (error) {
    console.error('Admin photos error:', error);
    res.status(500).json({ error: 'Gagal memuat daftar foto.' });
  }
});

router.post(
  '/places/:placeId/photos',
  requireAuth,
  uploadPhotoMiddleware.single('photo'),
  (req, res) => {
    try {
      const placeId = Number(req.params.placeId);
      const place = db.prepare('SELECT id FROM seblak_places WHERE id = ?').get(placeId);
      if (!place) {
        if (req.file) {
          removeUploadedFileIfLocal(`/uploads/${req.file.filename}`);
        }
        res.status(404).json({ error: 'Tempat seblak tidak ditemukan.' });
        return;
      }

      let imageUrl = '';
      if (req.file) {
        imageUrl = `/uploads/${req.file.filename}`;
      } else if (req.body?.imageUrl) {
        const candidate = String(req.body.imageUrl).trim();
        if (!isValidImageUrl(candidate)) {
          res.status(400).json({ error: 'URL gambar tidak valid.' });
          return;
        }
        imageUrl = candidate;
      } else {
        res.status(400).json({ error: 'Silakan pilih file gambar untuk diunggah.' });
        return;
      }

      const caption = String(req.body?.caption || '').trim();
      const photoType = String(req.body?.photoType || 'place').trim();
      const isCover = req.body?.isCover === 'true' || req.body?.isCover === true || req.body?.isCover === '1' ? 1 : 0;

      if (isCover === 1) {
        db.prepare('UPDATE photos SET is_cover = 0 WHERE place_id = ?').run(placeId);
      }

      const result = db
        .prepare(
          'INSERT INTO photos (place_id, image_url, caption, photo_type, is_cover) VALUES (?, ?, ?, ?, ?)'
        )
        .run(placeId, imageUrl, caption, photoType, isCover);

      const created = db
        .prepare('SELECT * FROM photos WHERE id = ?')
        .get(Number(result.lastInsertRowid));
      res.status(201).json(created);
    } catch (error) {
      console.error('Upload photo error:', error);
      res.status(500).json({ error: 'Gagal mengunggah foto dokumentasi.' });
    }
  }
);

router.put('/photos/:id', requireAuth, (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM photos WHERE id = ?').get(id) as
      | { id: number; place_id: number }
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Foto tidak ditemukan.' });
      return;
    }

    const caption = String(req.body?.caption || '').trim();
    const photoType = String(req.body?.photoType || 'place').trim();
    const isCover = req.body?.isCover ? 1 : 0;

    if (isCover === 1) {
      db.prepare('UPDATE photos SET is_cover = 0 WHERE place_id = ?').run(existing.place_id);
    }

    db.prepare('UPDATE photos SET caption = ?, photo_type = ?, is_cover = ? WHERE id = ?').run(
      caption,
      photoType,
      isCover,
      id
    );

    const updated = db.prepare('SELECT * FROM photos WHERE id = ?').get(id);
    res.json(updated);
  } catch (error) {
    console.error('Update photo error:', error);
    res.status(500).json({ error: 'Gagal memperbarui metadata foto.' });
  }
});

router.delete('/photos/:id', requireAdmin, (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT image_url FROM photos WHERE id = ?').get(id) as
      | { image_url: string }
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Foto tidak ditemukan.' });
      return;
    }

    db.prepare('DELETE FROM photos WHERE id = ?').run(id);
    removeUploadedFileIfLocal(existing.image_url);
    res.json({ deleted: true, id });
  } catch (error) {
    console.error('Delete photo error:', error);
    res.status(500).json({ error: 'Gagal menghapus foto.' });
  }
});

// Admin category management
router.post('/categories', requireAdmin, (req, res) => {
  try {
    const name = String(req.body?.name || '').trim();
    const description = String(req.body?.description || '').trim();
    if (name.length < 2) {
      res.status(400).json({ error: 'Nama kategori wajib diisi.' });
      return;
    }
    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    const result = db
      .prepare('INSERT INTO categories (name, slug, description) VALUES (?, ?, ?)')
      .run(name, slug, description);
    const created = db
      .prepare('SELECT * FROM categories WHERE id = ?')
      .get(Number(result.lastInsertRowid));
    res.status(201).json(created);
  } catch (error) {
    console.error('Create category error:', error);
    res.status(500).json({ error: 'Gagal menambah kategori (pastikan nama belum ada).' });
  }
});

router.delete('/categories/:id', requireAdmin, (req, res) => {
  try {
    const id = Number(req.params.id);
    const used = db
      .prepare('SELECT COUNT(*) as total FROM seblak_places WHERE category_id = ?')
      .get(id) as { total: number };
    if (used.total > 0) {
      res.status(409).json({
        error: 'Kategori masih digunakan oleh tempat seblak. Pindahkan tempat usaha terlebih dahulu.',
      });
      return;
    }
    db.prepare('DELETE FROM categories WHERE id = ?').run(id);
    res.json({ deleted: true, id });
  } catch (error) {
    console.error('Delete category error:', error);
    res.status(500).json({ error: 'Gagal menghapus kategori.' });
  }
});

// Admin review moderation
router.delete('/reviews/:id', requireAdmin, (req, res) => {
  try {
    const id = Number(req.params.id);
    const result = db.prepare('DELETE FROM reviews WHERE id = ?').run(id);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Ulasan tidak ditemukan.' });
      return;
    }
    res.json({ deleted: true, id });
  } catch (error) {
    console.error('Delete review error:', error);
    res.status(500).json({ error: 'Gagal menghapus ulasan.' });
  }
});

// Export clean project source code ZIP for admin download
router.get('/export-source', requireAdmin, (_req, res) => {
  try {
    const entries = collectProjectFiles(projectRootDir);
    const zipBuffer = createZipBuffer(entries);
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="seblak-pangkalpinang-source.zip"'
    );
    res.send(zipBuffer);
  } catch (error) {
    console.error('Export source error:', error);
    res.status(500).json({ error: 'Gagal mengemas file kode sumber.' });
  }
});

// Allowlisted read-only table explorer for admin (excludes admins credential hashes)
const INSPECTABLE_TABLES = [
  'seblak_places',
  'menus',
  'categories',
  'districts',
  'photos',
  'reviews',
] as const;

router.get('/db-tables', requireAdmin, (req, res) => {
  try {
    const requested = String(req.query.table || 'seblak_places');
    const selectedTable = INSPECTABLE_TABLES.includes(
      requested as (typeof INSPECTABLE_TABLES)[number]
    )
      ? requested
      : 'seblak_places';

    const tables = INSPECTABLE_TABLES.map((name) => {
      const countRow = db
        .prepare(`SELECT COUNT(*) as total FROM ${name}`)
        .get() as { total: number };
      return { name, count: countRow.total };
    });

    const columnsInfo = db
      .prepare(`PRAGMA table_info(${selectedTable})`)
      .all() as Array<{ name: string }>;
    const columns = columnsInfo.map((c) => c.name);
    const rows = db
      .prepare(`SELECT * FROM ${selectedTable} ORDER BY id DESC LIMIT 100`)
      .all() as Array<Record<string, unknown>>;

    res.json({
      tables,
      selectedTable,
      columns,
      rows,
    });
  } catch (error) {
    console.error('DB tables inspect error:', error);
    res.status(500).json({ error: 'Gagal memuat struktur tabel database.' });
  }
});

// Export full phpMyAdmin-ready MySQL .sql dump (schema + live data, excluding password hashes)
router.get('/export-sql', requireAdmin, (_req, res) => {
  try {
    const sqlText = generatePhpMyAdminSqlDump();
    res.setHeader('Content-Type', 'application/sql; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="db_seblak_pangkalpinang.sql"'
    );
    res.send(sqlText);
  } catch (error) {
    console.error('Export SQL error:', error);
    res.status(500).json({ error: 'Gagal mengekspor file .sql untuk phpMyAdmin.' });
  }
});

// Account management (list, create new admin/user, delete)
router.get('/accounts', requireAdmin, (_req, res) => {
  try {
    const rows = db
      .prepare(
        'SELECT id, username, email, full_name, role, created_at FROM admins ORDER BY id ASC'
      )
      .all();
    res.json(rows);
  } catch (error) {
    console.error('List accounts error:', error);
    res.status(500).json({ error: 'Gagal memuat daftar akun.' });
  }
});

router.post('/accounts', requireAdmin, async (req, res) => {
  try {
    const username = String(req.body?.username || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const fullName = String(req.body?.fullName || '').trim();
    const password = String(req.body?.password || '');
    const role = req.body?.role === 'user' ? 'user' : 'admin';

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
      .run(username, email, fullName, passwordHash, role);

    const created = db
      .prepare('SELECT id, username, email, full_name, role, created_at FROM admins WHERE id = ?')
      .get(Number(result.lastInsertRowid));
    res.status(201).json(created);
  } catch (error) {
    console.error('Create account error:', error);
    res.status(500).json({ error: 'Gagal membuat akun baru.' });
  }
});

router.delete('/accounts/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (req.admin && req.admin.adminId === id) {
      res.status(400).json({ error: 'Tidak dapat menghapus akun yang sedang login.' });
      return;
    }
    const result = db.prepare('DELETE FROM admins WHERE id = ?').run(id);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Akun tidak ditemukan.' });
      return;
    }
    res.json({ deleted: true, id });
  } catch (error) {
    console.error('Delete account error:', error);
    res.status(500).json({ error: 'Gagal menghapus akun.' });
  }
});

export default router;
