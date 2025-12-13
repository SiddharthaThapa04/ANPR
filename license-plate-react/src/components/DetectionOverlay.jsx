// src/components/DetectionOverlay.jsx
import { useEffect, useState } from "react";

export default function DetectionOverlay({ detections, videoRef }) {
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });

  // Update dimensions when video resizes
  useEffect(() => {
    const updateDimensions = () => {
      if (videoRef?.current) {
        const rect = videoRef.current.getBoundingClientRect();
        setDimensions({ width: rect.width, height: rect.height });
      }
    };

    updateDimensions();

    // Update on resize
    window.addEventListener("resize", updateDimensions);

    // Also observe the video element for size changes
    const observer = new ResizeObserver(updateDimensions);
    if (videoRef?.current) {
      observer.observe(videoRef.current);
    }

    return () => {
      window.removeEventListener("resize", updateDimensions);
      observer.disconnect();
    };
  }, [videoRef]);

  if (!detections?.length || dimensions.width === 0) return null;

  const video = videoRef?.current;
  if (!video) return null;

  const videoWidth = video.videoWidth || 640;
  const videoHeight = video.videoHeight || 480;

  return (
    <svg
      className="absolute inset-0 pointer-events-none"
      width={dimensions.width}
      height={dimensions.height}
      viewBox={`0 0 ${dimensions.width} ${dimensions.height}`}
    >
      {detections.map((det, index) => {
        // Use normalized bbox (0-1 range) if available, otherwise use absolute
        const bbox = det.bbox_normalized || det.bbox;
        if (!bbox || bbox.length !== 4) return null;

        let x1, y1, x2, y2;

        if (det.bbox_normalized) {
          // Normalized coordinates (0-1)
          x1 = bbox[0] * dimensions.width;
          y1 = bbox[1] * dimensions.height;
          x2 = bbox[2] * dimensions.width;
          y2 = bbox[3] * dimensions.height;
        } else {
          // Absolute coordinates - scale to display size
          const scaleX = dimensions.width / videoWidth;
          const scaleY = dimensions.height / videoHeight;
          x1 = bbox[0] * scaleX;
          y1 = bbox[1] * scaleY;
          x2 = bbox[2] * scaleX;
          y2 = bbox[3] * scaleY;
        }

        const width = x2 - x1;
        const height = y2 - y1;

        const isInCooldown = det.in_cooldown;
        const isNew = det.is_new;
        const confidence = det.confidence
          ? (det.confidence * 100).toFixed(0)
          : null;

        // Color scheme: green for new, yellow for cooldown, blue for unknown
        const strokeColor = isInCooldown
          ? "#facc15" // yellow
          : isNew
          ? "#22c55e" // green
          : "#3b82f6"; // blue

        const fillColor = isInCooldown
          ? "rgba(250, 204, 21, 0.9)"
          : isNew
          ? "rgba(34, 197, 94, 0.9)"
          : "rgba(59, 130, 246, 0.9)";

        const textColor = isInCooldown ? "#000" : "#fff";

        // Calculate label width based on text
        const labelText = `${det.plate}${confidence ? ` ${confidence}%` : ""}${
          isInCooldown ? " [CD]" : ""
        }`;
        const labelWidth = Math.max(labelText.length * 8, 80);

        return (
          <g key={`${det.plate}-${index}`}>
            {/* Bounding box */}
            <rect
              x={x1}
              y={y1}
              width={width}
              height={height}
              fill="none"
              stroke={strokeColor}
              strokeWidth={isInCooldown ? 1.5 : 2.5}
              strokeDasharray={isInCooldown ? "6 3" : "none"}
              rx={4}
            />

            {/* Corner accents for new detections */}
            {isNew && (
              <>
                <path
                  d={`M${x1} ${y1 + 10} L${x1} ${y1} L${x1 + 10} ${y1}`}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth={3}
                />
                <path
                  d={`M${x2 - 10} ${y1} L${x2} ${y1} L${x2} ${y1 + 10}`}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth={3}
                />
                <path
                  d={`M${x1} ${y2 - 10} L${x1} ${y2} L${x1 + 10} ${y2}`}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth={3}
                />
                <path
                  d={`M${x2 - 10} ${y2} L${x2} ${y2} L${x2} ${y2 - 10}`}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth={3}
                />
              </>
            )}

            {/* Label background */}
            <rect
              x={x1}
              y={Math.max(0, y1 - 26)}
              width={labelWidth}
              height={24}
              fill={fillColor}
              rx={4}
            />

            {/* Plate text */}
            <text
              x={x1 + 6}
              y={Math.max(16, y1 - 8)}
              fill={textColor}
              fontSize={13}
              fontWeight="600"
              fontFamily="ui-monospace, monospace"
            >
              {det.plate}
              {confidence && (
                <tspan fill={textColor} opacity={0.8}>
                  {" "}
                  {confidence}%
                </tspan>
              )}
              {isInCooldown && (
                <tspan fill={textColor} opacity={0.7}>
                  {" "}
                  [CD]
                </tspan>
              )}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
