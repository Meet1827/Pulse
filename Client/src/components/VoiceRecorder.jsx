import React, { useState, useRef } from 'react';
import api from '../utils/api';
import toast from 'react-hot-toast';

export default function VoiceRecorder({ onVoiceSent }) {
  const [recording,  setRecording]  = useState(false);
  const [uploading,  setUploading]  = useState(false);
  const recorderRef = useRef(null);
  const chunksRef   = useRef([]);

  const startRecording = async (e) => {
    e.preventDefault();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      recorderRef.current = recorder;
      chunksRef.current   = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach(t => t.stop());
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        if (blob.size < 500) { toast.error('Recording too short'); return; }

        setUploading(true);
        try {
          const form = new FormData();
          form.append('audio', blob, 'voice.webm');
          const res = await api.post('/upload/voice', form, {
            headers: { 'Content-Type': 'multipart/form-data' }
          });
          onVoiceSent(res.data.audioUrl);
        } catch {
          toast.error('Failed to send voice message');
        } finally {
          setUploading(false);
        }
      };

      recorder.start();
      setRecording(true);
      toast('🎤 Recording… release to send', { duration: 99999, id: 'rec' });
    } catch {
      toast.error('Microphone access denied');
    }
  };

  const stopRecording = (e) => {
    e.preventDefault();
    toast.dismiss('rec');
    if (recorderRef.current?.state === 'recording') {
      recorderRef.current.stop();
    }
    setRecording(false);
  };

  return (
    <button
      className={`voice-btn ${recording ? 'recording' : ''} ${uploading ? 'uploading' : ''}`}
      onMouseDown={startRecording}
      onMouseUp={stopRecording}
      onTouchStart={startRecording}
      onTouchEnd={stopRecording}
      onMouseLeave={e => { if (recording) stopRecording(e); }}
      disabled={uploading}
      title={recording ? 'Release to send' : 'Hold to record voice message'}
    >
      {uploading ? '⏳' : recording ? '🔴' : '🎤'}
    </button>
  );
}
