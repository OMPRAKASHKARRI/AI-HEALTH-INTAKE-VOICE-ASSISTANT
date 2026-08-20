# 🩺 AI Health Intake Voice Assistant

> A conversational AI-powered voice assistant for conducting preliminary health intake through natural voice interaction.

The **AI Health Intake Voice Assistant** is a full-stack application that conducts a structured preliminary health screening through a conversational voice interface.

The assistant collects essential patient information one question at a time, maintains conversation state, processes speech, generates contextual responses using **Groq's GPT-OSS 120B**, converts responses back to speech, and generates a structured health intake report at the end of the conversation.

> ⚠️ **Disclaimer:** This application is designed for preliminary health intake only. It does not provide medical diagnosis or medical advice.

---

## ✨ Features

### 🎙️ Conversational Voice Intake

- Start and end voice-based health intake sessions.
- Natural conversational interaction.
- AI asks one question at a time.
- Supports contextual follow-up questions.
- Maintains state throughout the conversation.

### 🧠 AI-Powered Conversation

Powered by:

- **Groq**
- **OpenAI GPT-OSS 120B**
- Structured JSON responses
- Context-aware conversation handling
- Controlled response length for voice interaction

### 📝 Health Information Collection

The assistant collects:

1. Patient Name
2. Chief Complaint
3. Duration / Onset
4. Severity (1–10)
5. Associated Symptoms

Example:

```text
Patient Name: Obra Kanskari
Chief Complaint: Fever
Duration: Three days
Severity: 9/10
Associated Symptoms:
- Cough
- Headache

## Architecture
                    ┌──────────────────────┐
                    │      React Client    │
                    │                      │
                    │  Voice Interface     │
                    │  Conversation UI     │
                    │  Health Report       │
                    └──────────┬───────────┘
                               │
                         WebSocket
                               │
                               ▼
                    ┌──────────────────────┐
                    │    Node.js Server    │
                    │                      │
                    │  Call Session        │
                    │  Conversation State  │
                    │  WebSocket Handler   │
                    └──────────┬───────────┘
                               │
              ┌────────────────┼────────────────┐
              │                │                │
              ▼                ▼                ▼
        ┌───────────┐    ┌────────────┐   ┌────────────┐
        │   STT     │    │    LLM     │   │    TTS     │
        │           │    │            │   │            │
        │  Groq     │    │   Groq     │   │   Groq     │
        │ Whisper   │    │ GPT-OSS    │   │ Orpheus    │
        └───────────┘    │   120B     │   └────────────┘
                         └────────────┘
### Frontend (React + Vite)
- `CallControls`: Start/End Call, Record/Stop buttons
- `StatusBadge`: Connection and AI status display
- `Transcript`: Conversation history with timestamps
- `HealthReport`: Structured report display
- `useAudioRecorder`: MediaRecorder hook for voice capture
- `useWebSocket`: WebSocket connection management

### Backend (Node.js + Express + WebSockets)
- **Call Handler**: Manages session state and conversation flow
- **STT Service**: Groq Whisper Large V3 Turbo (or simulated demo mode)
- **LLM Service**: Groq `openai/gpt-oss-120b` with structured JSON output
- **TTS Service**: Groq Orpheus English TTS (text continues if TTS is unavailable)
- **Report Service**: Generates structured health reports
- **WebSocket Server**: Maintains bidirectional communication

## Tech Stack

- **Frontend**: React 18, Vite, JavaScript/CSS
- **Backend**: Node.js, Express, ws (WebSocket library)
- **APIs**: Groq (LLM, STT, TTS)
- **Audio**: Web Audio API, MediaRecorder, Web Speech API

## WebSocket Protocol

### Client → Server

```
START_CALL                    - Initialize session
USER_AUDIO {audio: base64}    - Send recorded audio
USER_TRANSCRIPT {text}        - Send text input (fallback when audio unavailable)
END_CALL                      - Terminate session
```

### Server → Client

```
STATUS {message, status}      - Connection/AI status (idle, listening, thinking, speaking)
TRANSCRIPT_UPDATE {speaker, text} - Message added to transcript (single source of truth)
AGENT_AUDIO {audio: base64}   - AI speech audio (optional, if TTS succeeds)
FINAL_REPORT {report}         - Structured health report
ERROR {message}               - Error notification
```

## Project Structure

```
voice-health-screener/
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   ├── CallControls.jsx
│   │   │   ├── StatusBadge.jsx
│   │   │   ├── Transcript.jsx
│   │   │   └── HealthReport.jsx
│   │   ├── hooks/
│   │   │   ├── useAudioRecorder.js
│   │   │   └── useWebSocket.js
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── styles.css
│   ├── package.json
│   ├── vite.config.js
│   └── index.html
├── server/
│   ├── src/
│   │   ├── config/
│   │   │   └── env.js
│   │   ├── services/
│   │   │   ├── sttService.js
│   │   │   ├── llmService.js
│   │   │   ├── ttsService.js
│   │   │   └── reportService.js
│   │   ├── websocket/
│   │   │   └── callHandler.js
│   │   └── server.js
│   ├── .env.example
│   └── package.json
├── package.json
├── .gitignore
└── README.md
```

## Installation

### Prerequisites
- Node.js 16+
- npm or yarn

### Setup

```bash
# Install all dependencies
npm run install-all

# Or manually:
cd server && npm install && cd ../client && npm install
```

## Environment Variables

Create a `.env` file in the `server/` directory:

```bash
# .env (optional - demo mode works without)
GROQ_API_KEY=gsk-...                      # Required for real STT/LLM/TTS
PORT=5000                                 # Server port (default: 5000)
CLIENT_URL=http://localhost:5173         # Frontend URL (default: http://localhost:5173)
DEMO_MODE=false                          # Set true for simulated local mode
LLM_MODEL=openai/gpt-oss-120b
STT_MODEL=whisper-large-v3-turbo
TTS_MODEL=canopylabs/orpheus-v1-english
TTS_VOICE=hannah
```

## Running the Application

### Option 1: Separate Terminals

**Terminal 1 - Backend:**
```bash
cd server
npm run dev
```

**Terminal 2 - Frontend:**
```bash
cd client
npm run dev
```

### Option 2: Combined (requires concurrently)

```bash
npm run dev
```

Frontend runs at: `http://localhost:5173`
Backend runs at: `http://localhost:5000`

## Demo Mode

If `DEMO_MODE=true`:

✅ Application starts normally
✅ Demo mode activates explicitly
✅ STT/LLM/TTS are simulated
✅ Full conversation flow works
✅ Reports generate correctly

The demo simulates a realistic health intake conversation with synthetic delays.

## Real API Mode

Set `GROQ_API_KEY` in `.env`:

✅ Uses Groq Whisper Large V3 Turbo for transcription
✅ Uses `openai/gpt-oss-120b` for conversation
✅ Uses Groq Orpheus TTS for speech
✅ Keeps the text conversation alive if STT/TTS temporarily fails

## How to Test

### Demo Flow (No API Keys)

1. Click "Start Call"
2. See greeting: "Hello, I'm your AI health intake assistant..."
3. Click "Record" (demo mode auto-fills)
4. See AI response (simulated)
5. Continue for 4-5 turns
6. Click "End Call"
7. View generated health report

### Real API Flow (With Groq Key)

1. Click "Start Call"
2. Click "Record"
3. Speak your answer
4. Click "Stop Recording"
5. Audio is transcribed, processed, and AI responds
6. Conversation continues
7. Click "End Call" to generate report

## Example conversation flow
AI:
May I have your name, please?

User:
Hi, my name is Obra Kanskari.

AI:
Thank you, Obra. What brings you in today?

User:
I have a fever.

AI:
How long have you been experiencing the fever?

User:
Three days.

AI:
On a scale of 1 to 10, how severe is it?

User:
9 out of 10.

AI:
Are there any other symptoms you're experiencing?

User:
I have cough and headache.

AI:
Thank you. I've collected the information needed for the preliminary intake.

## Example Generated Report
HEALTH INTAKE REPORT

Patient Information
-------------------
Name: Obra Kanskari
Chief Complaint: Fever
Duration: Three days
Severity: 9/10

Associated Symptoms
-------------------
- Cough
- Headache

Summary
-------
Obra Kanskari presented with fever for three days.
Reported severity: 9/10.
Associated symptoms: cough, headache.

Status
------
COMPLETE

### Failure Scenarios

- **Microphone Denied**: UI allows typing answers instead
- **Demo mode**: Explicitly enable with `DEMO_MODE=true`
- **API Failure**: Error shown, conversation continues
- **Empty Call**: Report shows "INCOMPLETE" status
- **Silent Recording**: Treated as no response, AI asks clarification

## Failure Handling

| Scenario | Behavior |
|----------|----------|
| Microphone permission denied | Allow text input fallback |
| MediaRecorder unsupported | Text input only |
| WebSocket disconnect | Show reconnect button, preserve state |
| STT failure | Show error, allow text input |
| LLM failure | Fallback to predefined responses |
| TTS failure | Continue with text display |
| Empty transcript | Generate "INCOMPLETE" report |
| API key missing | Activate demo mode automatically |

## Design Decisions

1. **Turn-Based Voice**: Avoids complexity of full-duplex WebRTC. User clicks Record → Speak → Stop → Server processes. Simple, reliable, proven UX.

2. **Mock Services**: Demo mode uses realistic simulated responses rather than static text, giving a genuine preview of the conversation flow.

3. **Session Persistence**: WebSocket maintains state across turns. Collected data is preserved even if TTS or transcription fails.

4. **Structured LLM Output**: Server expects LLM to return JSON with `reply`, `field`, and `value` fields when possible, falling back gracefully to plain text.

5. **Healthcare-Focused Report**: Reports are formatted for preliminary review, not diagnosis. Emphasizes follow-up and red flags.

6. **No Secrets in Code**: All API keys via environment variables. `.env` is gitignored.

## Limitations

- **Turn-Based Audio**: Not a real-time full-duplex system. Latency ~1-2 seconds per turn.
- **No Diagnosis**: This is a preliminary intake tool only. Explicitly disclaims medical diagnosis.
- **Language**: English by default. Hindi support can be added to LLM system prompt.
- **Audio Format**: Uses WAV encoding. Transcription only works with audio/wav MIME type.
- **Single Concurrent Call**: WebSocket handler manages one call per connection. Multiple simultaneous users require multi-session handling (easily added).

## Future Improvements

- [ ] Support multiple concurrent calls per backend
- [ ] Persistent report storage (database)
- [ ] Appointment scheduling integration
- [ ] Multi-language support (Hindi, Spanish, etc.)
- [ ] Real-time full-duplex audio with WebRTC
- [ ] Report export (PDF, email)
- [ ] Doctor dashboard for reviewing intakes
- [ ] Analytics on common complaints and outcomes
- [ ] Sentiment analysis on user responses

## Support

For issues or questions, open an issue on the repository.

---

**Disclaimer**: This is a preliminary intake tool, not a medical diagnosis. Always seek professional medical care for urgent concerns.
