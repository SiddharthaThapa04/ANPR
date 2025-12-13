import { useEffect, useRef, useState } from "react";
import { Camera, CameraOff, ScanLine, Loader2 } from "lucide-react";
import { DetectionAPI } from "../api/client";
import { useHistory } from "../context/HistoryContext";

export default function CameraScanner({ onResult }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState(null);

  const { addEntry } = useHistory();

  // Start camera on mount
  useEffect(() => {
    let stream;
    async function startCamera() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
          audio: false,
        });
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

    if (isStreaming) {
      startCamera();
    }

    return () => {
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [isStreaming]);

  const handleToggleCamera = () => {
    setIsStreaming((prev) => !prev);
  };

  const handleCapture = async () => {
    if (!videoRef.current || !canvasRef.current) return;
    if (isAnalyzing) return;

    setIsAnalyzing(true);
    setError(null);

    try {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext("2d");

      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      const blob = await new Promise((resolve, reject) => {
        canvas.toBlob(
          (b) => {
            if (!b) reject(new Error("Could not create image blob"));
            else resolve(b);
          },
          "image/jpeg",
          0.9
        );
      });

      const detections = await DetectionAPI.analyzeImage(blob);

      if (Array.isArray(detections) && detections.length > 0) {
        detections.forEach((det) => addEntry(det));
        if (onResult) onResult(detections[0]);
      } else if (detections && !Array.isArray(detections)) {
        addEntry(detections);
        if (onResult) onResult(detections);
      }
    } catch (err) {
      console.error("Analyze error:", err);
      setError("Failed to analyze frame");
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-lg font-semibold text-zinc-100">Live Camera</h2>
          <p className="text-sm text-zinc-500">Point at a licence plate and capture</p>
        </div>
        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold ${
          isStreaming
            ? 'bg-green-500/15 text-green-400'
            : 'bg-zinc-800 text-zinc-500'
        }`}>
          <span className={`w-2 h-2 rounded-full ${isStreaming ? 'bg-green-400 animate-pulse' : 'bg-zinc-600'}`} />
          {isStreaming ? "Live" : "Off"}
        </div>
      </div>

      {/* Video Container */}
      <div className="relative rounded-xl overflow-hidden bg-zinc-900 aspect-video mb-4">
        <video
          ref={videoRef}
          className="w-full h-full object-cover"
          playsInline
          muted
        />

        {!isStreaming && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-900">
            <div className="w-16 h-16 rounded-full bg-zinc-800 flex items-center justify-center mb-3">
              <CameraOff size={28} className="text-zinc-600" />
            </div>
            <p className="text-zinc-500 text-sm">Camera is off</p>
          </div>
        )}

        {/* Scanning overlay */}
        {isAnalyzing && (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
            <div className="flex flex-col items-center">
              <Loader2 size={32} className="text-[var(--accent)] animate-spin mb-2" />
              <p className="text-white text-sm font-medium">Analyzing...</p>
            </div>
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
      </div>

      <canvas ref={canvasRef} style={{ display: "none" }} />

      {error && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-red-500/10 text-red-400 text-sm mb-4">
          <span className="w-2 h-2 rounded-full bg-red-400" />
          {error}
        </div>
      )}

      <div className="flex gap-3">
        <button
          className="btn-primary flex-1 flex items-center justify-center gap-2"
          onClick={handleCapture}
          disabled={!isStreaming || isAnalyzing}
        >
          {isAnalyzing ? (
            <>
              <Loader2 size={18} className="animate-spin" />
              Analyzing...
            </>
          ) : (
            <>
              <ScanLine size={18} />
              Capture & Analyze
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
      </div>
    </div>
  );
}
