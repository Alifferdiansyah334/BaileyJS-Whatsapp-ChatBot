import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Load environment variables
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const config = {
  aiBaseUrl: process.env.AI_BASE_URL || '',
  aiApiKey: process.env.AI_API_KEY || '',
  aiModel: process.env.AI_MODEL || 'gpt-4o-mini',
  allowGroup: process.env.ALLOW_GROUP === 'true',
  prefix: process.env.PREFIX || '',
  maxMessageLength: parseInt(process.env.MAX_MESSAGE_LENGTH || '1000', 10),
  pdfPath: path.join(__dirname, '../data/sekolah.pdf'),
  authPath: path.join(__dirname, '../auth')
};
