import makeWASocket, { DisconnectReason, useMultiFileAuthState, fetchLatestBaileysVersion } from '@whiskeysockets/baileys';
import QRCode from 'qrcode-terminal';
import { config } from './config.js';
import { logger, waLogger } from './logger.js';
import { getMessageText } from './utils.js';
import { hasPromptInjection, GUARDRAIL_RESPONSE } from './guard.js';
import { askAi } from './ai.js';

/**
 * Initializes and connects to WhatsApp.
 */
export async function connectToWhatsApp() {
  logger.info('Menginisialisasi WhatsApp client...');

  // Fetch the latest WhatsApp Web version to prevent 405 Method Not Allowed error
  let version = [2, 3000, 1035194821]; // fallback latest known version
  try {
    const fetched = await fetchLatestBaileysVersion();
    version = fetched.version;
    logger.info(`Berhasil mengambil versi WhatsApp Web terbaru: v${version.join('.')}`);
  } catch (err) {
    logger.warn(`Gagal mengambil versi WhatsApp Web terbaru, menggunakan fallback v${version.join('.')}: ${err.message}`);
  }

  // Setup Multi-file Auth State
  const { state, saveCreds } = await useMultiFileAuthState(config.authPath);

  // Create socket connection
  const sock = makeWASocket({
    version,
    auth: state,
    printQRInTerminal: false, // Render manually with qrcode-terminal for better layout
    logger: waLogger
  });

  // Save credentials on update
  sock.ev.on('creds.update', saveCreds);

  // Monitor connection updates
  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect, qr } = update;

    // Display QR Code
    if (qr) {
      logger.info('Hubungkan WhatsApp Anda dengan memindai QR Code di bawah ini:');
      QRCode.generate(qr, { small: true });
    }

    // Handle Connection Close
    if (connection === 'close') {
      const statusCode = lastDisconnect?.error?.output?.statusCode || lastDisconnect?.error?.code;
      const shouldReconnect = statusCode !== DisconnectReason.loggedOut;
      
      logger.warn(`Koneksi terputus. Alasan: ${lastDisconnect?.error?.message || 'Tidak diketahui'} (Status Code: ${statusCode})`);

      if (shouldReconnect) {
        logger.info('Mencoba menyambungkan kembali dalam 5 detik...');
        setTimeout(() => {
          connectToWhatsApp();
        }, 5000);
      } else {
        logger.error('Koneksi terputus secara permanen (Logged Out). Silakan hapus folder "auth" dan jalankan ulang program untuk memindai QR Code baru.');
      }
    } else if (connection === 'open') {
      logger.info('WhatsApp Client berhasil tersambung!');
    }
  });

  // Listen to incoming messages
  sock.ev.on('messages.upsert', async (m) => {
    if (m.type !== 'notify') return;

    for (const msg of m.messages) {
      try {
        // 1. Skip if message structure is empty
        if (!msg.message) continue;

        // 2. Skip messages sent by the bot itself
        if (msg.key.fromMe) continue;

        const sender = msg.key.remoteJid;
        const isGroup = sender.endsWith('@g.us');

        // 3. Skip group messages if not allowed
        if (isGroup && !config.allowGroup) {
          continue;
        }

        // 4. Extract message text content
        let text = getMessageText(msg);

        // 5. Skip empty messages
        if (!text) continue;

        // 6. Skip if prefix is configured but message doesn't match it
        if (config.prefix) {
          if (!text.startsWith(config.prefix)) {
            continue;
          }
          // Remove prefix prefix text from the question
          text = text.slice(config.prefix.length).trim();
        }

        // 7. Skip message if it exceeds the maximum length
        if (text.length > config.maxMessageLength) {
          logger.info(`[MSG] Pesan dari ${sender} diabaikan karena melebihi batas karakter (${text.length} > ${config.maxMessageLength})`);
          continue;
        }

        // Log incoming message metadata
        logger.logMessage(sender, text);

        // 8. Check for prompt injection or jailbreak (Guardrails)
        if (hasPromptInjection(text)) {
          logger.warn(`[GUARDRAIL] Percobaan Prompt Injection terdeteksi dari ${sender}: "${text}"`);
          await sock.sendMessage(sender, { text: GUARDRAIL_RESPONSE }, { quoted: msg });
          continue;
        }

        // 9. Send query to AI and get answer
        try {
          const reply = await askAi(text);
          await sock.sendMessage(sender, { text: reply }, { quoted: msg });
        } catch (apiError) {
          // Send an error response back to user
          await sock.sendMessage(sender, { 
            text: "Maaf, terjadi kesalahan saat menghubungi AI server. Silakan coba beberapa saat lagi." 
          }, { quoted: msg });
        }

      } catch (error) {
        logger.logWaError(error);
      }
    }
  });

  return sock;
}
