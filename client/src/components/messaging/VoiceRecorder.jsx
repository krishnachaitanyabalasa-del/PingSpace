import { useEffect, useRef, useState } from 'react';
import { Mic, Square, Trash2 } from 'lucide-react';
import { formatRecordingTime } from '@/utils/mediaValidation';

const CANDIDATE_AUDIO_TYPES = [
  { mime: 'audio/webm;codecs=opus', ext: 'webm' },
  { mime: 'audio/webm', ext: 'webm' },
  { mime: 'audio/ogg;codecs=opus', ext: 'ogg' },
  { mime: 'audio/mp4', ext: 'm4a' },
];

const pickSupportedAudioFormat = () => {
  if (typeof MediaRecorder === 'undefined') return null;
  for (const candidate of CANDIDATE_AUDIO_TYPES) {
    if (typeof MediaRecorder.isTypeSupported !== 'function' || MediaRecorder.isTypeSupported(candidate.mime)) {
      return candidate;
    }
  }
  return { mime: 'audio/webm', ext: 'webm' };
};

const VoiceRecorder = ({ disabled = false, onRecorded, onError, onRecordingStateChange }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const recorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const cancelledRef = useRef(false);

  const cleanupMedia = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    recorderRef.current = null;
    chunksRef.current = [];
  };

  useEffect(
    () => () => {
      cancelledRef.current = true;
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        try {
          recorderRef.current.stop();
        } catch {
          // Ignore unmount stop errors
        }
      }
      cleanupMedia();
    },
    []
  );

  const startRecording = async () => {
    if (disabled || isRecording) return;

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      onError?.('Voice recording is not supported in this browser.');
      return;
    }

    const format = pickSupportedAudioFormat();
    if (!format) {
      onError?.('No supported audio recording codec is available.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      cancelledRef.current = false;

      const recorder = new MediaRecorder(stream, { mimeType: format.mime });
      recorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onerror = () => {
        cleanupMedia();
        setIsRecording(false);
        onRecordingStateChange?.(false);
        onError?.('Audio recording encountered an error.');
      };

      recorder.onstop = () => {
        const wasCancelled = cancelledRef.current;
        const chunks = [...chunksRef.current];
        const actualMime = recorder.mimeType || format.mime;
        cleanupMedia();
        setIsRecording(false);
        onRecordingStateChange?.(false);

        if (wasCancelled || chunks.length === 0) return;

        const blob = new Blob(chunks, { type: actualMime });
        if (blob.size === 0) {
          onError?.('Recorded voice note was empty.');
          return;
        }

        const file = new File([blob], `voice-note-${Date.now()}.${format.ext}`, {
          type: actualMime,
        });
        onRecorded?.(file);
      };

      recorder.start(250);
      setElapsedSeconds(0);
      setIsRecording(true);
      onRecordingStateChange?.(true);

      timerRef.current = setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      cleanupMedia();
      setIsRecording(false);
      onRecordingStateChange?.(false);
      onError?.(
        err?.name === 'NotAllowedError'
          ? 'Microphone permission was denied. Allow microphone access to record voice notes.'
          : 'Unable to access microphone.'
      );
    }
  };

  const stopAndAttach = () => {
    if (!recorderRef.current || recorderRef.current.state === 'inactive') return;
    cancelledRef.current = false;
    recorderRef.current.stop();
  };

  const cancelRecording = () => {
    if (!recorderRef.current) return;
    cancelledRef.current = true;
    if (recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    } else {
      cleanupMedia();
      setIsRecording(false);
      onRecordingStateChange?.(false);
    }
  };

  if (isRecording) {
    return (
      <div className="flex flex-1 items-center justify-between gap-2 rounded-2xl border border-rose-200 bg-rose-50/90 px-3 py-2 sm:gap-3 sm:px-3.5 dark:border-rose-500/30 dark:bg-rose-500/15">
        <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
          <span className="h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-rose-500" />
          <span className="truncate text-xs font-semibold text-rose-700 dark:text-rose-300">
            Recording voice note
          </span>
          <span className="shrink-0 font-mono text-xs font-semibold text-rose-600 tabular-nums dark:text-rose-300">
            {formatRecordingTime(elapsedSeconds)}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={cancelRecording}
            aria-label="Discard voice recording"
            title="Discard recording"
            className="flex h-8 w-8 items-center justify-center rounded-xl text-rose-600 transition hover:bg-rose-100 dark:text-rose-300 dark:hover:bg-rose-500/20"
          >
            <Trash2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={stopAndAttach}
            aria-label="Finish voice recording"
            title="Stop and preview"
            className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-rose-600 px-3 text-xs font-semibold text-white transition hover:bg-rose-700"
          >
            <Square className="h-3 w-3 fill-current" />
            Done
          </button>
        </div>
      </div>
    );
  }

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={startRecording}
      aria-label="Record voice message"
      title="Record voice note"
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-sky-200 bg-sky-50/70 text-slate-500 transition hover:bg-sky-100 hover:text-sky-700 focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 sm:h-11 sm:w-11 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-sky-400"
    >
      <Mic className="h-5 w-5" />
    </button>
  );
};

export default VoiceRecorder;
