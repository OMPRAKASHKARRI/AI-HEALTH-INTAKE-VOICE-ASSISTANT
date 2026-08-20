import React from 'react';

export function CallControls({
  callActive,
  isRecording,
  recordingError,
  permissionDenied,
  manualInput,
  onStartCall,
  onEndCall,
  onStartRecording,
  onStopRecording,
  onManualInputChange,
  onManualInputSubmit,
  isProcessing,
}) {
  return (
    <div className="call-controls">
      {!callActive ? (
        <button className="btn btn-primary btn-lg" onClick={onStartCall} disabled={isProcessing}>
          📞 Start Call
        </button>
      ) : (
        <>
          <div className="recording-controls">
            {!isRecording ? (
              <button
                className="btn btn-success"
                onClick={onStartRecording}
                disabled={isProcessing}
              >
                🎤 Record
              </button>
            ) : (
              <button className="btn btn-danger" onClick={onStopRecording}>
                ⏹️ Stop Recording
              </button>
            )}
          </div>

          {/* Manual input fallback: always available so the call remains usable if STT/microphone fails */}
          <div className="manual-input-container">
              <p className="text-muted">
                {recordingError || permissionDenied
                  ? (recordingError || 'Microphone unavailable. You can type your response:')
                  : 'Text fallback (use this if microphone/STT is unavailable):'}
              </p>
              <input
                type="text"
                className="input-text"
                placeholder="Type your answer here..."
                value={manualInput}
                onChange={onManualInputChange}
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    onManualInputSubmit();
                  }
                }}
                disabled={isProcessing}
              />
              <button
                className="btn btn-primary"
                onClick={onManualInputSubmit}
                disabled={isProcessing || !manualInput.trim()}
              >
                Send
              </button>
          </div>

          <button className="btn btn-danger btn-lg" onClick={onEndCall} disabled={isProcessing}>
            📴 End Call
          </button>
        </>
      )}

      {isProcessing && (
        <div className="processing-indicator">
          <span className="spinner"></span> Processing...
        </div>
      )}
    </div>
  );
}

export default CallControls;
