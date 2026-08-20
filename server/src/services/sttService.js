import { config } from '../config/env.js';

const GROQ_STT_URL = 'https://api.groq.com/openai/v1/audio/transcriptions';

const demoResponses = [
  'My name is Rahul',
  'I have been having frequent headaches',
  'Since about two weeks',
  '7 out of 10, quite severe',
  'Yes, some nausea and sensitivity to light',
];

const demoCounters = new WeakMap();

function extensionForMime(mimeType = '') {
  const mime = mimeType.toLowerCase();
  if (mime.includes('webm')) return 'webm';
  if (mime.includes('ogg')) return 'ogg';
  if (mime.includes('mp4')) return 'mp4';
  if (mime.includes('mpeg') || mime.includes('mp3')) return 'mp3';
  if (mime.includes('wav')) return 'wav';
  if (mime.includes('m4a')) return 'm4a';
  return 'webm';
}

export async function transcribeAudio(audioBuffer, mimeType = 'audio/webm', session = null) {
  try {
    if (config.demoMode) {
      const current = session ? (demoCounters.get(session) || 0) : 0;
      const text = demoResponses[current % demoResponses.length];
      if (session) demoCounters.set(session, current + 1);
      await new Promise((resolve) => setTimeout(resolve, 300));
      console.log(`[DEMO STT] Transcribed: "${text}"`);
      return text;
    }

    if (!config.groqApiKey) {
      throw new Error('GROQ_API_KEY is missing.');
    }

    if (!audioBuffer || audioBuffer.length === 0) {
      throw new Error('Empty audio payload.');
    }

    const extension = extensionForMime(mimeType);
    const blob = new Blob([audioBuffer], { type: mimeType || 'audio/webm' });
    const form = new FormData();
    form.append('file', blob, `recording.${extension}`);
    form.append('model', config.sttModel);
    form.append('language', 'en');
    form.append('response_format', 'json');
    form.append('temperature', '0');

    const response = await fetch(GROQ_STT_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.groqApiKey}`,
      },
      body: form,
    });

    const body = await response.json();
    if (!response.ok) {
      throw new Error(body?.error?.message || `Groq STT failed with ${response.status}`);
    }

    const text = body?.text?.trim();
    if (!text) throw new Error('STT returned no text.');

    console.log(`[GROQ STT] Transcribed: "${text}"`);
    return text;
  } catch (error) {
    console.error('[GROQ STT] Error:', error.message);
    return '';
  }
}

export default { transcribeAudio };
