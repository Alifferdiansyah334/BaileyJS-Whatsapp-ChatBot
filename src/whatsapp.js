import makeWASocket, { DisconnectReason, useMultiFileAuthState, fetchLatestBaileysVersion, generateWAMessageFromContent } from '@whiskeysockets/baileys';
import QRCode from 'qrcode-terminal';
import { config } from './config.js';
import { logger, waLogger } from './logger.js';
import { getMessageText } from './utils.js';
import { hasPromptInjection, GUARDRAIL_RESPONSE } from './guard.js';
import { askAi } from './ai.js';

async function sendText(sock, jid, text) {
  const msg = generateWAMessageFromContent(
    jid,
    { extendedTextMessage: { text } },
    { userJid: sock.user?.id }
  );
  await sock.relayMessage(msg.key.remoteJid, msg.message, { messageId: msg.key.id });
  return msg;
}

export async function connectToWhatsApp() {
  logger.info('Menginisialisasi WhatsApp client...');

  let { version, isLatest } = await fetchLatestBaileysVersion();
  logger.info(`Versi WhatsApp Web: v${version.join('.')} (isLatest: ${isLatest})`);

  const { state, saveCreds } = await useMultiFileAuthState(config.authPath);

  let isConnected = false;

  const sock = makeWASocket({
    version,
    auth: state,
    printQRInTerminal: false,
    logger: waLogger,
    browser: ['BaileyJS-Bot', 'Chrome', '1.0.0']
  });

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect, qr } = update;

    if (qr) {
      logger.info('Hubungkan WhatsApp Anda dengan memindai QR Code di bawah ini:');
      QRCode.generate(qr, { small: true });
    }

    if (connection === 'close') {
      isConnected = false;
      const statusCode = lastDisconnect?.error?.output?.statusCode || lastDisconnect?.error?.code;
      const shouldReconnect = statusCode !== DisconnectReason.loggedOut;
      logger.warn(`Koneksi terputus. Alasan: ${lastDisconnect?.error?.message || 'Tidak diketahui'} (Status Code: ${statusCode})`);

      if (shouldReconnect) {
        logger.info('Mencoba menyambungkan kembali dalam 5 detik...');
        setTimeout(() => connectToWhatsApp(), 5000);
      } else {
        logger.error('Koneksi terputus secara permanen (Logged Out). Silakan hapus folder "auth" dan jalankan ulang program untuk memindai QR Code baru.');
      }
    } else if (connection === 'open') {
      isConnected = true;
      logger.info('WhatsApp Client berhasil tersambung!');
    }
  });

  sock.ev.on('messages.upsert', async (m) => {
    if (m.type !== 'notify') return;

    for (const msg of m.messages) {
      try {
        if (!msg.message) continue;
        if (msg.key.fromMe) continue;

        const sender = msg.key.senderPn || msg.key.remoteJid;
        const isGroup = sender.endsWith('@g.us');
        if (isGroup && !config.allowGroup) continue;

        let text = getMessageText(msg);
        if (!text) continue;

        if (config.prefix) {
          if (!text.startsWith(config.prefix)) continue;
          text = text.slice(config.prefix.length).trim();
        }

        if (text.length > config.maxMessageLength) {
          logger.info(`[MSG] Pesan dari ${sender} diabaikan karena melebihi batas karakter (${text.length} > ${config.maxMessageLength})`);
          continue;
        }

        logger.logMessage(sender, text);

        if (hasPromptInjection(text)) {
          logger.warn(`[GUARDRAIL] Percobaan Prompt Injection terdeteksi dari ${sender}: "${text}"`);
          if (!isConnected) {
            logger.warn(`Socket tidak terhubung, tidak dapat mengirim guard response ke ${sender}`);
            continue;
          }
          try {
            const sent = await sendText(sock, sender, GUARDRAIL_RESPONSE);
            logger.debug(`Guard sent: ${JSON.stringify(sent?.key)}`);
          } catch (sendError) {
            logger.error(`Gagal mengirim guard response: ${sendError.message}`);
          }
          continue;
        }

        try {
          const reply = await askAi(text);
          logger.logSentMessage(sender, reply);

          if (!isConnected) {
            logger.warn(`Socket tidak terhubung, tidak dapat mengirim balasan ke ${sender}`);
            continue;
          }

          try {
            await new Promise(resolve => setTimeout(resolve, 500));
            if (!sock.user) {
              logger.error(`sock.user undefined — socket tidak terautentikasi!`);
              continue;
            }
            logger.debug(`Bot JID: ${sock.user.id}, mengirim ke ${sender}...`);
            const sent = await sendText(sock, sender, reply);
            logger.debug(`relayMessage response: ${JSON.stringify(sent?.key)}`);
          } catch (sendError) {
            logger.error(`Gagal mengirim balasan WA ke ${sender}: ${sendError.message}`);
            logger.error(`Detail error: ${JSON.stringify(sendError)}`);
          }
        } catch (apiError) {
          logger.logApiError(apiError);
          if (!isConnected) {
            logger.warn(`Socket tidak terhubung, tidak dapat mengirim pesan error ke ${sender}`);
            continue;
          }
          try {
            await sendText(sock, sender, "Maaf, terjadi kesalahan saat menghubungi AI server. Silakan coba beberapa saat lagi.");
          } catch (sendError) {
            logger.error(`Gagal mengirim pesan error WA: ${sendError.message}`);
          }
        }

      } catch (error) {
        logger.logWaError(error);
      }
    }
  });

  return sock;
}
