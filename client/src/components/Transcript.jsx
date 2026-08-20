import React, { useEffect, useRef } from 'react';

export function Transcript({ messages = [] }) {
  const scrollEndRef = useRef(null);

  useEffect(() => {
    // Auto-scroll to bottom when new messages arrive
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (messages.length === 0) {
    return (
      <div className="transcript">
        <div className="transcript-empty">
          <p>👂 Waiting for conversation to start...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="transcript">
      <div className="transcript-messages">
        {messages.map((msg, idx) => (
          <div key={idx} className={`message message-${msg.speaker}`}>
            <div className="message-header">
              <span className="speaker-badge">{msg.speaker === 'ai' ? '🤖 AI' : '👤 You'}</span>
              {msg.timestamp && (
                <span className="message-time">
                  {new Date(msg.timestamp).toLocaleTimeString()}
                </span>
              )}
            </div>
            <div className="message-content">{msg.text}</div>
          </div>
        ))}
        <div ref={scrollEndRef} />
      </div>
    </div>
  );
}

export default Transcript;
