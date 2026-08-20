import React, { useState, useCallback, useEffect } from 'react';
import useAudioRecorder from './hooks/useAudioRecorder';
import useWebSocket from './hooks/useWebSocket';
import CallControls from './components/CallControls';
import StatusBadge from './components/StatusBadge';
import Transcript from './components/Transcript';
import HealthReport from './components/HealthReport';
import './styles.css';

function App() {
  // WebSocket
const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:5000';

const { connected, error: wsError, send, on } = useWebSocket(WS_URL);
  // Audio recording
  const { isRecording, recordingError, permissionDenied, startRecording, stopRecording } =
    useAudioRecorder();

  // Call state
  const [callActive, setCallActive] = useState(false);
  const [aiStatus, setAiStatus] = useState('idle');
  const [statusMessage, setStatusMessage] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [demoMode, setDemoMode] = useState(false);

  // Transcript
  const [messages, setMessages] = useState([]);

  // Report
  const [report, setReport] = useState(null);

  // Manual input fallback
  const [manualInput, setManualInput] = useState('');

  // WebSocket message handlers
  useEffect(() => {
    const unsubscribeStatus = on('STATUS', ({ message, status }) => {
      setStatusMessage(message);
      setAiStatus(status || 'idle');
    });

    const unsubscribeAgentAudio = on('AGENT_AUDIO', ({ audio, mimeType = 'audio/wav' }) => {
      // Play audio if available (don't add to transcript, TRANSCRIPT_UPDATE handles that)
      if (audio) {
        try {
          const audioElement = new Audio(`data:${mimeType};base64,${audio}`);
          audioElement.play().catch((e) => console.error('Audio playback error:', e));
        } catch (e) {
          console.error('Error playing audio:', e);
        }
      }
    });

    const unsubscribeTranscript = on('TRANSCRIPT_UPDATE', ({ speaker, text }) => {
      // Single source of truth for messages
      setMessages((prev) => [
        ...prev,
        { speaker, text, timestamp: new Date() },
      ]);
    });

    const unsubscribeReport = on('FINAL_REPORT', (reportData) => {
      setReport(reportData);
      setAiStatus('idle');
      setStatusMessage('Call ended. Report generated.');
    });

    const unsubscribeError = on('ERROR', ({ message }) => {
      setStatusMessage(`Error: ${message}`);
      setIsProcessing(false);
    });

    return () => {
      unsubscribeStatus();
      unsubscribeAgentAudio();
      unsubscribeTranscript();
      unsubscribeReport();
      unsubscribeError();
    };
  }, [on]);

  // Fetch demo mode status
  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const response = await fetch('http://localhost:5000/config');
        const data = await response.json();
        setDemoMode(data.demoMode);
      } catch (e) {
        console.error('Failed to fetch config:', e);
      }
    };

    fetchConfig();
  }, []);

  const handleStartCall = useCallback(() => {
    if (!connected) {
      setStatusMessage('WebSocket not connected. Please refresh the page.');
      return;
    }

    setCallActive(true);
    setMessages([]);
    setReport(null);
    setAiStatus('idle');
    setStatusMessage('Starting call...');
    send('START_CALL');
  }, [connected, send]);

  const handleEndCall = useCallback(() => {
    send('END_CALL');
    setCallActive(false);
  }, [send]);

  const handleStartRecording = useCallback(async () => {
    setIsProcessing(true);
    try {
      await startRecording();
      setAiStatus('listening');
    } catch (error) {
      setStatusMessage('Error starting recording');
    } finally {
      setIsProcessing(false);
    }
  }, [startRecording]);

  const handleStopRecording = useCallback(async () => {
    setIsProcessing(true);
    try {
      const recording = await stopRecording();
      setAiStatus('thinking');
      send('USER_AUDIO', { audio: recording.base64Audio, mimeType: recording.mimeType });
    } catch (error) {
      setStatusMessage('Error recording audio');
    } finally {
      setIsProcessing(false);
    }
  }, [stopRecording, send]);

  const handleManualInputSubmit = useCallback(() => {
    if (!manualInput.trim()) return;

    setIsProcessing(true);
    setAiStatus('thinking');
    
    // Send as USER_TRANSCRIPT event (not audio)
    send('USER_TRANSCRIPT', { text: manualInput });
    setManualInput('');
    setIsProcessing(false);
  }, [manualInput, send]);

  return (
    <div className="app">
      {/* Header */}
      <div className="app-header">
        <h1>🏥 AI Health Intake Voice Assistant</h1>
        <p>Conversational preliminary health screening</p>
        {demoMode && <span className="demo-badge">🎭 Demo Mode (simulated AI responses)</span>}
      </div>

      {/* Status */}
      <StatusBadge connected={connected} aiStatus={aiStatus} statusMessage={statusMessage} />

      {/* Error messages */}
      {wsError && (
        <div style={{ color: 'var(--danger)', fontSize: '12px', padding: '8px' }}>
          ⚠️ {wsError}
        </div>
      )}

      {/* Main content */}
      <div className="main-content">
        {/* Left panel: Call controls + Transcript */}
        <div className="left-panel">
          <CallControls
            callActive={callActive}
            isRecording={isRecording}
            recordingError={recordingError}
            permissionDenied={permissionDenied}
            manualInput={manualInput}
            onStartCall={handleStartCall}
            onEndCall={handleEndCall}
            onStartRecording={handleStartRecording}
            onStopRecording={handleStopRecording}
            onManualInputChange={(e) => setManualInput(e.target.value)}
            onManualInputSubmit={handleManualInputSubmit}
            isProcessing={isProcessing}
          />
          <Transcript messages={messages} />
        </div>

        {/* Right panel: Report */}
        <div className="right-panel">
          <HealthReport report={report} />
        </div>
      </div>

      {/* Footer */}
      <div className="app-footer">
        <p>
          ⚕️ <strong>Disclaimer:</strong> This is a preliminary intake tool, not a medical
          diagnosis. Seek professional medical care for urgent concerns.
        </p>
        <p>
          🔒 Your information is processed through the configured AI services. <strong>Demo mode</strong> uses simulated
          responses for demonstration purposes.
        </p>
      </div>
    </div>
  );
}

export default App;
