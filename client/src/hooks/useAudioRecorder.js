import { useState, useRef, useCallback } from 'react';

export function useAudioRecorder() {
  const [isRecording, setIsRecording] = useState(false);
  const [recordingError, setRecordingError] = useState(null);
  const [permissionDenied, setPermissionDenied] = useState(false);
  
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const streamRef = useRef(null);

  const startRecording = useCallback(async () => {
    try {
      setRecordingError(null);
      setPermissionDenied(false);

      // Request microphone access
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      streamRef.current = stream;
      audioChunksRef.current = [];

      // Select supported MIME type
      let mimeType = 'audio/webm;codecs=opus';
      if (!MediaRecorder.isTypeSupported(mimeType)) {
        mimeType = 'audio/webm';
        if (!MediaRecorder.isTypeSupported(mimeType)) {
          mimeType = ''; // Will use browser default
        }
      }

      // Create MediaRecorder with supported MIME type
      const mediaRecorder = new MediaRecorder(stream, 
        mimeType ? { mimeType } : {}
      );
      
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onerror = (event) => {
        console.error('MediaRecorder error:', event.error);
        setRecordingError('Recording error: ' + event.error);
        setIsRecording(false);
      };

      // Store actual MIME type for later blob creation
      mediaRecorder.actualMimeType = mediaRecorder.mimeType || 'audio/webm';
      mediaRecorderRef.current = mediaRecorder;
      mediaRecorder.start();
      setIsRecording(true);
    } catch (error) {
      console.error('Error accessing microphone:', error);
      
      if (error.name === 'NotAllowedError') {
        setPermissionDenied(true);
        setRecordingError('Microphone permission denied. You can type answers instead.');
      } else if (error.name === 'NotFoundError') {
        setRecordingError('No microphone found on this device.');
      } else {
        setRecordingError('Error accessing microphone: ' + error.message);
      }
      
      setIsRecording(false);
    }
  }, []);

  const stopRecording = useCallback(
    () =>
      new Promise((resolve, reject) => {
        if (!mediaRecorderRef.current || !isRecording) {
          reject(new Error('No active recording'));
          return;
        }

        const mediaRecorder = mediaRecorderRef.current;

        mediaRecorder.onstop = () => {
          // Stop all audio tracks
          if (streamRef.current) {
            streamRef.current.getTracks().forEach((track) => track.stop());
          }

          // Create blob with actual MIME type
          const mimeType = mediaRecorderRef.current.actualMimeType || mediaRecorderRef.current.mimeType || 'audio/webm';
          const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });

          // Convert to base64
          const reader = new FileReader();
          reader.onload = () => {
            const base64Audio = reader.result.split(',')[1];
            setIsRecording(false);
            resolve({ base64Audio, mimeType });
          };
          reader.onerror = () => {
            setIsRecording(false);
            reject(new Error('Failed to read audio blob'));
          };
          reader.readAsDataURL(audioBlob);
        };

        mediaRecorder.stop();
      }),
    [isRecording]
  );

  const cancelRecording = useCallback(() => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
      setIsRecording(false);
      audioChunksRef.current = [];
    }
  }, [isRecording]);

  return {
    isRecording,
    recordingError,
    permissionDenied,
    startRecording,
    stopRecording,
    cancelRecording,
  };
}

export default useAudioRecorder;
