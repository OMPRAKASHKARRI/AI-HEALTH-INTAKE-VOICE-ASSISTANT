import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: Number(process.env.PORT) || 5000,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  groqApiKey: process.env.GROQ_API_KEY || null,
  demoMode: process.env.DEMO_MODE === 'true',
  llmModel: process.env.LLM_MODEL || 'openai/gpt-oss-120b',
  sttModel: process.env.STT_MODEL || 'whisper-large-v3-turbo',
  ttsModel: process.env.TTS_MODEL || 'canopylabs/orpheus-v1-english',
  ttsVoice: process.env.TTS_VOICE || 'hannah',
};

export default config;
