import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const CONFIG = {
  PORT: process.env.PORT || 8000,
  SALT: process.env.SALT || 'smarthr_secure_salt_v3',
  JWT_SECRET: process.env.JWT_SECRET || 'smarthr_super_secret_jwt_key_2026',
  DATA_DIR: path.join(__dirname, '..', 'data'),
  DB_FILE: path.join(__dirname, '..', 'data', 'smarthr_db.json'),
  GEMINI_API_KEY: process.env.GEMINI_API_KEY || ''
};
