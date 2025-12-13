// src/components/RealtimeCameraScanner.jsx
import { useEffect, useRef, useState, useCallback } from "react";
import {
  Camera,
  CameraOff,
  Loader2,
  Wifi,
  WifiOff,
  Settings,
  Radio,
} from "lucide-react";
import { useWebSocket, ConnectionState } from "../hooks/useWebSocket";
import { useHistory } from "../context/HistoryContext";
import DetectionOverlay from "./DetectionOverlay";

const FRAME_INTERVAL_MS = 500; // 2 FPS

export default function RealtimeCameraScanner({ onResult }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const frameIntervalRef = useRef(null);
  const streamRef = useRef(null);

  const [isStreaming, setIsStreaming] = useState(false);
  const [isRealtime, setIsRealtime] = useState(false);
  const [error, setError] = useState(null);
  const [currentDetections, setCurrentDetections] = useState([]);
  const [cooldownSeconds, setCooldownSeconds] = useState(30);
  const [saveToDb, setSaveToDb] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [frameCount, setFrameCount] = useState(0);

  const { addEntry } = useHistory();

  // Handle detection results from WebSocket
  const handleDetection = useCallback(
    (data) => {
      const { plates, new_detections, timestamp } = data;

      // Update overlay with all detected plates (including cooldown ones)
      setCurrentDetections(plates || []);

      // Add only new detections to history
      if (new_detections?.length > 0) {
        new_detections.forEach((det) => {
          if (det.is_new) {
            addEntry({
              plate: det.plate,
              confidence: det.confidence,
              source: "realtime",
              timestamp: timestamp,
              id: det.db_id,
            });
            if (onResult) onResult(det);
          }
        });
      }
    },
    [addEntry, onResult]
  );

  const handleError = useCallback((message) => {
    setError(message);
    console.error("WebSocket error:", message);
  }, []);

  const { connect, disconnect, sendFrame, connectionState, isConnected } =
    useWebSocket({
      cooldownSeconds,
      saveToDb,
      onDetection: handleDetection,
      onError: handleError,
    });

  // Start camera stream
  useEffect(() => {
    async function startCamera() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: "environment",
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setIsStreaming(true);
        setError(null);
      } catch (err) {
        console.error("Camera error:", err);
        setError("Could not access camera");
        setIsStreaming(false);
      }
    }

    if (isStreaming && !streamRef.current) {
      startCamera();
    }

    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [isStreaming]);

  // Continuous frame capture when realtime mode is active
  useEffect(() => {
    if (!isRealtime || !isConnected || !isStreaming) {
      if (frameIntervalRef.current) {
        clearInterval(frameIntervalRef.current);
        frameIntervalRef.current = null;
      }
      return;
    }

    const captureAndSendFrame = () => {
      if (!videoRef.current || !canvasRef.current) return;

      const video = videoRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext("2d");

      // Set canvas size to video dimensions
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;

      // Draw current frame
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      // Convert to base64 JPEG (quality 0.8 for balance of quality/size)
      const base64Data = canvas.toDataURL("image/jpeg", 0.8);

      // Send to WebSocket
      sendFrame(base64Data);
      setFrameCount((prev) => prev + 1);
    };

    // Start frame capture interval
    frameIntervalRef.current = setInterval(
      captureAndSendFrame,
      FRAME_INTERVAL_MS
    );

    return () => {
      if (frameIntervalRef.current) {
        clearInterval(frameIntervalRef.current);
      }
    };
  }, [isRealtime, isConnected, isStreaming, sendFrame]);

  // Handle toggle realtime mode
  const handleToggleRealtime = () => {
    if (isRealtime) {
      // Stop realtime
      setIsRealtime(false);
      disconnect();
      setCurrentDetections([]);
      setFrameCount(0);
    } else {
      // Start realtime
      setIsRealtime(true);
      setError(null);
      connect();
    }
  };

  const handleToggleCamera = () => {
    if (isStreaming) {
      setIsStreaming(false);
      setIsRealtime(false);
      disconnect();
      setCurrentDetections([]);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    } else {
      setIsStreaming(true);
    }
  };

  const getConnectionStatus = () => {
    switch (connectionState) {
      case ConnectionState.CONNECTED:
        return { text: "Live", color: "green", bg: "bg-green-500/15" };
      case ConnectionState.CONNECTING:
        return { text: "Connecting...", color: "yellow", bg: "bg-yellow-500/15" };
      case ConnectionState.ERROR:
        return { text: "Error", color: "red", bg: "bg-red-500/15" };
      default:
        return { text: "Disconnected", color: "zinc", bg: "bg-zinc-800" };
    }
  };

  const status = getConnectionStatus();

  return (
    <div className="card">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-lg font-semibold text-zinc-100">
            Real-Time Scanner
          </h2>
          <p className="text-sm text-zinc-500">Continuous plate detection</p>
        </div>
        <div className="flex items-center gap-2">
          {isRealtime && (
            <span className="text-xs text-zinc-500">#{frameCount}</span>
          )}
          <div
            className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold ${status.bg} text-${status.color}-400`}
          >
            <span
              className={`w-2 h-2 rounded-full bg-${status.color}-400 ${
                isRealtime && isConnected ? "animate-pulse" : ""
              }`}
            />
            {status.text}
          </div>
        </div>
      </div>

      {/* Video Container with Overlay */}
      <div className="relative rounded-xl overflow-hidden bg-zinc-900 aspect-video mb-4">
        <video
          ref={videoRef}
          className="w-full h-full object-cover"
          playsInline
          muted
        />

        {/* Detection Overlay */}
        {isStreaming && currentDetections.length > 0 && (
          <DetectionOverlay detections={currentDetections} videoRef={videoRef} />
        )}

        {!isStreaming && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-900">
            <div className="w-16 h-16 rounded-full bg-zinc-800 flex items-center justify-center mb-3">
              <CameraOff size={28} className="text-zinc-600" />
            </div>
            <p className="text-zinc-500 text-sm">Camera is off</p>
          </div>
        )}

        {/* Corner markers */}
        {isStreaming && (
          <>
            <div className="absolute top-4 left-4 w-8 h-8 border-l-2 border-t-2 border-[var(--accent)] rounded-tl-lg" />
            <div className="absolute top-4 right-4 w-8 h-8 border-r-2 border-t-2 border-[var(--accent)] rounded-tr-lg" />
            <div className="absolute bottom-4 left-4 w-8 h-8 border-l-2 border-b-2 border-[var(--accent)] rounded-bl-lg" />
            <div className="absolute bottom-4 right-4 w-8 h-8 border-r-2 border-b-2 border-[var(--accent)] rounded-br-lg" />
          </>
        )}

        {/* Processing indicator */}
        {isRealtime && isConnected && (
          <div className="absolute top-2 left-2 flex items-center gap-2 px-2 py-1 rounded-md bg-black/60 text-white text-xs">
            <Radio size={12} className="text-red-500 animate-pulse" />
            Scanning
          </div>
        )}
      </div>

      <canvas ref={canvasRef} style={{ display: "none" }} />

      {/* Error display */}
      {error && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-red-500/10 text-red-400 text-sm mb-4">
          <span className="w-2 h-2 rounded-full bg-red-400" />
          {error}
        </div>
      )}

      {/* Settings Panel */}
      {showSettings && (
        <div className="mb-4 p-4 rounded-xl bg-zinc-800/50 space-y-4">
          <div className="flex items-center justify-between">
            <label className="text-sm text-zinc-300">Cooldown (seconds)</label>
            <input
              type="number"
              value={cooldownSeconds}
              onChange={(e) =>
                setCooldownSeconds(parseInt(e.target.value) || 30)
              }
              className="w-20 px-2 py-1 rounded bg-zinc-700 text-zinc-200 text-sm border border-zinc-600 focus:border-[var(--accent)] focus:outline-none"
              min="5"
              max="300"
              disabled={isRealtime}
            />
          </div>
          <div className="flex items-center justify-between">
            <label className="text-sm text-zinc-300">Save to Database</label>
            <button
              onClick={() => !isRealtime && setSaveToDb(!saveToDb)}
              disabled={isRealtime}
              className={`w-12 h-6 rounded-full transition-colors ${
                saveToDb ? "bg-green-500" : "bg-zinc-600"
              } ${isRealtime ? "opacity-50 cursor-not-allowed" : ""}`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white shadow transform transition-transform ${
                  saveToDb ? "translate-x-6" : "translate-x-0.5"
                }`}
              />
            </button>
          </div>
          <p className="text-xs text-zinc-500">
            Settings can only be changed when not scanning
          </p>
        </div>
      )}

      {/* Controls */}
      <div className="flex gap-3">
        <button
          className={`btn-primary flex-1 flex items-center justify-center gap-2 ${
            isRealtime ? "!bg-red-600 hover:!bg-red-700" : ""
          }`}
          onClick={handleToggleRealtime}
          disabled={!isStreaming}
        >
          {isRealtime ? (
            <>
              <WifiOff size={18} />
              Stop Scanning
            </>
          ) : connectionState === ConnectionState.CONNECTING ? (
            <>
              <Loader2 size={18} className="animate-spin" />
              Connecting...
            </>
          ) : (
            <>
              <Wifi size={18} />
              Start Scanning
            </>
          )}
        </button>

        <button
          className="btn-secondary flex items-center gap-2"
          onClick={handleToggleCamera}
        >
          {isStreaming ? (
            <>
              <CameraOff size={18} />
              Stop
            </>
          ) : (
            <>
              <Camera size={18} />
              Start
            </>
          )}
        </button>

        <button
          className={`btn-secondary p-3 ${showSettings ? "!bg-zinc-600" : ""}`}
          onClick={() => setShowSettings(!showSettings)}
          title="Settings"
        >
          <Settings size={18} />
        </button>
      </div>

      {/* Stats */}
      {isRealtime && (
        <div className="mt-4 grid grid-cols-3 gap-3 text-center">
          <div className="p-2 rounded-lg bg-zinc-800/50">
            <p className="text-xs text-zinc-500">Plates</p>
            <p className="text-lg font-bold text-zinc-200">
              {currentDetections.length}
            </p>
          </div>
          <div className="p-2 rounded-lg bg-zinc-800/50">
            <p className="text-xs text-zinc-500">Cooldown</p>
            <p className="text-lg font-bold text-zinc-200">{cooldownSeconds}s</p>
          </div>
          <div className="p-2 rounded-lg bg-zinc-800/50">
            <p className="text-xs text-zinc-500">FPS</p>
            <p className="text-lg font-bold text-zinc-200">
              {1000 / FRAME_INTERVAL_MS}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
