import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Router } from 'express';
import { db } from '../db/database.ts';
import { type AuthenticatedRequest, optionalAdmin } from '../middleware/auth.ts';
import { collectProjectFiles, createZipBuffer } from '../utils/zipBuilder.ts';
import { generatePhpMyAdminSqlDump } from '../utils/mysqlDump.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRootDir = path.resolve(__dirname, '..', '..');

const router = Router();

interface PlaceRow {
  id: number;
  category_id: number;
  district_id: number;
  name: string;
  owner_name: string;
  description: string;
  address: string;
  subdistrict: string;
  latitude: number;
  longitude: number;
  opening_hours: string;
  open_hour_num: number;
  close_hour_num: number;
  phone_whatsapp: string;
  instagram: string;
  facilities: string;
  spice_levels: string;
  price_min: number;
  price_max: number;
  is_active: number;
  is_recommended: number;
  data_source_note: string;
  created_at: string;
  updated_at: string;
  category_name: string;
  category_slug: string;
  district_name: string;
  cover_image: string | null;
  menu_count: number;
  review_count: number;
  avg_rating: number | null;
}

const BASE_PLACE_SELECT = `
  SELECT
    p.*,
    c.name AS category_name,
    c.slug AS category_slug,
    d.name AS district_name,
    (
      SELECT ph.image_url FROM photos ph
      WHERE ph.place_id = p.id
      ORDER BY ph.is_cover DESC, ph.id ASC
      LIMIT 1
    ) AS cover_image,
    (SELECT COUNT(*) FROM menus m WHERE m.place_id = p.id) AS menu_count,
    (SELECT COUNT(*) FROM reviews r WHERE r.place_id = p.id) AS review_count,
    (SELECT ROUND(AVG(r.rating), 1) FROM reviews r WHERE r.place_id = p.id) AS avg_rating
  FROM seblak_places p
  JOIN categories c ON c.id = p.category_id
  JOIN districts d ON d.id = p.district_id
`;

// Public stats summary for homepage & navigation
router.get('/stats', (_req, res) => {
  try {
    const placesTotal = (
      db.prepare('SELECT COUNT(*) as total FROM seblak_places WHERE is_active = 1').get() as { total: number }
    ).total;
    const menusTotal = (
      db
        .prepare(
          'SELECT COUNT(*) as total FROM menus m JOIN seblak_places p ON p.id = m.place_id WHERE p.is_active = 1'
        )
        .get() as { total: number }
    ).total;
    const districtsCovered = (
      db
        .prepare('SELECT COUNT(DISTINCT district_id) as total FROM seblak_places WHERE is_active = 1')
        .get() as { total: number }
    ).total;
    const reviewsTotal = (
      db
        .prepare(
          'SELECT COUNT(*) as total FROM reviews r JOIN seblak_places p ON p.id = r.place_id WHERE p.is_active = 1'
        )
        .get() as { total: number }
    ).total;

    res.json({
      placesTotal,
      menusTotal,
      districtsCovered,
      reviewsTotal,
    });
  } catch (error) {
    console.error('Stats error:', error);
    res.status(500).json({ error: 'Gagal memuat ringkasan statistik.' });
  }
});

// List categories with place counts
router.get('/categories', (_req, res) => {
  try {
    const rows = db
      .prepare(
        `SELECT c.*, COUNT(p.id) as place_count
         FROM categories c
         LEFT JOIN seblak_places p ON p.category_id = c.id AND p.is_active = 1
         GROUP BY c.id
         ORDER BY c.name ASC`
      )
      .all();
    res.json(rows);
  } catch (error) {
    console.error('Categories error:', error);
    res.status(500).json({ error: 'Gagal memuat kategori seblak.' });
  }
});

// List 7 Pangkalpinang districts with center coords & place counts
router.get('/districts', (_req, res) => {
  try {
    const rows = db
      .prepare(
        `SELECT d.*, COUNT(p.id) as place_count
         FROM districts d
         LEFT JOIN seblak_places p ON p.district_id = d.id AND p.is_active = 1
         GROUP BY d.id
         ORDER BY d.name ASC`
      )
      .all();
    res.json(rows);
  } catch (error) {
    console.error('Districts error:', error);
    res.status(500).json({ error: 'Gagal memuat data kecamatan Pangkalpinang.' });
  }
});

// Get all seblak places with optional search & filters
router.get('/places', optionalAdmin, (req: AuthenticatedRequest, res) => {
  try {
    const search = String(req.query.search || '').trim();
    const categoryId = req.query.categoryId ? Number(req.query.categoryId) : null;
    const districtId = req.query.districtId ? Number(req.query.districtId) : null;
    const minPrice = req.query.minPrice ? Number(req.query.minPrice) : null;
    const maxPrice = req.query.maxPrice ? Number(req.query.maxPrice) : null;
    const recommended = req.query.recommended === 'true' || req.query.recommended === '1';
    const includeInactive = Boolean(req.admin) && req.query.includeInactive === 'true';
    const sort = String(req.query.sort || 'recommended');

    const conditions: string[] = [];
    const params: Array<string | number> = [];

    if (!includeInactive) {
      conditions.push('p.is_active = 1');
    }

    if (search) {
      conditions.push(
        '(lower(p.name) LIKE lower(?) OR lower(p.address) LIKE lower(?) OR lower(p.subdistrict) LIKE lower(?) OR lower(d.name) LIKE lower(?) OR lower(c.name) LIKE lower(?))'
      );
      const pattern = `%${search}%`;
      params.push(pattern, pattern, pattern, pattern, pattern);
    }

    if (categoryId && Number.isFinite(categoryId)) {
      conditions.push('p.category_id = ?');
      params.push(categoryId);
    }

    if (districtId && Number.isFinite(districtId)) {
      conditions.push('p.district_id = ?');
      params.push(districtId);
    }

    if (minPrice !== null && Number.isFinite(minPrice)) {
      conditions.push('p.price_max >= ?');
      params.push(minPrice);
    }

    if (maxPrice !== null && Number.isFinite(maxPrice)) {
      conditions.push('p.price_min <= ?');
      params.push(maxPrice);
    }

    if (recommended) {
      conditions.push('p.is_recommended = 1');
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    let orderBy = 'p.is_recommended DESC, COALESCE(avg_rating, 0) DESC, p.name ASC';
    if (sort === 'price_asc') {
      orderBy = 'p.price_min ASC, p.name ASC';
    } else if (sort === 'price_desc') {
      orderBy = 'p.price_max DESC, p.name ASC';
    } else if (sort === 'rating') {
      orderBy = 'COALESCE(avg_rating, 0) DESC, review_count DESC, p.name ASC';
    } else if (sort === 'newest') {
      orderBy = 'p.id DESC';
    }

    const sql = `${BASE_PLACE_SELECT} ${whereClause} ORDER BY ${orderBy}`;
    const rows = db.prepare(sql).all(...params) as unknown as PlaceRow[];
    res.json(rows);
  } catch (error) {
    console.error('List places error:', error);
    res.status(500).json({ error: 'Gagal memuat daftar tempat seblak.' });
  }
});

// Lightweight endpoint for Leaflet map markers
router.get('/places/map', (_req, res) => {
  try {
    const rows = db
      .prepare(
        `SELECT
          p.id, p.name, p.address, p.subdistrict, p.latitude, p.longitude,
          p.opening_hours, p.open_hour_num, p.close_hour_num,
          p.price_min, p.price_max, p.is_recommended, p.spice_levels,
          c.id AS category_id, c.name AS category_name,
          d.id AS district_id, d.name AS district_name,
          (
            SELECT ph.image_url FROM photos ph
            WHERE ph.place_id = p.id
            ORDER BY ph.is_cover DESC, ph.id ASC
            LIMIT 1
          ) AS cover_image,
          (SELECT COUNT(*) FROM reviews r WHERE r.place_id = p.id) AS review_count,
          (SELECT ROUND(AVG(r.rating), 1) FROM reviews r WHERE r.place_id = p.id) AS avg_rating
        FROM seblak_places p
        JOIN categories c ON c.id = p.category_id
        JOIN districts d ON d.id = p.district_id
        WHERE p.is_active = 1
        ORDER BY p.is_recommended DESC, p.name ASC`
      )
      .all();
    res.json(rows);
  } catch (error) {
    console.error('Map places error:', error);
    res.status(500).json({ error: 'Gagal memuat koordinat peta seblak.' });
  }
});

// Detail place by ID (including menus, photos, reviews)
router.get('/places/:id', optionalAdmin, (req: AuthenticatedRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'ID tempat seblak tidak valid.' });
      return;
    }

    const activeFilter = req.admin ? '' : 'AND p.is_active = 1';
    const place = db
      .prepare(`${BASE_PLACE_SELECT} WHERE p.id = ? ${activeFilter}`)
      .get(id) as PlaceRow | undefined;

    if (!place) {
      res.status(404).json({ error: 'Tempat seblak tidak ditemukan.' });
      return;
    }

    const menus = db
      .prepare(
        'SELECT * FROM menus WHERE place_id = ? ORDER BY is_signature DESC, price ASC, name ASC'
      )
      .all(id);

    const photos = db
      .prepare('SELECT * FROM photos WHERE place_id = ? ORDER BY is_cover DESC, id DESC')
      .all(id);

    const reviews = db
      .prepare('SELECT * FROM reviews WHERE place_id = ? ORDER BY id DESC')
      .all(id);

    res.json({
      ...place,
      menus,
      photos,
      reviews,
    });
  } catch (error) {
    console.error('Place detail error:', error);
    res.status(500).json({ error: 'Gagal memuat detail tempat seblak.' });
  }
});

// Public menu listing for a specific place
router.get('/places/:id/menus', (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'ID tempat seblak tidak valid.' });
      return;
    }
    const menus = db
      .prepare('SELECT * FROM menus WHERE place_id = ? ORDER BY is_signature DESC, price ASC')
      .all(id);
    res.json(menus);
  } catch (error) {
    console.error('Place menus error:', error);
    res.status(500).json({ error: 'Gagal memuat daftar menu.' });
  }
});

// Public review submission by visitors (no login required)
router.post('/places/:id/reviews', (req, res) => {
  try {
    const placeId = Number(req.params.id);
    if (!Number.isInteger(placeId) || placeId <= 0) {
      res.status(400).json({ error: 'ID tempat seblak tidak valid.' });
      return;
    }

    const placeExists = db
      .prepare('SELECT id FROM seblak_places WHERE id = ? AND is_active = 1')
      .get(placeId);
    if (!placeExists) {
      res.status(404).json({ error: 'Tempat seblak tidak ditemukan.' });
      return;
    }

    const reviewerName = String(req.body?.reviewerName || '').trim();
    const rating = Number(req.body?.rating);
    const spiceRating = Number(req.body?.spiceRating || 3);
    const favoriteMenu = String(req.body?.favoriteMenu || '').trim();
    const comment = String(req.body?.comment || '').trim();

    if (reviewerName.length < 2 || reviewerName.length > 80) {
      res.status(400).json({ error: 'Nama pengulas harus 2–80 karakter.' });
      return;
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      res.status(400).json({ error: 'Rating harus berupa angka 1 sampai 5.' });
      return;
    }
    if (!Number.isInteger(spiceRating) || spiceRating < 1 || spiceRating > 5) {
      res.status(400).json({ error: 'Tingkat kepedasan harus 1 sampai 5.' });
      return;
    }
    if (comment.length < 5 || comment.length > 600) {
      res.status(400).json({ error: 'Ulasan minimal 5 karakter dan maksimal 600 karakter.' });
      return;
    }

    const result = db
      .prepare(
        `INSERT INTO reviews (place_id, reviewer_name, rating, spice_rating, favorite_menu, comment)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(placeId, reviewerName, rating, spiceRating, favoriteMenu.slice(0, 120), comment);

    const created = db
      .prepare('SELECT * FROM reviews WHERE id = ?')
      .get(Number(result.lastInsertRowid));

    const summary = db
      .prepare(
        'SELECT COUNT(*) as review_count, ROUND(AVG(rating), 1) as avg_rating FROM reviews WHERE place_id = ?'
      )
      .get(placeId);

    res.status(201).json({
      review: created,
      summary,
    });
  } catch (error) {
    console.error('Submit review error:', error);
    res.status(500).json({ error: 'Gagal menyimpan ulasan Anda.' });
  }
});

// Direct download: clean project source ZIP (excludes .env, .db, uploads, node_modules)
router.get('/download/source.zip', (_req, res) => {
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
    console.error('Public source download error:', error);
    res.status(500).json({ error: 'Gagal menyiapkan file codingan.' });
  }
});

// Direct download: phpMyAdmin-ready MySQL .sql dump (excludes admin credentials)
router.get('/download/phpmyadmin.sql', (_req, res) => {
  try {
    const sqlText = generatePhpMyAdminSqlDump();
    res.setHeader('Content-Type', 'application/sql; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="db_seblak_pangkalpinang.sql"'
    );
    res.send(sqlText);
  } catch (error) {
    console.error('Public SQL download error:', error);
    res.status(500).json({ error: 'Gagal menyiapkan file phpMyAdmin (.sql).' });
  }
});

export default router;
