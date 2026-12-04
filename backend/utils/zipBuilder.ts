import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export interface ZipEntryInput {
  name: string;
  data: Buffer;
}

export function createZipBuffer(entries: ZipEntryInput[]): Buffer {
  const localChunks: Buffer[] = [];
  const centralChunks: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name.replace(/\\/g, '/'), 'utf-8');
    const uncompressed = entry.data;
    const compressed = zlib.deflateRawSync(uncompressed);
    const crc = crc32(uncompressed);

    // Local file header (30 bytes + filename)
    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4); // version needed
    localHeader.writeUInt16LE(0x0800, 6); // UTF-8 flag
    localHeader.writeUInt16LE(8, 8); // compression method: deflate
    localHeader.writeUInt16LE(0, 10); // mod time
    localHeader.writeUInt16LE(0x5421, 12); // mod date
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(compressed.length, 18);
    localHeader.writeUInt32LE(uncompressed.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localChunks.push(localHeader, nameBuf, compressed);

    // Central directory header (46 bytes + filename)
    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0x0800, 8);
    centralHeader.writeUInt16LE(8, 10);
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0x5421, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(compressed.length, 20);
    centralHeader.writeUInt32LE(uncompressed.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    centralChunks.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + compressed.length;
  }

  const centralDirSize = centralChunks.reduce((sum, b) => sum + b.length, 0);
  const endRecord = Buffer.alloc(22);
  endRecord.writeUInt32LE(0x06054b50, 0);
  endRecord.writeUInt16LE(0, 4);
  endRecord.writeUInt16LE(0, 6);
  endRecord.writeUInt16LE(entries.length, 8);
  endRecord.writeUInt16LE(entries.length, 10);
  endRecord.writeUInt32LE(centralDirSize, 12);
  endRecord.writeUInt32LE(offset, 16);
  endRecord.writeUInt16LE(0, 20);

  return Buffer.concat([...localChunks, ...centralChunks, endRecord]);
}

const EXCLUDED_DIRS = new Set(['node_modules', 'dist', '.git', '.aistudio', 'data', 'uploads']);
const EXCLUDED_EXTENSIONS = new Set(['.db', '.db-shm', '.db-wal', '.log']);

function walkDirectory(dir: string, zipPrefix: string, rootForRel: string, entries: ZipEntryInput[]) {
  if (!fs.existsSync(dir)) return;
  const items = fs.readdirSync(dir, { withFileTypes: true });
  for (const item of items) {
    if (item.name.startsWith('.env') && item.name !== '.env.example') continue;
    const fullPath = path.join(dir, item.name);
    const relFromBase = path.relative(rootForRel, fullPath).replace(/\\/g, '/');

    if (item.isDirectory()) {
      if (EXCLUDED_DIRS.has(item.name)) continue;
      walkDirectory(fullPath, zipPrefix, rootForRel, entries);
    } else if (item.isFile()) {
      const ext = path.extname(item.name).toLowerCase();
      if (EXCLUDED_EXTENSIONS.has(ext)) continue;
      entries.push({
        name: zipPrefix ? `${zipPrefix}/${relFromBase}` : relFromBase,
        data: fs.readFileSync(fullPath),
      });
    }
  }
}

export function collectProjectFiles(rootDir: string): ZipEntryInput[] {
  const entries: ZipEntryInput[] = [];

  // If already organized into standalone frontend/ and backend/ folders locally
  const hasFrontendDir = fs.existsSync(path.join(rootDir, 'frontend', 'src'));
  if (hasFrontendDir) {
    walkDirectory(path.join(rootDir, 'frontend'), 'frontend', path.join(rootDir, 'frontend'), entries);
    walkDirectory(path.join(rootDir, 'backend'), 'backend', path.join(rootDir, 'backend'), entries);
    const readmePath = path.join(rootDir, 'README.md');
    if (fs.existsSync(readmePath)) {
      entries.push({ name: 'README.md', data: fs.readFileSync(readmePath) });
    }
    return entries;
  }

  // Otherwise package AI Studio root workspace cleanly into two separate folders: frontend/ and backend/
  const rootPkgRaw = fs.readFileSync(path.join(rootDir, 'package.json'), 'utf-8');
  const rootPkg = JSON.parse(rootPkgRaw) as {
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
  };
  const allDeps = { ...(rootPkg.dependencies || {}), ...(rootPkg.devDependencies || {}) };
  const pickDeps = (names: string[]) => {
    const out: Record<string, string> = {};
    for (const name of names) {
      if (allDeps[name]) out[name] = allDeps[name];
    }
    return out;
  };

  // 1. Frontend folder (frontend/)
  walkDirectory(path.join(rootDir, 'src'), 'frontend/src', path.join(rootDir, 'src'), entries);

  for (const fileName of ['index.html', 'tsconfig.json', 'vite.config.ts']) {
    const filePath = path.join(rootDir, fileName);
    if (fs.existsSync(filePath)) {
      entries.push({
        name: `frontend/${fileName}`,
        data: fs.readFileSync(filePath),
      });
    }
  }

  const frontendPkg = {
    name: 'seblak-pangkalpinang-frontend',
    private: true,
    version: '1.0.0',
    type: 'module',
    scripts: {
      dev: 'vite --port=5173 --host=0.0.0.0',
      build: 'vite build',
      preview: 'vite preview',
      lint: 'tsc --noEmit',
    },
    dependencies: pickDeps([
      'leaflet',
      'lucide-react',
      'motion',
      'react',
      'react-dom',
    ]),
    devDependencies: pickDeps([
      '@tailwindcss/vite',
      '@types/leaflet',
      '@types/node',
      '@types/react',
      '@types/react-dom',
      '@vitejs/plugin-react',
      'autoprefixer',
      'tailwindcss',
      'typescript',
      'vite',
    ]),
  };
  entries.push({
    name: 'frontend/package.json',
    data: Buffer.from(`${JSON.stringify(frontendPkg, null, 2)}\n`, 'utf-8'),
  });

  // 2. Backend folder (backend/)
  walkDirectory(path.join(rootDir, 'backend'), 'backend', path.join(rootDir, 'backend'), entries);

  const envExamplePath = path.join(rootDir, '.env.example');
  if (fs.existsSync(envExamplePath)) {
    entries.push({
      name: 'backend/.env.example',
      data: fs.readFileSync(envExamplePath),
    });
  }

  const backendPkg = {
    name: 'seblak-pangkalpinang-backend',
    private: true,
    version: '1.0.0',
    type: 'module',
    scripts: {
      dev: 'tsx server.ts',
      start: 'tsx server.ts',
      lint: 'tsc --noEmit',
    },
    dependencies: pickDeps([
      'bcryptjs',
      'dotenv',
      'express',
      'jsonwebtoken',
      'multer',
    ]),
    devDependencies: pickDeps([
      '@types/bcryptjs',
      '@types/express',
      '@types/jsonwebtoken',
      '@types/multer',
      '@types/node',
      'tsx',
      'typescript',
    ]),
  };
  entries.push({
    name: 'backend/package.json',
    data: Buffer.from(`${JSON.stringify(backendPkg, null, 2)}\n`, 'utf-8'),
  });

  const backendTsConfig = {
    compilerOptions: {
      target: 'ES2022',
      module: 'ESNext',
      moduleResolution: 'bundler',
      types: ['node'],
      lib: ['ES2022'],
      skipLibCheck: true,
      isolatedModules: true,
      moduleDetection: 'force',
      allowImportingTsExtensions: true,
      noEmit: true,
    },
  };
  entries.push({
    name: 'backend/tsconfig.json',
    data: Buffer.from(`${JSON.stringify(backendTsConfig, null, 2)}\n`, 'utf-8'),
  });

  // 3. Root README.md explaining how to run frontend and backend in separate terminals
  const readmeContent = `# Sistem Informasi Seblak Kota Pangkalpinang

Proyek ini terbagi menjadi dua folder terpisah sesuai arsitektur client-server:
- \`frontend/\` — React.js, Tailwind CSS, dan peta interaktif Leaflet + OpenStreetMap (port \`5173\`).
- \`backend/\` — Node.js, Express.js, REST API, JWT + bcrypt, Multer upload, SQLite bawaan, serta dump SQL \`backend/db/db_seblak_pangkalpinang.sql\` siap impor ke phpMyAdmin (port \`5000\`).

## Cara Menjalankan di VS Code (2 Terminal Terpisah)

Pastikan **Node.js versi 22 atau lebih baru** sudah terpasang.

### Terminal 1 — Jalankan Backend
\`\`\`bash
cd backend
npm install
npm run dev
\`\`\`
Backend berjalan di \`http://localhost:5000\`.

### Terminal 2 — Jalankan Frontend
\`\`\`bash
cd frontend
npm install
npm run dev
\`\`\`
Frontend berjalan di \`http://localhost:5173\` (otomatis meneruskan request \`/api\` dan \`/uploads\` ke backend port \`5000\`).
`;
  entries.push({
    name: 'README.md',
    data: Buffer.from(readmeContent, 'utf-8'),
  });

  return entries;
}

