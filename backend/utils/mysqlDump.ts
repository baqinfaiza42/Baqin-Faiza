import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { db } from '../db/database.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function escapeSqlValue(value: unknown): string {
  if (value === null || value === undefined) return 'NULL';
  if (typeof value === 'number') {
    return Number.isFinite(value) ? String(value) : 'NULL';
  }
  const str = String(value)
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "''")
    .replace(/\r/g, '\\r')
    .replace(/\n/g, '\\n');
  return `'${str}'`;
}

function buildInsertStatements(tableName: string, columns: string[], rows: Array<Record<string, unknown>>): string {
  if (rows.length === 0) return `-- (Belum ada data pada tabel ${tableName})\n`;

  const lines: string[] = [];
  for (const row of rows) {
    const vals = columns.map((col) => escapeSqlValue(row[col])).join(', ');
    lines.push(`INSERT INTO \`${tableName}\` (\`${columns.join('`, `')}\`) VALUES (${vals});`);
  }
  return lines.join('\n') + '\n';
}

export function generatePhpMyAdminSqlDump(): string {
  const schemaPath = path.resolve(__dirname, '..', 'db', 'mysql_schema.sql');
  const ddl = fs.readFileSync(schemaPath, 'utf-8');

  const categories = db.prepare('SELECT id, name, slug, description FROM categories ORDER BY id ASC').all() as Array<Record<string, unknown>>;
  const districts = db.prepare('SELECT id, name, center_lat, center_lng FROM districts ORDER BY id ASC').all() as Array<Record<string, unknown>>;
  const places = db.prepare(`
    SELECT id, category_id, district_id, name, owner_name, description, address, subdistrict,
           latitude, longitude, opening_hours, open_hour_num, close_hour_num,
           phone_whatsapp, instagram, facilities, spice_levels, price_min, price_max,
           is_active, is_recommended, data_source_note, created_at, updated_at
    FROM seblak_places ORDER BY id ASC
  `).all() as Array<Record<string, unknown>>;
  const menus = db.prepare(`
    SELECT id, place_id, name, menu_type, price, description, is_available, is_signature, created_at
    FROM menus ORDER BY id ASC
  `).all() as Array<Record<string, unknown>>;
  const photos = db.prepare(`
    SELECT id, place_id, image_url, caption, photo_type, is_cover, created_at
    FROM photos ORDER BY id ASC
  `).all() as Array<Record<string, unknown>>;
  const reviews = db.prepare(`
    SELECT id, place_id, reviewer_name, rating, spice_rating, favorite_menu, comment, created_at
    FROM reviews ORDER BY id ASC
  `).all() as Array<Record<string, unknown>>;

  return [
    '-- Export SQL Siap Import ke phpMyAdmin / MySQL',
    '-- Sistem Informasi Seblak Kota Pangkalpinang',
    `-- Dihasilkan pada: ${new Date().toISOString()}`,
    '',
    'SET FOREIGN_KEY_CHECKS = 0;',
    '',
    ddl,
    '',
    '-- Data Kategori Seblak',
    buildInsertStatements('categories', ['id', 'name', 'slug', 'description'], categories),
    '-- Data Kecamatan Kota Pangkalpinang',
    buildInsertStatements('districts', ['id', 'name', 'center_lat', 'center_lng'], districts),
    '-- Data Tempat Usaha Seblak',
    buildInsertStatements(
      'seblak_places',
      [
        'id', 'category_id', 'district_id', 'name', 'owner_name', 'description', 'address', 'subdistrict',
        'latitude', 'longitude', 'opening_hours', 'open_hour_num', 'close_hour_num',
        'phone_whatsapp', 'instagram', 'facilities', 'spice_levels', 'price_min', 'price_max',
        'is_active', 'is_recommended', 'data_source_note', 'created_at', 'updated_at',
      ],
      places
    ),
    '-- Data Daftar Menu & Harga',
    buildInsertStatements(
      'menus',
      ['id', 'place_id', 'name', 'menu_type', 'price', 'description', 'is_available', 'is_signature', 'created_at'],
      menus
    ),
    '-- Data Foto Dokumentasi',
    buildInsertStatements(
      'photos',
      ['id', 'place_id', 'image_url', 'caption', 'photo_type', 'is_cover', 'created_at'],
      photos
    ),
    '-- Data Ulasan Pengunjung',
    buildInsertStatements(
      'reviews',
      ['id', 'place_id', 'reviewer_name', 'rating', 'spice_rating', 'favorite_menu', 'comment', 'created_at'],
      reviews
    ),
    'SET FOREIGN_KEY_CHECKS = 1;',
    '',
  ].join('\n');
}
