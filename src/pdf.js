import fs from 'fs';
import pdf from 'pdf-parse';
import { logger } from './logger.js';

let pdfTextInMemory = '';

/**
 * Loads the PDF file from the given path into memory.
 * @param {string} pdfPath - Absolute path to the PDF file.
 * @returns {Promise<string>} The parsed text content of the PDF.
 */
export async function loadPdf(pdfPath) {
  try {
    if (!fs.existsSync(pdfPath)) {
      throw new Error(`File PDF tidak ditemukan di: ${pdfPath}\nSilakan buat folder 'data/' dan letakkan file 'sekolah.pdf' di dalamnya sebelum menjalankan bot.`);
    }
    
    logger.info(`Membaca file PDF dari: ${pdfPath}...`);
    const dataBuffer = fs.readFileSync(pdfPath);
    const parsedData = await pdf(dataBuffer);
    
    pdfTextInMemory = parsedData.text || '';
    
    // Clean up excessive newlines or whitespaces for cleaner prompt inclusion
    pdfTextInMemory = pdfTextInMemory.replace(/\s+/g, ' ').trim();
    
    logger.info(`Berhasil memuat PDF ke memori. Total panjang karakter: ${pdfTextInMemory.length}`);
    return pdfTextInMemory;
  } catch (error) {
    logger.error(`Error saat memuat PDF: ${error.message}`);
    throw error;
  }
}

/**
 * Gets the PDF text stored in memory.
 * @returns {string} The PDF text.
 */
export function getPdfText() {
  return pdfTextInMemory;
}
