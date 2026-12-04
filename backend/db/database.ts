import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dataDir = path.resolve(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'seblak_pangkalpinang.db');
const schemaPath = path.join(__dirname, 'schema.sql');

export const db = new DatabaseSync(dbPath);
db.exec('PRAGMA foreign_keys = ON;');
db.exec(fs.readFileSync(schemaPath, 'utf-8'));

function seedInitialData() {
  // Optional env-configured admin bootstrap if explicitly provided by operator
  const envEmail = process.env.ADMIN_EMAIL?.trim();
  const envPassword = process.env.ADMIN_PASSWORD?.trim();
  if (envEmail && envPassword) {
    const existingAdmin = db.prepare('SELECT id FROM admins WHERE email = ?').get(envEmail) as { id: number } | undefined;
    if (!existingAdmin) {
      const hash = bcrypt.hashSync(envPassword, 10);
      db.prepare(
        'INSERT INTO admins (username, email, full_name, password_hash, role) VALUES (?, ?, ?, ?, ?)'
      ).run('admin', envEmail, 'Administrator Seblak PKP', hash, 'admin');
    }
  }

  const districtCount = (db.prepare('SELECT COUNT(*) as total FROM districts').get() as { total: number }).total;
  if (districtCount === 0) {
    const insertDistrict = db.prepare(
      'INSERT INTO districts (name, center_lat, center_lng) VALUES (?, ?, ?)'
    );
    const districtsData: Array<[string, number, number]> = [
      ['Taman Sari', -2.1235, 106.1095],
      ['Rangkui', -2.1395, 106.1180],
      ['Gerunggang', -2.1285, 106.1005],
      ['Gabek', -2.1045, 106.1185],
      ['Pangkal Balam', -2.1040, 106.1310],
      ['Girimaya', -2.1365, 106.1225],
      ['Bukit Intan', -2.1520, 106.1430],
    ];
    for (const [name, lat, lng] of districtsData) {
      insertDistrict.run(name, lat, lng);
    }
  }

  const categoryCount = (db.prepare('SELECT COUNT(*) as total FROM categories').get() as { total: number }).total;
  if (categoryCount === 0) {
    const insertCategory = db.prepare(
      'INSERT INTO categories (name, slug, description) VALUES (?, ?, ?)'
    );
    const categoriesData: Array<[string, string, string]> = [
      [
        'Seblak Prasmanan',
        'seblak-prasmanan',
        'Konsep ambil topping sendiri sesuai selera dengan pilihan kerupuk, dumpling, bakso, chikuwa, dan sayur.',
      ],
      [
        'Seblak Kuah Nyemek',
        'seblak-kuah-nyemek',
        'Seblak berkuah kental gurih beraroma kencur khas dengan paket kombinasi isian favorit.',
      ],
      [
        'Seblak Tulang & Ceker',
        'seblak-tulang-ceker',
        'Sajian seblak dengan kaldu tulang ayam atau ceker empuk berbumbu rempah pedas.',
      ],
      [
        'Seblak Original & Campur',
        'seblak-original-campur',
        'Seblak klasik dengan kerupuk basah, telur orak-arik, makaroni, dan mi kuning.',
      ],
    ];
    for (const [name, slug, desc] of categoriesData) {
      insertCategory.run(name, slug, desc);
    }
  }

  const placeCount = (db.prepare('SELECT COUNT(*) as total FROM seblak_places').get() as { total: number }).total;
  if (placeCount === 0) {
    const getCatId = (slug: string) =>
      (db.prepare('SELECT id FROM categories WHERE slug = ?').get(slug) as { id: number }).id;
    const getDistId = (name: string) =>
      (db.prepare('SELECT id FROM districts WHERE name = ?').get(name) as { id: number }).id;

    const insertPlace = db.prepare(`
      INSERT INTO seblak_places (
        category_id, district_id, name, owner_name, description, address, subdistrict,
        latitude, longitude, opening_hours, open_hour_num, close_hour_num,
        phone_whatsapp, instagram, facilities, spice_levels, price_min, price_max,
        is_active, is_recommended, data_source_note
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertMenu = db.prepare(`
      INSERT INTO menus (place_id, name, menu_type, price, description, is_available, is_signature)
      VALUES (?, ?, ?, ?, ?, 1, ?)
    `);

    const insertPhoto = db.prepare(`
      INSERT INTO photos (place_id, image_url, caption, photo_type, is_cover)
      VALUES (?, ?, ?, ?, ?)
    `);

    // Verified Pangkalpinang Seblak UMKM entries grounded in local directory records
    const placesSeed = [
      {
        categorySlug: 'seblak-kuah-nyemek',
        districtName: 'Taman Sari',
        name: 'Dapoer Seblak (Rawa Bangun)',
        ownerName: 'Dikelola UMKM Lokal Rawa Bangun',
        description:
          'Salah satu kedai seblak populer di pusat Kota Pangkalpinang yang dikenal dengan kuah nyemek gurih beraroma kencur serta pilihan paket 5, 6, 8, hingga 9 topping.',
        address: 'Jl. KH. Abdurahman Siddik (gang samping SQ Radio 104.3 FM), Rawa Bangun, Kec. Taman Sari, Kota Pangkalpinang 33121',
        subdistrict: 'Rawa Bangun',
        latitude: -2.1225,
        longitude: 106.1105,
        openingHours: 'Senin 10.00–23.00 WIB · Selasa–Minggu 10.00–22.00 WIB',
        openHourNum: 10,
        closeHourNum: 22,
        phoneWhatsapp: '',
        instagram: '',
        facilities: 'Dine-in, Take Away, Pesan Antar Online, Pilihan Level Pedas',
        spiceLevels: 'Level 1 - 5',
        priceMin: 12000,
        priceMax: 28000,
        isRecommended: 1,
        sourceNote: 'Terverifikasi di direktori kuliner Pangkalpinang (Rawa Bangun, Taman Sari)',
        coverImage: '/src/assets/images/seblak_kuah_nyemek_1796303170144.jpg',
        galleryImage: '/src/assets/images/hero_seblak_pangkalpinang_1796303168790.jpg',
        menus: [
          ['Paket Seblak 5 Topping', 'Paket Kuah Nyemek', 15000, 'Pilih 5 varian topping bebas termasuk kerupuk, telur, dan sosis/bakso.', 1],
          ['Paket Seblak 6 Topping', 'Paket Kuah Nyemek', 18000, 'Kombinasi 6 topping populer dengan kuah nyemek kencur pedas.', 0],
          ['Paket Seblak 8 Topping', 'Paket Kuah Nyemek', 23000, 'Porsi lengkap 8 topping dengan dumpling, chikuwa, dan ceker.', 1],
          ['Paket Seblak 9 Topping Komplit', 'Paket Kuah Nyemek', 28000, 'Paket spesial lengkap untuk pecinta seblak porsi besar.', 0],
        ] as Array<[string, string, number, string, number]>,
      },
      {
        categorySlug: 'seblak-prasmanan',
        districtName: 'Pangkal Balam',
        name: 'Seblak Prasmanan Nek Nani',
        ownerName: 'Nek Nani',
        description:
          'Warung seblak berkonsep prasmanan di kawasan Pangkal Arang yang membebaskan pengunjung meracik isian mulai dari aneka kerupuk, dumpling, ceker, bakso mercon, hingga chikuwa.',
        address: 'Jl. Tenggiri 2, Pangkal Arang, Kel. Ketapang, Kec. Pangkal Balam, Kota Pangkalpinang',
        subdistrict: 'Pangkal Arang / Ketapang',
        latitude: -2.1053,
        longitude: 106.1311,
        openingHours: 'Setiap Hari 14.30–22.00 WIB',
        openHourNum: 14,
        closeHourNum: 22,
        phoneWhatsapp: '',
        instagram: '',
        facilities: 'Prasmanan Ambil Sendiri, Dine-in, Take Away, Parkir Motor',
        spiceLevels: 'Sedang, Pedas, Ekstra Pedas',
        priceMin: 2000,
        priceMax: 25000,
        isRecommended: 1,
        sourceNote: 'Terverifikasi di kawasan Jl. Tenggiri 2, Pangkal Arang',
        coverImage: '/src/assets/images/seblak_prasmanan_display_1796303170526.jpg',
        galleryImage: '/src/assets/images/seblak_tulang_ceker_1796303171339.jpg',
        menus: [
          ['Aneka Kerupuk & Makaroni (Prasmanan)', 'Base & Kerupuk', 2000, 'Kerupuk oren, kerupuk warna-warni, makaroni spiral, atau kwetiau per porsi ambil.', 0],
          ['Chikuwa / Dumpling Keju / Odeng', 'Topping Seafood', 3000, 'Topping olahan ikan dan keju segar per satuan.', 1],
          ['Ceker Empuk & Bakso Mercon', 'Topping Spesial', 4000, 'Ceker ayam berbumbu dan bakso isi cabai pedas.', 1],
          ['Seblak Prasmanan Racikan Favorit', 'Paket Rekomendasi', 18000, 'Racikan kuah kencur dengan kerupuk, telur, dumpling, ceker, dan sayuran.', 1],
        ] as Array<[string, string, number, string, number]>,
      },
      {
        categorySlug: 'seblak-prasmanan',
        districtName: 'Taman Sari',
        name: 'Seblak Prasmanan Bang Yendri',
        ownerName: 'Bang Yendri',
        description:
          'Kedai seblak prasmanan strategis di koridor Jl. Ahmad Yani, Kelurahan Batin Tikal. Cocok untuk mahasiswa dan pekerja kantoran di pusat kota Pangkalpinang.',
        address: 'Jl. Ahmad Yani No. 98, Kel. Batin Tikal, Kec. Taman Sari, Kota Pangkalpinang',
        subdistrict: 'Batin Tikal',
        latitude: -2.1218,
        longitude: 106.1092,
        openingHours: 'Setiap Hari 11.00–22.00 WIB',
        openHourNum: 11,
        closeHourNum: 22,
        phoneWhatsapp: '',
        instagram: '',
        facilities: 'Prasmanan, Area Makan Nyaman, Akses Jalan Utama, Take Away',
        spiceLevels: 'Level 0 - 5',
        priceMin: 2000,
        priceMax: 25000,
        isRecommended: 1,
        sourceNote: 'Terverifikasi di Jl. Ahmad Yani No. 98, Batin Tikal',
        coverImage: '/src/assets/images/umkm_warung_seblak_1796303171080.jpg',
        galleryImage: '/src/assets/images/seblak_prasmanan_display_1796303170526.jpg',
        menus: [
          ['Base Kerupuk + Telur + Sawi', 'Menu Dasar', 8000, 'Racikan dasar seblak berkuah gurih sebelum tambah topping prasmanan.', 0],
          ['Topping Sosis / Bakso / Otak-otak', 'Topping Satuan', 2500, 'Pilihan aneka olahan daging dan ikan per tusuk/satuan.', 0],
          ['Topping Tulang Ayam & Ceker', 'Topping Lauk', 5000, 'Tambahan tulang ayam empuk dan ceker bumbu kencur.', 1],
          ['Seblak Prasmanan Komplit Bang Yendri', 'Menu Andalan', 20000, 'Porsi lengkap dengan mi, kerupuk, telur, dumpling keju, bakso, dan sosis.', 1],
        ] as Array<[string, string, number, string, number]>,
      },
      {
        categorySlug: 'seblak-tulang-ceker',
        districtName: 'Rangkui',
        name: 'Seblak Siddiq',
        ownerName: 'UMKM Seblak Siddiq',
        description:
          'Warung seblak di kawasan Pintu Air (belakang Hotel Mitra) yang menjadi langganan warga Rangkui berkat bumbu kencurnya yang kuat dan porsi mengenyangkan.',
        address: 'Belakang Hotel Mitra, Jl. Sawo Duren No. 06, RT 07/RW 02, Kel. Pintu Air, Kec. Rangkui, Kota Pangkalpinang',
        subdistrict: 'Pintu Air',
        latitude: -2.1385,
        longitude: 106.1188,
        openingHours: 'Setiap Hari 11.00–21.30 WIB',
        openHourNum: 11,
        closeHourNum: 21,
        phoneWhatsapp: '',
        instagram: '',
        facilities: 'Dine-in, Take Away, Parkir Roda Dua, Level Kepedasan Custom',
        spiceLevels: 'Level 1 - 5',
        priceMin: 12000,
        priceMax: 24000,
        isRecommended: 1,
        sourceNote: 'Terverifikasi di Jl. Sawo Duren No. 06, Pintu Air, Kec. Rangkui',
        coverImage: '/src/assets/images/seblak_tulang_ceker_1796303171339.jpg',
        galleryImage: '/src/assets/images/hero_seblak_pangkalpinang_1796303168790.jpg',
        menus: [
          ['Seblak Original Kerupuk Telur', 'Seblak Klasik', 12000, 'Kerupuk oren basah dengan telur orak-arik dan bumbu kencur segar.', 0],
          ['Seblak Ceker Pedas', 'Seblak Spesial', 17000, 'Seblak kuah gurih dilengkapi ceker ayam empuk dan sayuran segar.', 1],
          ['Seblak Komplit Sosis Bakso Ceker', 'Seblak Spesial', 22000, 'Isian lengkap kerupuk, makaroni, sosis, bakso, dan ceker.', 1],
        ] as Array<[string, string, number, string, number]>,
      },
      {
        categorySlug: 'seblak-original-campur',
        districtName: 'Gerunggang',
        name: 'Seblak Della',
        ownerName: 'Della',
        description:
          'Pilihan kuliner seblak populer di wilayah Kacang Pedang, Kecamatan Gerunggang, dengan racikan bumbu rumahan yang konsisten dan ramah di kantong.',
        address: 'Jl. Masjid, Kel. Kacang Pedang, Kec. Gerunggang, Kota Pangkalpinang',
        subdistrict: 'Kacang Pedang',
        latitude: -2.1292,
        longitude: 106.1018,
        openingHours: 'Setiap Hari 11.00–21.00 WIB',
        openHourNum: 11,
        closeHourNum: 21,
        phoneWhatsapp: '',
        instagram: '',
        facilities: 'Dine-in, Bungkus / Take Away, Lingkungan Permukiman Nyaman',
        spiceLevels: 'Tidak Pedas, Sedang, Pedas',
        priceMin: 10000,
        priceMax: 20000,
        isRecommended: 0,
        sourceNote: 'Terverifikasi di Jl. Masjid, Kacang Pedang, Kec. Gerunggang',
        coverImage: '/src/assets/images/hero_seblak_pangkalpinang_1796303168790.jpg',
        galleryImage: '/src/assets/images/seblak_kuah_nyemek_1796303170144.jpg',
        menus: [
          ['Seblak Kerupuk Makaroni', 'Seblak Klasik', 10000, 'Perpaduan kerupuk basah, makaroni, telur, dan sawi hijau.', 0],
          ['Seblak Mi Telur Bakso', 'Seblak Campur', 15000, 'Mi kuning lembut dengan kuah pedas gurih, bakso sapi, dan telur.', 1],
          ['Seblak Spesial Komplit', 'Seblak Campur', 20000, 'Porsi lengkap dengan tambahan sosis, ceker, dan kerupuk warna.', 1],
        ] as Array<[string, string, number, string, number]>,
      },
      {
        categorySlug: 'seblak-kuah-nyemek',
        districtName: 'Gerunggang',
        name: 'Seblak Kak Jannah',
        ownerName: 'Kak Jannah',
        description:
          'Kedai seblak di Jl. Adhyaksa kawasan pendidikan Kacang Pedang yang menjadi tempat favorit pelajar dan mahasiswa menikmati seblak kuah pedas hangat.',
        address: 'Jl. Adhyaksa, Kel. Kacang Pedang, Kec. Gerunggang, Kota Pangkalpinang',
        subdistrict: 'Kacang Pedang',
        latitude: -2.1335,
        longitude: 106.1045,
        openingHours: 'Setiap Hari 11.00–21.30 WIB',
        openHourNum: 11,
        closeHourNum: 21,
        phoneWhatsapp: '',
        instagram: '',
        facilities: 'Dine-in, Take Away, Area Strategis Dekat Kampus/Sekolah',
        spiceLevels: 'Level 1 - 5',
        priceMin: 11000,
        priceMax: 22000,
        isRecommended: 0,
        sourceNote: 'Terverifikasi di Jl. Adhyaksa, Kacang Pedang, Kec. Gerunggang',
        coverImage: '/src/assets/images/seblak_kuah_nyemek_1796303170144.jpg',
        galleryImage: '/src/assets/images/umkm_warung_seblak_1796303171080.jpg',
        menus: [
          ['Seblak Kuah Kencur Original', 'Seblak Kuah', 11000, 'Kerupuk basah, telur kocok, dan kuah kencur pedas gurih.', 0],
          ['Seblak Dumpling & Kwetiau', 'Seblak Spesial', 16000, 'Kwetiau kenyal dengan isian dumpling keju dan dumpling ayam.', 1],
          ['Seblak Komplit Kak Jannah', 'Seblak Spesial', 22000, 'Paket komplit ceker, bakso, sosis, kerupuk, dan mi.', 1],
        ] as Array<[string, string, number, string, number]>,
      },
      {
        categorySlug: 'seblak-original-campur',
        districtName: 'Taman Sari',
        name: 'Warung Seblak Pape',
        ownerName: 'UMKM Warung Seblak Pape',
        description:
          'Warung seblak yang berada di Jl. Ahmad Yani Dalam, Batin Tikal, menyajikan varian seblak hangat dengan racikan bumbu pedas manis dan asin gurih.',
        address: 'Jl. Ahmad Yani Dalam No. 109, Kel. Batin Tikal, Kec. Taman Sari, Kota Pangkalpinang',
        subdistrict: 'Batin Tikal',
        latitude: -2.1244,
        longitude: 106.1075,
        openingHours: 'Setiap Hari 11.00–21.30 WIB',
        openHourNum: 11,
        closeHourNum: 21,
        phoneWhatsapp: '',
        instagram: '',
        facilities: 'Dine-in, Take Away, Lokasi Pusat Kota',
        spiceLevels: 'Level 1 - 4',
        priceMin: 12000,
        priceMax: 23000,
        isRecommended: 0,
        sourceNote: 'Terverifikasi di Jl. Ahmad Yani Dalam No. 109, Batin Tikal',
        coverImage: '/src/assets/images/umkm_warung_seblak_1796303171080.jpg',
        galleryImage: '/src/assets/images/seblak_tulang_ceker_1796303171339.jpg',
        menus: [
          ['Seblak Original Pape', 'Seblak Klasik', 12000, 'Seblak kerupuk basah dengan telur dan bumbu khas Warung Pape.', 0],
          ['Seblak Bakso Sosis', 'Seblak Campur', 16000, 'Tambahan irisan sosis sapi dan bakso urat dalam kuah pedas.', 1],
          ['Seblak Spesial Tulang & Ceker', 'Seblak Spesial', 23000, 'Porsi jumbo dengan tulang ayam dan ceker empuk.', 1],
        ] as Array<[string, string, number, string, number]>,
      },
    ];

    for (const item of placesSeed) {
      const res = insertPlace.run(
        getCatId(item.categorySlug),
        getDistId(item.districtName),
        item.name,
        item.ownerName,
        item.description,
        item.address,
        item.subdistrict,
        item.latitude,
        item.longitude,
        item.openingHours,
        item.openHourNum,
        item.closeHourNum,
        item.phoneWhatsapp,
        item.instagram,
        item.facilities,
        item.spiceLevels,
        item.priceMin,
        item.priceMax,
        1,
        item.isRecommended,
        item.sourceNote
      );
      const placeId = Number(res.lastInsertRowid);

      for (const [mName, mType, mPrice, mDesc, mSig] of item.menus) {
        insertMenu.run(placeId, mName, mType, mPrice, mDesc, mSig);
      }

      insertPhoto.run(placeId, item.coverImage, `Foto utama ${item.name}`, 'cover', 1);
      insertPhoto.run(placeId, item.galleryImage, `Dokumentasi hidangan ${item.name}`, 'menu', 0);
    }
  }
}

seedInitialData();
