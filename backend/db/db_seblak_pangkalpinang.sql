-- Export SQL Siap Import ke phpMyAdmin / MySQL
-- Sistem Informasi Seblak Kota Pangkalpinang
-- Dihasilkan pada: 2026-12-03T13:37:42.409Z

SET FOREIGN_KEY_CHECKS = 0;

-- Referensi Skema MySQL (untuk deployment MySQL eksternal)
-- Sistem Informasi Seblak Kota Pangkalpinang

CREATE DATABASE IF NOT EXISTS db_seblak_pangkalpinang
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE db_seblak_pangkalpinang;

CREATE TABLE IF NOT EXISTS admins (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(60) NOT NULL UNIQUE,
  email VARCHAR(120) NOT NULL UNIQUE,
  full_name VARCHAR(120) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(30) NOT NULL DEFAULT 'admin',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  slug VARCHAR(100) NOT NULL UNIQUE,
  description TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS districts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  center_lat DECIMAL(10, 7) NOT NULL,
  center_lng DECIMAL(10, 7) NOT NULL
);

CREATE TABLE IF NOT EXISTS seblak_places (
  id INT AUTO_INCREMENT PRIMARY KEY,
  category_id INT NOT NULL,
  district_id INT NOT NULL,
  name VARCHAR(150) NOT NULL,
  owner_name VARCHAR(120) NOT NULL DEFAULT '',
  description TEXT NOT NULL,
  address TEXT NOT NULL,
  subdistrict VARCHAR(100) NOT NULL DEFAULT '',
  latitude DECIMAL(10, 7) NOT NULL,
  longitude DECIMAL(10, 7) NOT NULL,
  opening_hours VARCHAR(150) NOT NULL DEFAULT '',
  open_hour_num INT NOT NULL DEFAULT 11,
  close_hour_num INT NOT NULL DEFAULT 22,
  phone_whatsapp VARCHAR(40) NOT NULL DEFAULT '',
  instagram VARCHAR(100) NOT NULL DEFAULT '',
  facilities TEXT NOT NULL,
  spice_levels VARCHAR(80) NOT NULL DEFAULT 'Level 1 - 5',
  price_min INT NOT NULL DEFAULT 0,
  price_max INT NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  is_recommended TINYINT(1) NOT NULL DEFAULT 0,
  data_source_note VARCHAR(255) NOT NULL DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_places_category FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT,
  CONSTRAINT fk_places_district FOREIGN KEY (district_id) REFERENCES districts(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS menus (
  id INT AUTO_INCREMENT PRIMARY KEY,
  place_id INT NOT NULL,
  name VARCHAR(150) NOT NULL,
  menu_type VARCHAR(50) NOT NULL DEFAULT 'Seblak',
  price INT NOT NULL,
  description TEXT NOT NULL,
  is_available TINYINT(1) NOT NULL DEFAULT 1,
  is_signature TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_menus_place FOREIGN KEY (place_id) REFERENCES seblak_places(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS photos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  place_id INT NOT NULL,
  image_url VARCHAR(255) NOT NULL,
  caption VARCHAR(255) NOT NULL DEFAULT '',
  photo_type VARCHAR(40) NOT NULL DEFAULT 'place',
  is_cover TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_photos_place FOREIGN KEY (place_id) REFERENCES seblak_places(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS reviews (
  id INT AUTO_INCREMENT PRIMARY KEY,
  place_id INT NOT NULL,
  reviewer_name VARCHAR(100) NOT NULL,
  rating TINYINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  spice_rating TINYINT NOT NULL DEFAULT 3 CHECK (spice_rating BETWEEN 1 AND 5),
  favorite_menu VARCHAR(120) NOT NULL DEFAULT '',
  comment TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_reviews_place FOREIGN KEY (place_id) REFERENCES seblak_places(id) ON DELETE CASCADE
);


-- Data Kategori Seblak
INSERT INTO `categories` (`id`, `name`, `slug`, `description`) VALUES (1, 'Seblak Prasmanan', 'seblak-prasmanan', 'Konsep ambil topping sendiri sesuai selera dengan pilihan kerupuk, dumpling, bakso, chikuwa, dan sayur.');
INSERT INTO `categories` (`id`, `name`, `slug`, `description`) VALUES (2, 'Seblak Kuah Nyemek', 'seblak-kuah-nyemek', 'Seblak berkuah kental gurih beraroma kencur khas dengan paket kombinasi isian favorit.');
INSERT INTO `categories` (`id`, `name`, `slug`, `description`) VALUES (3, 'Seblak Tulang & Ceker', 'seblak-tulang-ceker', 'Sajian seblak dengan kaldu tulang ayam atau ceker empuk berbumbu rempah pedas.');
INSERT INTO `categories` (`id`, `name`, `slug`, `description`) VALUES (4, 'Seblak Original & Campur', 'seblak-original-campur', 'Seblak klasik dengan kerupuk basah, telur orak-arik, makaroni, dan mi kuning.');

-- Data Kecamatan Kota Pangkalpinang
INSERT INTO `districts` (`id`, `name`, `center_lat`, `center_lng`) VALUES (1, 'Taman Sari', -2.1235, 106.1095);
INSERT INTO `districts` (`id`, `name`, `center_lat`, `center_lng`) VALUES (2, 'Rangkui', -2.1395, 106.118);
INSERT INTO `districts` (`id`, `name`, `center_lat`, `center_lng`) VALUES (3, 'Gerunggang', -2.1285, 106.1005);
INSERT INTO `districts` (`id`, `name`, `center_lat`, `center_lng`) VALUES (4, 'Gabek', -2.1045, 106.1185);
INSERT INTO `districts` (`id`, `name`, `center_lat`, `center_lng`) VALUES (5, 'Pangkal Balam', -2.104, 106.131);
INSERT INTO `districts` (`id`, `name`, `center_lat`, `center_lng`) VALUES (6, 'Girimaya', -2.1365, 106.1225);
INSERT INTO `districts` (`id`, `name`, `center_lat`, `center_lng`) VALUES (7, 'Bukit Intan', -2.152, 106.143);

-- Data Tempat Usaha Seblak
INSERT INTO `seblak_places` (`id`, `category_id`, `district_id`, `name`, `owner_name`, `description`, `address`, `subdistrict`, `latitude`, `longitude`, `opening_hours`, `open_hour_num`, `close_hour_num`, `phone_whatsapp`, `instagram`, `facilities`, `spice_levels`, `price_min`, `price_max`, `is_active`, `is_recommended`, `data_source_note`, `created_at`, `updated_at`) VALUES (1, 2, 1, 'Dapoer Seblak (Rawa Bangun)', 'Dikelola UMKM Lokal Rawa Bangun', 'Salah satu kedai seblak populer di pusat Kota Pangkalpinang yang dikenal dengan kuah nyemek gurih beraroma kencur serta pilihan paket 5, 6, 8, hingga 9 topping.', 'Jl. KH. Abdurahman Siddik (gang samping SQ Radio 104.3 FM), Rawa Bangun, Kec. Taman Sari, Kota Pangkalpinang 33121', 'Rawa Bangun', -2.1225, 106.1105, 'Senin 10.00–23.00 WIB · Selasa–Minggu 10.00–22.00 WIB', 10, 22, '', '', 'Dine-in, Take Away, Pesan Antar Online, Pilihan Level Pedas', 'Level 1 - 5', 12000, 28000, 1, 1, 'Terverifikasi di direktori kuliner Pangkalpinang (Rawa Bangun, Taman Sari)', '2026-12-03 13:12:24', '2026-12-03 13:12:24');
INSERT INTO `seblak_places` (`id`, `category_id`, `district_id`, `name`, `owner_name`, `description`, `address`, `subdistrict`, `latitude`, `longitude`, `opening_hours`, `open_hour_num`, `close_hour_num`, `phone_whatsapp`, `instagram`, `facilities`, `spice_levels`, `price_min`, `price_max`, `is_active`, `is_recommended`, `data_source_note`, `created_at`, `updated_at`) VALUES (2, 1, 5, 'Seblak Prasmanan Nek Nani', 'Nek Nani', 'Warung seblak berkonsep prasmanan di kawasan Pangkal Arang yang membebaskan pengunjung meracik isian mulai dari aneka kerupuk, dumpling, ceker, bakso mercon, hingga chikuwa.', 'Jl. Tenggiri 2, Pangkal Arang, Kel. Ketapang, Kec. Pangkal Balam, Kota Pangkalpinang', 'Pangkal Arang / Ketapang', -2.1053, 106.1311, 'Setiap Hari 14.30–22.00 WIB', 14, 22, '', '', 'Prasmanan Ambil Sendiri, Dine-in, Take Away, Parkir Motor', 'Sedang, Pedas, Ekstra Pedas', 2000, 25000, 1, 1, 'Terverifikasi di kawasan Jl. Tenggiri 2, Pangkal Arang', '2026-12-03 13:12:24', '2026-12-03 13:12:24');
INSERT INTO `seblak_places` (`id`, `category_id`, `district_id`, `name`, `owner_name`, `description`, `address`, `subdistrict`, `latitude`, `longitude`, `opening_hours`, `open_hour_num`, `close_hour_num`, `phone_whatsapp`, `instagram`, `facilities`, `spice_levels`, `price_min`, `price_max`, `is_active`, `is_recommended`, `data_source_note`, `created_at`, `updated_at`) VALUES (3, 1, 1, 'Seblak Prasmanan Bang Yendri', 'Bang Yendri', 'Kedai seblak prasmanan strategis di koridor Jl. Ahmad Yani, Kelurahan Batin Tikal. Cocok untuk mahasiswa dan pekerja kantoran di pusat kota Pangkalpinang.', 'Jl. Ahmad Yani No. 98, Kel. Batin Tikal, Kec. Taman Sari, Kota Pangkalpinang', 'Batin Tikal', -2.1218, 106.1092, 'Setiap Hari 11.00–22.00 WIB', 11, 22, '', '', 'Prasmanan, Area Makan Nyaman, Akses Jalan Utama, Take Away', 'Level 0 - 5', 2000, 25000, 1, 1, 'Terverifikasi di Jl. Ahmad Yani No. 98, Batin Tikal', '2026-12-03 13:12:24', '2026-12-03 13:12:24');
INSERT INTO `seblak_places` (`id`, `category_id`, `district_id`, `name`, `owner_name`, `description`, `address`, `subdistrict`, `latitude`, `longitude`, `opening_hours`, `open_hour_num`, `close_hour_num`, `phone_whatsapp`, `instagram`, `facilities`, `spice_levels`, `price_min`, `price_max`, `is_active`, `is_recommended`, `data_source_note`, `created_at`, `updated_at`) VALUES (4, 3, 2, 'Seblak Siddiq', 'UMKM Seblak Siddiq', 'Warung seblak di kawasan Pintu Air (belakang Hotel Mitra) yang menjadi langganan warga Rangkui berkat bumbu kencurnya yang kuat dan porsi mengenyangkan.', 'Belakang Hotel Mitra, Jl. Sawo Duren No. 06, RT 07/RW 02, Kel. Pintu Air, Kec. Rangkui, Kota Pangkalpinang', 'Pintu Air', -2.1385, 106.1188, 'Setiap Hari 11.00–21.30 WIB', 11, 21, '', '', 'Dine-in, Take Away, Parkir Roda Dua, Level Kepedasan Custom', 'Level 1 - 5', 12000, 24000, 1, 1, 'Terverifikasi di Jl. Sawo Duren No. 06, Pintu Air, Kec. Rangkui', '2026-12-03 13:12:24', '2026-12-03 13:12:24');
INSERT INTO `seblak_places` (`id`, `category_id`, `district_id`, `name`, `owner_name`, `description`, `address`, `subdistrict`, `latitude`, `longitude`, `opening_hours`, `open_hour_num`, `close_hour_num`, `phone_whatsapp`, `instagram`, `facilities`, `spice_levels`, `price_min`, `price_max`, `is_active`, `is_recommended`, `data_source_note`, `created_at`, `updated_at`) VALUES (5, 4, 3, 'Seblak Della', 'Della', 'Pilihan kuliner seblak populer di wilayah Kacang Pedang, Kecamatan Gerunggang, dengan racikan bumbu rumahan yang konsisten dan ramah di kantong.', 'Jl. Masjid, Kel. Kacang Pedang, Kec. Gerunggang, Kota Pangkalpinang', 'Kacang Pedang', -2.1292, 106.1018, 'Setiap Hari 11.00–21.00 WIB', 11, 21, '', '', 'Dine-in, Bungkus / Take Away, Lingkungan Permukiman Nyaman', 'Tidak Pedas, Sedang, Pedas', 10000, 20000, 1, 0, 'Terverifikasi di Jl. Masjid, Kacang Pedang, Kec. Gerunggang', '2026-12-03 13:12:24', '2026-12-03 13:12:24');
INSERT INTO `seblak_places` (`id`, `category_id`, `district_id`, `name`, `owner_name`, `description`, `address`, `subdistrict`, `latitude`, `longitude`, `opening_hours`, `open_hour_num`, `close_hour_num`, `phone_whatsapp`, `instagram`, `facilities`, `spice_levels`, `price_min`, `price_max`, `is_active`, `is_recommended`, `data_source_note`, `created_at`, `updated_at`) VALUES (6, 2, 3, 'Seblak Kak Jannah', 'Kak Jannah', 'Kedai seblak di Jl. Adhyaksa kawasan pendidikan Kacang Pedang yang menjadi tempat favorit pelajar dan mahasiswa menikmati seblak kuah pedas hangat.', 'Jl. Adhyaksa, Kel. Kacang Pedang, Kec. Gerunggang, Kota Pangkalpinang', 'Kacang Pedang', -2.1335, 106.1045, 'Setiap Hari 11.00–21.30 WIB', 11, 21, '', '', 'Dine-in, Take Away, Area Strategis Dekat Kampus/Sekolah', 'Level 1 - 5', 11000, 22000, 1, 0, 'Terverifikasi di Jl. Adhyaksa, Kacang Pedang, Kec. Gerunggang', '2026-12-03 13:12:24', '2026-12-03 13:12:24');
INSERT INTO `seblak_places` (`id`, `category_id`, `district_id`, `name`, `owner_name`, `description`, `address`, `subdistrict`, `latitude`, `longitude`, `opening_hours`, `open_hour_num`, `close_hour_num`, `phone_whatsapp`, `instagram`, `facilities`, `spice_levels`, `price_min`, `price_max`, `is_active`, `is_recommended`, `data_source_note`, `created_at`, `updated_at`) VALUES (7, 4, 1, 'Warung Seblak Pape', 'UMKM Warung Seblak Pape', 'Warung seblak yang berada di Jl. Ahmad Yani Dalam, Batin Tikal, menyajikan varian seblak hangat dengan racikan bumbu pedas manis dan asin gurih.', 'Jl. Ahmad Yani Dalam No. 109, Kel. Batin Tikal, Kec. Taman Sari, Kota Pangkalpinang', 'Batin Tikal', -2.1244, 106.1075, 'Setiap Hari 11.00–21.30 WIB', 11, 21, '', '', 'Dine-in, Take Away, Lokasi Pusat Kota', 'Level 1 - 4', 12000, 23000, 1, 0, 'Terverifikasi di Jl. Ahmad Yani Dalam No. 109, Batin Tikal', '2026-12-03 13:12:24', '2026-12-03 13:12:24');

-- Data Daftar Menu & Harga
INSERT INTO `menus` (`id`, `place_id`, `name`, `menu_type`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (1, 1, 'Paket Seblak 5 Topping', 'Paket Kuah Nyemek', 15000, 'Pilih 5 varian topping bebas termasuk kerupuk, telur, dan sosis/bakso.', 1, 1, '2026-12-03 13:12:24');
INSERT INTO `menus` (`id`, `place_id`, `name`, `menu_type`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (2, 1, 'Paket Seblak 6 Topping', 'Paket Kuah Nyemek', 18000, 'Kombinasi 6 topping populer dengan kuah nyemek kencur pedas.', 1, 0, '2026-12-03 13:12:24');
INSERT INTO `menus` (`id`, `place_id`, `name`, `menu_type`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (3, 1, 'Paket Seblak 8 Topping', 'Paket Kuah Nyemek', 23000, 'Porsi lengkap 8 topping dengan dumpling, chikuwa, dan ceker.', 1, 1, '2026-12-03 13:12:24');
INSERT INTO `menus` (`id`, `place_id`, `name`, `menu_type`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (4, 1, 'Paket Seblak 9 Topping Komplit', 'Paket Kuah Nyemek', 28000, 'Paket spesial lengkap untuk pecinta seblak porsi besar.', 1, 0, '2026-12-03 13:12:24');
INSERT INTO `menus` (`id`, `place_id`, `name`, `menu_type`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (5, 2, 'Aneka Kerupuk & Makaroni (Prasmanan)', 'Base & Kerupuk', 2000, 'Kerupuk oren, kerupuk warna-warni, makaroni spiral, atau kwetiau per porsi ambil.', 1, 0, '2026-12-03 13:12:24');
INSERT INTO `menus` (`id`, `place_id`, `name`, `menu_type`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (6, 2, 'Chikuwa / Dumpling Keju / Odeng', 'Topping Seafood', 3000, 'Topping olahan ikan dan keju segar per satuan.', 1, 1, '2026-12-03 13:12:24');
INSERT INTO `menus` (`id`, `place_id`, `name`, `menu_type`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (7, 2, 'Ceker Empuk & Bakso Mercon', 'Topping Spesial', 4000, 'Ceker ayam berbumbu dan bakso isi cabai pedas.', 1, 1, '2026-12-03 13:12:24');
INSERT INTO `menus` (`id`, `place_id`, `name`, `menu_type`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (8, 2, 'Seblak Prasmanan Racikan Favorit', 'Paket Rekomendasi', 18000, 'Racikan kuah kencur dengan kerupuk, telur, dumpling, ceker, dan sayuran.', 1, 1, '2026-12-03 13:12:24');
INSERT INTO `menus` (`id`, `place_id`, `name`, `menu_type`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (9, 3, 'Base Kerupuk + Telur + Sawi', 'Menu Dasar', 8000, 'Racikan dasar seblak berkuah gurih sebelum tambah topping prasmanan.', 1, 0, '2026-12-03 13:12:24');
INSERT INTO `menus` (`id`, `place_id`, `name`, `menu_type`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (10, 3, 'Topping Sosis / Bakso / Otak-otak', 'Topping Satuan', 2500, 'Pilihan aneka olahan daging dan ikan per tusuk/satuan.', 1, 0, '2026-12-03 13:12:24');
INSERT INTO `menus` (`id`, `place_id`, `name`, `menu_type`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (11, 3, 'Topping Tulang Ayam & Ceker', 'Topping Lauk', 5000, 'Tambahan tulang ayam empuk dan ceker bumbu kencur.', 1, 1, '2026-12-03 13:12:24');
INSERT INTO `menus` (`id`, `place_id`, `name`, `menu_type`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (12, 3, 'Seblak Prasmanan Komplit Bang Yendri', 'Menu Andalan', 20000, 'Porsi lengkap dengan mi, kerupuk, telur, dumpling keju, bakso, dan sosis.', 1, 1, '2026-12-03 13:12:24');
INSERT INTO `menus` (`id`, `place_id`, `name`, `menu_type`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (13, 4, 'Seblak Original Kerupuk Telur', 'Seblak Klasik', 12000, 'Kerupuk oren basah dengan telur orak-arik dan bumbu kencur segar.', 1, 0, '2026-12-03 13:12:24');
INSERT INTO `menus` (`id`, `place_id`, `name`, `menu_type`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (14, 4, 'Seblak Ceker Pedas', 'Seblak Spesial', 17000, 'Seblak kuah gurih dilengkapi ceker ayam empuk dan sayuran segar.', 1, 1, '2026-12-03 13:12:24');
INSERT INTO `menus` (`id`, `place_id`, `name`, `menu_type`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (15, 4, 'Seblak Komplit Sosis Bakso Ceker', 'Seblak Spesial', 22000, 'Isian lengkap kerupuk, makaroni, sosis, bakso, dan ceker.', 1, 1, '2026-12-03 13:12:24');
INSERT INTO `menus` (`id`, `place_id`, `name`, `menu_type`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (16, 5, 'Seblak Kerupuk Makaroni', 'Seblak Klasik', 10000, 'Perpaduan kerupuk basah, makaroni, telur, dan sawi hijau.', 1, 0, '2026-12-03 13:12:24');
INSERT INTO `menus` (`id`, `place_id`, `name`, `menu_type`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (17, 5, 'Seblak Mi Telur Bakso', 'Seblak Campur', 15000, 'Mi kuning lembut dengan kuah pedas gurih, bakso sapi, dan telur.', 1, 1, '2026-12-03 13:12:24');
INSERT INTO `menus` (`id`, `place_id`, `name`, `menu_type`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (18, 5, 'Seblak Spesial Komplit', 'Seblak Campur', 20000, 'Porsi lengkap dengan tambahan sosis, ceker, dan kerupuk warna.', 1, 1, '2026-12-03 13:12:24');
INSERT INTO `menus` (`id`, `place_id`, `name`, `menu_type`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (19, 6, 'Seblak Kuah Kencur Original', 'Seblak Kuah', 11000, 'Kerupuk basah, telur kocok, dan kuah kencur pedas gurih.', 1, 0, '2026-12-03 13:12:24');
INSERT INTO `menus` (`id`, `place_id`, `name`, `menu_type`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (20, 6, 'Seblak Dumpling & Kwetiau', 'Seblak Spesial', 16000, 'Kwetiau kenyal dengan isian dumpling keju dan dumpling ayam.', 1, 1, '2026-12-03 13:12:24');
INSERT INTO `menus` (`id`, `place_id`, `name`, `menu_type`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (21, 6, 'Seblak Komplit Kak Jannah', 'Seblak Spesial', 22000, 'Paket komplit ceker, bakso, sosis, kerupuk, dan mi.', 1, 1, '2026-12-03 13:12:24');
INSERT INTO `menus` (`id`, `place_id`, `name`, `menu_type`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (22, 7, 'Seblak Original Pape', 'Seblak Klasik', 12000, 'Seblak kerupuk basah dengan telur dan bumbu khas Warung Pape.', 1, 0, '2026-12-03 13:12:24');
INSERT INTO `menus` (`id`, `place_id`, `name`, `menu_type`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (23, 7, 'Seblak Bakso Sosis', 'Seblak Campur', 16000, 'Tambahan irisan sosis sapi dan bakso urat dalam kuah pedas.', 1, 1, '2026-12-03 13:12:24');
INSERT INTO `menus` (`id`, `place_id`, `name`, `menu_type`, `price`, `description`, `is_available`, `is_signature`, `created_at`) VALUES (24, 7, 'Seblak Spesial Tulang & Ceker', 'Seblak Spesial', 23000, 'Porsi jumbo dengan tulang ayam dan ceker empuk.', 1, 1, '2026-12-03 13:12:24');

-- Data Foto Dokumentasi
INSERT INTO `photos` (`id`, `place_id`, `image_url`, `caption`, `photo_type`, `is_cover`, `created_at`) VALUES (1, 1, '/src/assets/images/seblak_kuah_nyemek_1796303170144.jpg', 'Foto utama Dapoer Seblak (Rawa Bangun)', 'cover', 1, '2026-12-03 13:12:24');
INSERT INTO `photos` (`id`, `place_id`, `image_url`, `caption`, `photo_type`, `is_cover`, `created_at`) VALUES (2, 1, '/src/assets/images/hero_seblak_pangkalpinang_1796303168790.jpg', 'Dokumentasi hidangan Dapoer Seblak (Rawa Bangun)', 'menu', 0, '2026-12-03 13:12:24');
INSERT INTO `photos` (`id`, `place_id`, `image_url`, `caption`, `photo_type`, `is_cover`, `created_at`) VALUES (3, 2, '/src/assets/images/seblak_prasmanan_display_1796303170526.jpg', 'Foto utama Seblak Prasmanan Nek Nani', 'cover', 1, '2026-12-03 13:12:24');
INSERT INTO `photos` (`id`, `place_id`, `image_url`, `caption`, `photo_type`, `is_cover`, `created_at`) VALUES (4, 2, '/src/assets/images/seblak_tulang_ceker_1796303171339.jpg', 'Dokumentasi hidangan Seblak Prasmanan Nek Nani', 'menu', 0, '2026-12-03 13:12:24');
INSERT INTO `photos` (`id`, `place_id`, `image_url`, `caption`, `photo_type`, `is_cover`, `created_at`) VALUES (5, 3, '/src/assets/images/umkm_warung_seblak_1796303171080.jpg', 'Foto utama Seblak Prasmanan Bang Yendri', 'cover', 1, '2026-12-03 13:12:24');
INSERT INTO `photos` (`id`, `place_id`, `image_url`, `caption`, `photo_type`, `is_cover`, `created_at`) VALUES (6, 3, '/src/assets/images/seblak_prasmanan_display_1796303170526.jpg', 'Dokumentasi hidangan Seblak Prasmanan Bang Yendri', 'menu', 0, '2026-12-03 13:12:24');
INSERT INTO `photos` (`id`, `place_id`, `image_url`, `caption`, `photo_type`, `is_cover`, `created_at`) VALUES (7, 4, '/src/assets/images/seblak_tulang_ceker_1796303171339.jpg', 'Foto utama Seblak Siddiq', 'cover', 1, '2026-12-03 13:12:24');
INSERT INTO `photos` (`id`, `place_id`, `image_url`, `caption`, `photo_type`, `is_cover`, `created_at`) VALUES (8, 4, '/src/assets/images/hero_seblak_pangkalpinang_1796303168790.jpg', 'Dokumentasi hidangan Seblak Siddiq', 'menu', 0, '2026-12-03 13:12:24');
INSERT INTO `photos` (`id`, `place_id`, `image_url`, `caption`, `photo_type`, `is_cover`, `created_at`) VALUES (9, 5, '/src/assets/images/hero_seblak_pangkalpinang_1796303168790.jpg', 'Foto utama Seblak Della', 'cover', 1, '2026-12-03 13:12:24');
INSERT INTO `photos` (`id`, `place_id`, `image_url`, `caption`, `photo_type`, `is_cover`, `created_at`) VALUES (10, 5, '/src/assets/images/seblak_kuah_nyemek_1796303170144.jpg', 'Dokumentasi hidangan Seblak Della', 'menu', 0, '2026-12-03 13:12:24');
INSERT INTO `photos` (`id`, `place_id`, `image_url`, `caption`, `photo_type`, `is_cover`, `created_at`) VALUES (11, 6, '/src/assets/images/seblak_kuah_nyemek_1796303170144.jpg', 'Foto utama Seblak Kak Jannah', 'cover', 1, '2026-12-03 13:12:24');
INSERT INTO `photos` (`id`, `place_id`, `image_url`, `caption`, `photo_type`, `is_cover`, `created_at`) VALUES (12, 6, '/src/assets/images/umkm_warung_seblak_1796303171080.jpg', 'Dokumentasi hidangan Seblak Kak Jannah', 'menu', 0, '2026-12-03 13:12:24');
INSERT INTO `photos` (`id`, `place_id`, `image_url`, `caption`, `photo_type`, `is_cover`, `created_at`) VALUES (13, 7, '/src/assets/images/umkm_warung_seblak_1796303171080.jpg', 'Foto utama Warung Seblak Pape', 'cover', 1, '2026-12-03 13:12:24');
INSERT INTO `photos` (`id`, `place_id`, `image_url`, `caption`, `photo_type`, `is_cover`, `created_at`) VALUES (14, 7, '/src/assets/images/seblak_tulang_ceker_1796303171339.jpg', 'Dokumentasi hidangan Warung Seblak Pape', 'menu', 0, '2026-12-03 13:12:24');

-- Data Ulasan Pengunjung
-- (Belum ada data pada tabel reviews)

SET FOREIGN_KEY_CHECKS = 1;
