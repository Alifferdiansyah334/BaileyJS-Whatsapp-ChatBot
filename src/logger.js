import pino from 'pino';

// Quiet pino logger for Baileys internal logs to keep terminal clean
export const waLogger = pino({ level: 'silent' });

export const logger = {
  info: (message, ...args) => {
    console.log(`[INFO] [${new Date().toISOString()}] ${message}`, ...args);
  },
  warn: (message, ...args) => {
    console.warn(`[WARN] [${new Date().toISOString()}] ${message}`, ...args);
  },
  error: (message, ...args) => {
    console.error(`[ERROR] [${new Date().toISOString()}] ${message}`, ...args);
  },
  debug: (message, ...args) => {
    console.log(`[DEBUG] [${new Date().toISOString()}] ${message}`, ...args);
  },
  
  // Specific required logs
  logMessage: (sender, content) => {
    console.log(`\n[MSG] Sender: ${sender} | Content: "${content}"`);
  },
  
  logAiResponse: (latencyMs) => {
    console.log(`[AI] Response time: ${latencyMs}ms`);
  },
  
  logApiError: (error) => {
    const errorMsg = error instanceof Error ? error.stack || error.message : JSON.stringify(error);
    console.error(`[API ERROR] [${new Date().toISOString()}] ${errorMsg}`);
  },
  
  logSentMessage: (sender, text) => {
    console.log(`[SENT] To: ${sender} | Text: "${text}"`);
  },

  logWaError: (error) => {
    const errorMsg = error instanceof Error ? error.stack || error.message : JSON.stringify(error);
    console.error(`[WHATSAPP ERROR] [${new Date().toISOString()}] ${errorMsg}`);
  }
};
