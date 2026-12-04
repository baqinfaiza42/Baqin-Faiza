import 'dotenv/config';
import { createBackendApp } from './app.ts';

const PORT = Number(process.env.BACKEND_PORT || 5000);
const app = createBackendApp();

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Seblak Pangkalpinang Backend API running on http://localhost:${PORT}`);
});
