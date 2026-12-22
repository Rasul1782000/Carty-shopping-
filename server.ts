import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createBackendApp } from './backend/app.module.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

createBackendApp({ rootDir: __dirname, isProd })
  .then((app) => {
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Carty Shopping modular server listening on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to start Carty Shopping server:', err);
    process.exit(1);
  });
