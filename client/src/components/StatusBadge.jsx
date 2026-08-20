import React from 'react';

export function StatusBadge({ connected, aiStatus = 'idle', statusMessage = '' }) {
  const getStatusIcon = () => {
    switch (aiStatus) {
      case 'listening':
        return '👂';
      case 'thinking':
        return '🤔';
      case 'speaking':
        return '🗣️';
      default:
        return '✓';
    }
  };

  const getStatusLabel = () => {
    switch (aiStatus) {
      case 'listening':
        return 'Listening';
      case 'thinking':
        return 'Thinking';
      case 'speaking':
        return 'Speaking';
      default:
        return 'Idle';
    }
  };

  return (
    <div className="status-badge">
      <div className="status-row">
        <div className="status-item">
          <span className={`connection-dot ${connected ? 'connected' : 'disconnected'}`}></span>
          <span>{connected ? 'Connected' : 'Disconnected'}</span>
        </div>
        <div className="status-item">
          <span className="ai-status-icon">{getStatusIcon()}</span>
          <span>{getStatusLabel()}</span>
        </div>
      </div>
      {statusMessage && <div className="status-message">{statusMessage}</div>}
    </div>
  );
}

export default StatusBadge;
