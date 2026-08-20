import { transcribeAudio } from '../services/sttService.js';
import { getAIResponse } from '../services/llmService.js';
import { textToSpeech } from '../services/ttsService.js';
import { generateHealthReport, generateTextReport } from '../services/reportService.js';

export class CallSession {
  constructor(ws) {
    this.ws = ws;
    this.status = 'idle'; // idle, listening, thinking, speaking
    this.transcriptHistory = [];
    this.collectedData = {
      patientName: null,
      chiefComplaint: null,
      duration: null,
      severity: null,
      associatedSymptoms: null,
      medications: null,
      history: null,
    };
    this.sessionStartTime = new Date();
    this.conversationTurns = 0;
    this.initialized = false;
    this.currentQuestion = 'patientName';
    this.demoTurnCount = 0; // Session-specific demo counter
  }

  async initialize() {
    try {
      this.status = 'speaking';
      this.sendStatus('Initializing session...', this.status);
      
      // Get initial greeting from AI
      const aiResponse = await getAIResponse(
        'Start the health intake assessment',
        [],
        this.collectedData,
        this
      );

      // Add to transcript
      this.transcriptHistory.push({
        role: 'ai',
        text: aiResponse.reply,
        timestamp: new Date(),
      });

      this.currentQuestion = aiResponse.nextField || aiResponse.field || 'patientName';

      // Try to generate speech
      const audioData = await textToSpeech(aiResponse.reply);

      // Send greeting to client via TRANSCRIPT_UPDATE (single source of truth)
      this.sendMessage('TRANSCRIPT_UPDATE', {
        speaker: 'ai',
        text: aiResponse.reply,
      });
      
      if (audioData) {
        this.sendMessage('AGENT_AUDIO', { audio: audioData, mimeType: 'audio/wav' });
      }

      this.status = 'idle';
      this.sendStatus('Waiting for response...', this.status);
      this.initialized = true;
    } catch (error) {
      console.error('Initialization error:', error);
      this.sendError('Failed to initialize session');
      this.status = 'idle';
    }
  }

  async handleUserTranscript(textInput) {
    // Handle text input (manual fallback - skip STT)
    try {
      this.conversationTurns++;
      
      if (!this.initialized) {
        await this.initialize();
      }

      this.status = 'thinking';
      this.sendStatus('Processing response...', this.status);

      const userTranscript = textInput.trim();
      
      if (!userTranscript) {
        this.sendError('Please enter some text.');
        this.status = 'idle';
        this.sendStatus('Waiting for response...', this.status);
        return;
      }

      // Continue processing (same as after STT in handleUserAudio)
      await this._processUserMessage(userTranscript);
    } catch (error) {
      console.error('Error handling text input:', error);
      this.sendError('An error occurred processing your response.');
      this.status = 'idle';
      this.sendStatus('Error. Waiting for response...', this.status);
    }
  }

  async handleUserAudio(audioBuffer, mimeType = 'audio/webm') {
    try {
      this.conversationTurns++;
      
      if (!this.initialized) {
        await this.initialize();
      }

      this.status = 'listening';
      this.sendStatus('Processing audio...', this.status);

      // Step 1: Transcribe audio
      console.log('[Call] Transcribing audio...');
      const userTranscript = await transcribeAudio(audioBuffer, mimeType, this);
      
      if (!userTranscript || userTranscript.trim().length === 0) {
        this.sendError('Could not transcribe audio. Please try again.');
        this.status = 'idle';
        this.sendStatus('Waiting for response...', this.status);
        return;
      }

      // Continue processing
      await this._processUserMessage(userTranscript);
    } catch (error) {
      console.error('Error handling audio:', error);
      this.sendError('An error occurred processing your response.');
      this.status = 'idle';
      this.sendStatus('Error. Waiting for response...', this.status);
    }
  }

  async _processUserMessage(userTranscript) {
    // Common message processing logic after STT/manual input
    // Add user message to transcript
    this.transcriptHistory.push({
      role: 'user',
      text: userTranscript,
      timestamp: new Date(),
    });

    this.sendMessage('TRANSCRIPT_UPDATE', {
      speaker: 'user',
      text: userTranscript,
    });

    // Step 2: Get AI response
    this.status = 'thinking';
    this.sendStatus('AI is thinking...', this.status);
    console.log('[Call] Getting AI response...');

    const aiResponse = await getAIResponse(
      userTranscript,
      this.transcriptHistory.slice(0, -1), // Exclude current user message from context
      this.collectedData,
      this
    );

    // Update collected data if AI extracted information
    if (aiResponse.field && aiResponse.value) {
      this.collectedData[aiResponse.field] = aiResponse.value;
      console.log(`[Call] Updated field: ${aiResponse.field} = ${aiResponse.value}`);
    }

    this.currentQuestion = aiResponse.nextField || null;

    // Add AI response to transcript
    this.transcriptHistory.push({
      role: 'ai',
      text: aiResponse.reply,
      timestamp: new Date(),
    });

    this.sendMessage('TRANSCRIPT_UPDATE', {
      speaker: 'ai',
      text: aiResponse.reply,
    });

    // Step 3: Generate speech
    this.status = 'speaking';
    this.sendStatus('Generating response audio...', this.status);
    console.log('[Call] Generating TTS...');

    const audioData = await textToSpeech(aiResponse.reply);

    // Already added to transcript above, just send audio if available
    if (audioData) {
      this.sendMessage('AGENT_AUDIO', { audio: audioData, mimeType: 'audio/wav' });
    }

    // Check if conversation is complete
    if (aiResponse.complete) {
      this.status = 'idle';
      this.sendStatus('Conversation complete. Click "End Call" to generate report.', this.status);
    } else {
      this.status = 'idle';
      this.sendStatus('Waiting for response...', this.status);
    }
  }

  async endCall() {
    try {
      this.status = 'idle';
      console.log('[Call] Generating final report...');

      const report = generateHealthReport({
        transcriptHistory: this.transcriptHistory,
        collectedData: this.collectedData,
        sessionStartTime: this.sessionStartTime,
      });

      console.log('[Call] Report:', report);

      // Generate text version for logging
      const textReport = generateTextReport(report);
      console.log('[Call] Text Report:\n', textReport);

      // Send report to client
      this.sendMessage('FINAL_REPORT', report);

      this.sendStatus('Call ended. Report generated.', 'idle');
    } catch (error) {
      console.error('Error generating report:', error);
      this.sendError('Failed to generate report');
    }
  }

  // Utility methods
  sendMessage(type, data = {}) {
    if (this.ws.readyState === 1) { // WebSocket.OPEN
      this.ws.send(JSON.stringify({ type, ...data }));
    }
  }

  sendStatus(message, status) {
    this.sendMessage('STATUS', { message, status });
  }

  sendError(message) {
    console.error('[Call] Error:', message);
    this.sendMessage('ERROR', { message });
  }

  reset() {
    this.status = 'idle';
    this.transcriptHistory = [];
    this.collectedData = {
      patientName: null,
      chiefComplaint: null,
      duration: null,
      severity: null,
      associatedSymptoms: null,
      medications: null,
      history: null,
    };
    this.sessionStartTime = new Date();
    this.conversationTurns = 0;
    this.initialized = false;
    this.currentQuestion = 'patientName';
    this.demoTurnCount = 0;
  }
}

export default { CallSession };
