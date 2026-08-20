import { useState, useCallback, useEffect, useRef } from 'react';

export function useWebSocket(serverUrl = 'ws://localhost:5000') {
  const [connected, setConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState(null);
  
  const wsRef = useRef(null);
  const messageHandlersRef = useRef({});
  const reconnectTimeoutRef = useRef(null);
  const reconnectAttemptsRef = useRef(0);

  const send = useCallback((type, data = {}) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      const message = { type, ...data };
      wsRef.current.send(JSON.stringify(message));
    } else {
      console.warn('[WS] Cannot send: WebSocket not connected');
      setError('WebSocket not connected');
    }
  }, []);

  const on = useCallback((type, handler) => {
    if (!messageHandlersRef.current[type]) {
      messageHandlersRef.current[type] = [];
    }
    messageHandlersRef.current[type].push(handler);

    // Return unsubscribe function
    return () => {
      messageHandlersRef.current[type] = messageHandlersRef.current[type].filter(
        (h) => h !== handler
      );
    };
  }, []);

  const connect = useCallback(() => {
    if (wsRef.current && wsRef.current.readyState !== WebSocket.CLOSED) {
      return; // Already connecting or connected
    }

    setIsConnecting(true);
    setError(null);

    try {
      const ws = new WebSocket(serverUrl);

      ws.onopen = () => {
        console.log('[WS] Connected');
        setConnected(true);
        setIsConnecting(false);
        setError(null);
        reconnectAttemptsRef.current = 0;
      };

      ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          const { type, ...data } = message;

          if (messageHandlersRef.current[type]) {
            messageHandlersRef.current[type].forEach((handler) => {
              try {
                handler(data);
              } catch (e) {
                console.error(`Error in ${type} handler:`, e);
              }
            });
          }
        } catch (e) {
          console.error('[WS] Failed to parse message:', e);
        }
      };

      ws.onerror = (event) => {
        console.error('[WS] Error:', event);
        setError('WebSocket error occurred');
      };

      ws.onclose = () => {
        console.log('[WS] Disconnected');
        setConnected(false);
        setIsConnecting(false);

        // Attempt reconnection with exponential backoff
        reconnectAttemptsRef.current += 1;
        const delay = Math.min(1000 * Math.pow(2, reconnectAttemptsRef.current), 30000);

        if (reconnectAttemptsRef.current < 5) {
          reconnectTimeoutRef.current = setTimeout(() => {
            console.log(`[WS] Reconnecting (attempt ${reconnectAttemptsRef.current})...`);
            connect();
          }, delay);
        } else {
          setError('Connection lost. Please refresh the page.');
        }
      };

      wsRef.current = ws;
    } catch (e) {
      console.error('[WS] Connection error:', e);
      setError('Failed to connect to server');
      setIsConnecting(false);
    }
  }, [serverUrl]);

  const disconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
    }

    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }

    setConnected(false);
    setIsConnecting(false);
  }, []);

  // Auto-connect on mount
  useEffect(() => {
    connect();

    return () => {
      disconnect();
    };
  }, [connect, disconnect]);

  return {
    connected,
    isConnecting,
    error,
    send,
    on,
    connect,
    disconnect,
  };
}

export default useWebSocket;
