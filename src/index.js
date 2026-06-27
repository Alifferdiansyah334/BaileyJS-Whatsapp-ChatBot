import { config } from './config.js';
import { loadPdf } from './pdf.js';
import { connectToWhatsApp } from './whatsapp.js';
import { logger } from './logger.js';

async function main() {
  try {
    logger.info('=== WhatsApp Chatbot Sekolah Start ===');
    
    // Load PDF file to memory on startup
    await loadPdf(config.pdfPath);
    
    // Start WhatsApp connection flow
    await connectToWhatsApp();
    
  } catch (error) {
    logger.error(`Aplikasi gagal diinisialisasi: ${error.message}`);
    process.exit(1);
  }
}

// Run the application
main();
