import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  analyzeTextTelemetry,
  analyzeVideoFrameMetrics,
  countFillerWords,
  type TrackedFillerWord,
} from '@/domains/studio/engine/telemetryAnalyzer';
import type { PresentationTelemetry } from '@/domains/interview/types/interview.types';

export interface UsePresentationTelemetryParams {
  text: string;
  durationSeconds: number;
  micActive: boolean;
  isLowBandwidth: boolean;
}

export interface UsePresentationTelemetryResult {
  telemetry: PresentationTelemetry;
  fillerBreakdown: Record<TrackedFillerWord, number>;
  cameraSupported: boolean;
  cameraActive: boolean;
  cameraError: string | null;
  toggleCamera: () => Promise<void>;
  disableCamera: () => void;
}

export function usePresentationTelemetry({
  text,
  durationSeconds,
  micActive,
  isLowBandwidth,
}: UsePresentationTelemetryParams): UsePresentationTelemetryResult {
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [lightingStatus, setLightingStatus] = useState<'good' | 'dim' | 'off'>('off');
  const [framingStatus, setFramingStatus] = useState<'centered' | 'off-center' | 'off'>('off');

  const streamRef = useRef<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const intervalRef = useRef<number | null>(null);

  const cameraSupported =
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function');

  const stopCameraResources = useCallback(() => {
    if (intervalRef.current !== null && typeof window !== 'undefined') {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // Ignore track stop errors.
        }
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      try {
        videoRef.current.srcObject = null;
      } catch {
        // Ignore cleanup errors.
      }
      videoRef.current = null;
    }
    canvasRef.current = null;
    setCameraActive(false);
    setLightingStatus('off');
    setFramingStatus('off');
  }, []);

  // Automatically release camera tracks when Data-Saver / low-bandwidth activates or on unmount
  useEffect(() => {
    if (isLowBandwidth && cameraActive) {
      stopCameraResources();
    }
  }, [isLowBandwidth, cameraActive, stopCameraResources]);

  useEffect(() => {
    return () => {
      stopCameraResources();
    };
  }, [stopCameraResources]);

  const sampleCurrentFrame = useCallback(() => {
    const video = videoRef.current;
    if (!video || video.readyState < 2) {
      return;
    }
    if (typeof document === 'undefined') {
      return;
    }
    if (!canvasRef.current) {
      canvasRef.current = document.createElement('canvas');
      canvasRef.current.width = 64;
      canvasRef.current.height = 48;
    }
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) {
      return;
    }
    try {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const metrics = analyzeVideoFrameMetrics(frame.data, canvas.width, canvas.height);
      setLightingStatus(metrics.lightingStatus);
      setFramingStatus(metrics.framingStatus);
    } catch {
      // Ignore transient canvas read errors in sandboxed frames.
    }
  }, []);

  const toggleCamera = useCallback(async () => {
    if (cameraActive) {
      stopCameraResources();
      setCameraError(null);
      return;
    }

    if (isLowBandwidth) {
      setCameraError('Camera is paused while Data-Saver Mode is active.');
      return;
    }

    if (!cameraSupported) {
      setCameraError('Camera access is unavailable in this browser; verbal telemetry continues.');
      return;
    }

    try {
      setCameraError(null);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 160, height: 120, facingMode: 'user' },
        audio: false,
      });

      streamRef.current = stream;
      setCameraActive(true);
      setLightingStatus('good');
      setFramingStatus('centered');

      if (typeof document !== 'undefined') {
        try {
          const video = document.createElement('video');
          video.muted = true;
          video.playsInline = true;
          video.srcObject = stream;
          videoRef.current = video;
          const playResult = video.play?.();
          if (playResult && typeof playResult.catch === 'function') {
            void playResult.catch(() => undefined);
          }
        } catch {
          // Offscreen preview attachment is optional if DOM rejects mock MediaStream.
        }
      }

      if (typeof window !== 'undefined') {
        intervalRef.current = window.setInterval(sampleCurrentFrame, 1500);
      }
    } catch (err) {
      stopCameraResources();
      const message =
        err instanceof Error && err.name === 'NotAllowedError'
          ? 'Camera permission denied; verbal telemetry continues without video.'
          : 'Could not initialize camera; verbal telemetry continues without video.';
      setCameraError(message);
    }
  }, [cameraActive, cameraSupported, isLowBandwidth, sampleCurrentFrame, stopCameraResources]);

  const fillerAnalysis = useMemo(() => countFillerWords(text), [text]);

  const telemetry = useMemo<PresentationTelemetry>(
    () =>
      analyzeTextTelemetry({
        text,
        durationSeconds,
        micActive,
        cameraEnabled: cameraActive && !isLowBandwidth,
        lightingStatus,
        framingStatus,
      }),
    [text, durationSeconds, micActive, cameraActive, isLowBandwidth, lightingStatus, framingStatus]
  );

  return {
    telemetry,
    fillerBreakdown: fillerAnalysis.breakdown,
    cameraSupported,
    cameraActive,
    cameraError,
    toggleCamera,
    disableCamera: stopCameraResources,
  };
}
