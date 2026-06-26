/**
 * Helper to retry an async operation a given number of times.
 * @param {Function} fn - The async function to execute.
 * @param {number} retries - Maximum number of retries.
 * @param {number} delayMs - Delay between retries in milliseconds.
 * @returns {Promise<any>} The result of the async function.
 */
export async function retry(fn, retries = 3, delayMs = 1000) {
  try {
    return await fn();
  } catch (error) {
    if (retries <= 1) {
      throw error;
    }
    await new Promise(resolve => setTimeout(resolve, delayMs));
    return retry(fn, retries - 1, delayMs);
  }
}

/**
 * Fetch wrapper with a built-in timeout using AbortController.
 * @param {string} url - Target URL.
 * @param {object} options - Fetch options.
 * @param {number} timeoutMs - Timeout in milliseconds.
 * @returns {Promise<Response>} Fetch Response object.
 */
export async function fetchWithTimeout(url, options = {}, timeoutMs = 30000) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal
    });
    return response;
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error(`API request timed out after ${timeoutMs / 1000} seconds`);
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Extracts plain text content from a WhatsApp message object.
 * @param {object} message - Baileys message object.
 * @returns {string} The text content of the message.
 */
export function getMessageText(message) {
  if (!message) return '';

  // Unpack inner message content if the whole Baileys message envelope is passed
  if (message.message) {
    message = message.message;
  }

  // Handle nested messages like ephemeral or view-once wraps
  if (message.ephemeralMessage) {
    message = message.ephemeralMessage.message;
  }
  if (message.viewOnceMessage) {
    message = message.viewOnceMessage.message;
  }
  if (message.viewOnceMessageV2) {
    message = message.viewOnceMessageV2.message;
  }
  if (message.documentWithCaptionMessage) {
    message = message.documentWithCaptionMessage.message;
  }

  if (!message) return '';

  return (
    message.conversation ||
    message.extendedTextMessage?.text ||
    message.imageMessage?.caption ||
    message.videoMessage?.caption ||
    message.templateButtonReplyMessage?.selectedId ||
    message.buttonsResponseMessage?.selectedButtonId ||
    message.listResponseMessage?.singleSelectReply?.selectedRowId ||
    ''
  ).trim();
}
