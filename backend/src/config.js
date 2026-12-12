import path from 'path';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// .env MUDHALIL load aaganum (CONFIG padikkum munnadi), illa na JWT_SECRET .env-la irundhalum ignore aagum
dotenv.config({ path: path.join(__dirname, '..', '.env') });   // backend/.env
dotenv.config({ path: path.join(__dirname, '.env') });         // backend/src/.env
dotenv.config();                                               // current folder .env

if (process.env.NODE_ENV === 'production' && (!process.env.JWT_SECRET || !process.env.SALT)) {
  throw new Error('JWT_SECRET and SALT must be set in production.');
}

if (!process.env.JWT_SECRET) {
  console.warn('[config] JWT_SECRET .env-la illa. Default dev secret use aaguthu. Production-ku .env-la JWT_SECRET kandippa set pannunga.');
}

export const CONFIG = {
  PORT: process.env.PORT || 8000,
  SALT: process.env.SALT || 'smarthr_secure_salt_v3',
  JWT_SECRET: process.env.JWT_SECRET || 'smarthr_super_secret_jwt_key_2026',
  DATA_DIR: path.join(__dirname, '..', 'data'),
  DB_FILE: path.join(__dirname, '..', 'data', 'smarthr_db.json'),
  GEMINI_API_KEY: process.env.GEMINI_API_KEY || ''
};
