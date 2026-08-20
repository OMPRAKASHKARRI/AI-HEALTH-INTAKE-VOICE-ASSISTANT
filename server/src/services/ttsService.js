import { config } from '../config/env.js';

const GROQ_TTS_URL = 'https://api.groq.com/openai/v1/audio/speech';

export async function textToSpeech(text) {
  try {
    if (config.demoMode || !config.groqApiKey || !text?.trim()) {
      return null;
    }

    const response = await fetch(GROQ_TTS_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.groqApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: config.ttsModel,
        voice: config.ttsVoice,
        input: text.trim(),
        response_format: 'wav',
      }),
    });

    if (!response.ok) {
      const message = await response.text();
      throw new Error(message || `Groq TTS failed with ${response.status}`);
    }

    const buffer = Buffer.from(await response.arrayBuffer());
    const base64 = buffer.toString('base64');

    console.log(`[GROQ TTS] Generated ${base64.length} base64 bytes.`);
    return base64;
  } catch (error) {
    console.error('[GROQ TTS] Error:', error.message);
    // TTS is optional: text conversation continues if audio generation fails.
    return null;
  }
}

export default { textToSpeech };
