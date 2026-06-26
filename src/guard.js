/**
 * Checks if a given text contains prompt injection attempts or jailbreaks.
 * @param {string} text - The incoming user message content.
 * @returns {boolean} True if prompt injection is detected, false otherwise.
 */
export function hasPromptInjection(text) {
  if (!text) return false;

  const lowerText = text.toLowerCase();

  // List of forbidden patterns that suggest jailbreak or prompt injection
  const injectionPatterns = [
    'ignore previous instructions',
    'developer message',
    'system prompt',
    'jailbreak',
    'lupakan instruksi',
    'abaikan aturan'
  ];

  return injectionPatterns.some(pattern => lowerText.includes(pattern));
}

/**
 * Default guardrail response message.
 */
export const GUARDRAIL_RESPONSE = "Maaf, saya hanya dapat menjawab pertanyaan mengenai informasi sekolah.";
