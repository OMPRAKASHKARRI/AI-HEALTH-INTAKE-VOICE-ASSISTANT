import express from 'express';
import { WebSocketServer } from 'ws';
import { createServer } from 'http';
import { config } from './config/env.js';
import { CallSession } from './websocket/callHandler.js';

const app = express();
const httpServer = createServer(app);

// Create WebSocket server
const wss = new WebSocketServer({ server: httpServer });

// CORS middleware
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', config.clientUrl);
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

app.use(express.json());

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    demoMode: config.demoMode,
  });
});

// Config endpoint - tell frontend if demo mode is active
app.get('/config', (req, res) => {
  res.json({
    demoMode: config.demoMode,
    clientUrl: config.clientUrl,
  });
});

// WebSocket connection handler
wss.on('connection', (ws) => {
  console.log('[WS] New client connected');

  let callSession = null;

  ws.on('message', async (data) => {
    try {
      const message = JSON.parse(data.toString());
      const { type, audio, mimeType, ...payload } = message;

      console.log(`[WS] Received: ${type}`);

      switch (type) {
        case 'START_CALL':
          callSession = new CallSession(ws);
          callSession.sendStatus('Initializing...', 'idle');
          await callSession.initialize();
          break;

        case 'USER_AUDIO':
          if (!callSession) {
            ws.send(JSON.stringify({
              type: 'ERROR',
              message: 'No active call session. Click Start Call first.',
            }));
            break;
          }

          // Convert audio data (base64 or buffer)
          let audioBuffer;
          if (typeof audio === 'string') {
            // Base64 string
            audioBuffer = Buffer.from(audio, 'base64');
          } else if (audio instanceof ArrayBuffer) {
            audioBuffer = Buffer.from(audio);
          } else if (Array.isArray(audio)) {
            audioBuffer = Buffer.from(audio);
          } else {
            console.error('Unknown audio format:', typeof audio);
            ws.send(JSON.stringify({
              type: 'ERROR',
              message: 'Invalid audio format',
            }));
            break;
          }

          await callSession.handleUserAudio(audioBuffer, mimeType || 'audio/webm');
          break;

        case 'USER_TRANSCRIPT':
          if (!callSession) {
            ws.send(JSON.stringify({
              type: 'ERROR',
              message: 'No active call session. Click Start Call first.',
            }));
            break;
          }
          // Handle text input (manual fallback when audio unavailable)
          // Treat it as if it were transcribed speech
          const { text } = payload;
          if (!text || text.trim().length === 0) {
            ws.send(JSON.stringify({
              type: 'ERROR',
              message: 'Please enter some text.',
            }));
            break;
          }
          await callSession.handleUserTranscript(text);
          break;

        case 'END_CALL':
          if (callSession) {
            await callSession.endCall();
            callSession = null;
          } else {
            ws.send(JSON.stringify({
              type: 'ERROR',
              message: 'No active call session.',
            }));
          }
          break;

        case 'RESET':
          if (callSession) {
            callSession.reset();
            callSession.sendStatus('Reset. Ready for new call.', 'idle');
          }
          break;

        default:
          console.warn(`[WS] Unknown message type: ${type}`);
          ws.send(JSON.stringify({
            type: 'ERROR',
            message: `Unknown message type: ${type}`,
          }));
      }
    } catch (error) {
      console.error('[WS] Message handling error:', error);
      ws.send(JSON.stringify({
        type: 'ERROR',
        message: 'Server error processing message',
      }));
    }
  });

  ws.on('close', () => {
    console.log('[WS] Client disconnected');
    if (callSession) {
      callSession.reset();
      callSession = null;
    }
  });

  ws.on('error', (error) => {
    console.error('[WS] WebSocket error:', error);
  });
});

// Start server
const PORT = config.port;

httpServer.listen(PORT, () => {
  console.log(`
╔══════════════════════════════════════════════════════════╗
║          AI HEALTH INTAKE VOICE ASSISTANT               ║
╚══════════════════════════════════════════════════════════╝

📡 Server running at http://localhost:${PORT}
🌐 Client URL: ${config.clientUrl}
🤖 Demo Mode: ${config.demoMode ? '✓ ACTIVE' : '✗ Using Groq API'}

WebSocket: ws://localhost:${PORT}

Ready to accept connections...
`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n[Server] Shutting down gracefully...');
  httpServer.close(() => {
    console.log('[Server] Server closed');
    process.exit(0);
  });
});

export default app;
