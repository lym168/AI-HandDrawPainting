import React, { useRef, useEffect, useState, useCallback } from 'react';
import { BrushType, Template } from '../types';
import { HandLandmarker, FilesetResolver } from "@mediapipe/tasks-vision";
import type { InputMode } from '../App';

interface WebcamDrawingProps {
  isDrawing: boolean;
  brushType: BrushType;
  setBrushType: (type: BrushType) => void;
  brushSize: number;
  inputMode: InputMode;
  activeTemplate: Template | null;
  onCapture: (sketchData: string, photoData: string) => void;
  onClear: () => void;
}

// Virtual Interactive Zones
interface VirtualZone {
  id: string;
  label: string;
  x: number; // percentage 0-100
  y: number; // percentage 0-100
  w: number; // percentage 0-100
  h: number; // percentage 0-100
  color: string;
  action: 'pen' | 'eraser' | 'clear';
}

const ZONES: VirtualZone[] = [
  { id: 'btn-pen', label: '✏️ Pen', x: 5, y: 5, w: 15, h: 10, color: 'bg-blue-600', action: 'pen' },
  { id: 'btn-eraser', label: '🧹 Eraser', x: 80, y: 5, w: 15, h: 10, color: 'bg-pink-600', action: 'eraser' },
  { id: 'btn-clear', label: '🗑️ Clear', x: 42, y: 85, w: 16, h: 10, color: 'bg-red-600', action: 'clear' },
];

const WebcamDrawing: React.FC<WebcamDrawingProps> = ({ 
  isDrawing, 
  brushType, 
  setBrushType,
  brushSize, 
  inputMode,
  activeTemplate,
  onCapture,
  onClear
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  
  // State
  const [isWebcamReady, setIsWebcamReady] = useState(false);
  const [isModelLoaded, setIsModelLoaded] = useState(false);
  const [isCalibrated, setIsCalibrated] = useState(false);
  const [calibrationProgress, setCalibrationProgress] = useState(0);

  // Hand Tracking Refs (Optimization: Avoid State in Loop)
  const handLandmarkerRef = useRef<HandLandmarker | null>(null);
  const requestRef = useRef<number | null>(null);
  const lastVideoTimeRef = useRef<number>(-1);
  
  // Drawing & Interaction Logic
  const lastPointRef = useRef<{x: number, y: number} | null>(null);
  const currentCursorPosRef = useRef<{x: number, y: number}>({x: 0, y: 0});
  
  // Hover/Interaction Timer
  const hoverTimerRef = useRef<number>(0);
  const hoveredZoneRef = useRef<string | null>(null);
  
  // Calibration Refs
  const calibrationFramesRef = useRef(0);
  const REQUIRED_CALIBRATION_FRAMES = 60; // ~1-2 seconds of stability

  // Initialize MediaPipe
  useEffect(() => {
    const loadHandLandmarker = async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
        );
        handLandmarkerRef.current = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
            delegate: "GPU"
          },
          runningMode: "VIDEO",
          numHands: 1
        });
        setIsModelLoaded(true);
      } catch (error) {
        console.error("Error loading hand landmarker:", error);
      }
    };
    loadHandLandmarker();
  }, []);
  
  // Initialize Webcam
  useEffect(() => {
    const startWebcam = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
          video: { 
            width: { ideal: 1280 },
            height: { ideal: 720 },
            facingMode: "user" 
          },
          audio: false 
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.onloadedmetadata = () => {
            setIsWebcamReady(true);
            if (videoRef.current) videoRef.current.play();
          };
        }
      } catch (err) {
        console.error("Error accessing webcam:", err);
        alert("Camera access denied. Please enable camera permissions.");
      }
    };
    startWebcam();
    return () => {
      // eslint-disable-next-line react-hooks/exhaustive-deps
      const stream = videoRef.current?.srcObject as MediaStream;
      stream?.getTracks().forEach(track => track.stop());
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, []);

  // Sync Canvas
  useEffect(() => {
    if (isWebcamReady && videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
      }
    }
  }, [isWebcamReady]);

  // Drawing Function
  const drawStroke = (x: number, y: number, isDown: boolean, type: BrushType) => {
    if (!isDrawing || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;

    // Dynamic Line Width: Eraser is bigger
    ctx.lineWidth = type === BrushType.ERASER ? brushSize * 3 : brushSize;
    
    if (type === BrushType.ERASER) {
      ctx.globalCompositeOperation = 'destination-out';
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = '#000000';
    }

    if (isDown) {
        if (lastPointRef.current) {
            ctx.beginPath();
            ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
            ctx.lineTo(x, y);
            ctx.stroke();
        }
        lastPointRef.current = { x, y };
    } else {
        lastPointRef.current = null;
        ctx.beginPath();
    }
  };

  // Logic to check zone collisions
  const checkZones = (x: number, y: number, canvasW: number, canvasH: number) => {
    // x,y are in px relative to canvas
    const xPct = (x / canvasW) * 100;
    const yPct = (y / canvasH) * 100;

    let matchedZone: VirtualZone | null = null;

    for (const zone of ZONES) {
        if (xPct >= zone.x && xPct <= zone.x + zone.w && 
            yPct >= zone.y && yPct <= zone.y + zone.h) {
            matchedZone = zone;
            break;
        }
    }

    if (matchedZone) {
        if (hoveredZoneRef.current === matchedZone.id) {
            hoverTimerRef.current++;
        } else {
            hoveredZoneRef.current = matchedZone.id;
            hoverTimerRef.current = 0;
        }

        // Trigger after ~40 frames (~0.7s)
        if (hoverTimerRef.current === 40) {
            if (matchedZone.action === 'pen') setBrushType(BrushType.PEN);
            if (matchedZone.action === 'eraser') setBrushType(BrushType.ERASER);
            if (matchedZone.action === 'clear') onClear();
            
            // Visual feedback shake or pop could go here
        }
        
        return true; // Is hovering UI
    } else {
        hoveredZoneRef.current = null;
        hoverTimerRef.current = 0;
        return false;
    }
  };

  // Core Prediction Loop
  const predictWebcam = useCallback(() => {
    // If not in gesture mode, just loop for rendering updates if needed, or stop processing landmarks
    if (inputMode === 'MOUSE') {
       if (cursorRef.current) cursorRef.current.style.display = 'none';
       requestRef.current = requestAnimationFrame(predictWebcam);
       return;
    }

    if (!handLandmarkerRef.current || !videoRef.current || !canvasRef.current) return;
    
    const video = videoRef.current;
    const canvas = canvasRef.current;
    let startTimeMs = performance.now();

    if (lastVideoTimeRef.current !== video.currentTime) {
      lastVideoTimeRef.current = video.currentTime;
      const results = handLandmarkerRef.current.detectForVideo(video, startTimeMs);

      if (results.landmarks && results.landmarks.length > 0) {
        // Hand Detected
        const landmarks = results.landmarks[0];
        
        // CALIBRATION LOGIC
        if (!isCalibrated) {
           calibrationFramesRef.current++;
           setCalibrationProgress(Math.min(100, (calibrationFramesRef.current / REQUIRED_CALIBRATION_FRAMES) * 100));
           
           if (calibrationFramesRef.current > REQUIRED_CALIBRATION_FRAMES) {
               setIsCalibrated(true);
           }
           requestRef.current = requestAnimationFrame(predictWebcam);
           return; // Stop here during calibration
        }

        // NORMAL OPERATION
        const indexTip = landmarks[8];
        const thumbTip = landmarks[4];
        
        // Distance for Pinch
        const distance = Math.sqrt(
            Math.pow(indexTip.x - thumbTip.x, 2) + 
            Math.pow(indexTip.y - thumbTip.y, 2)
        );
        const isPinching = distance < 0.08;

        // Mapping: Index Tip is cursor
        const targetX = indexTip.x * canvas.width;
        const targetY = indexTip.y * canvas.height;

        // Fast Smoothing (Lerp)
        // Current = Prev + (Target - Prev) * Alpha
        // Alpha 0.5 for speed, 0.1 for smoothness
        const alpha = 0.4; 
        const smoothX = currentCursorPosRef.current.x + (targetX - currentCursorPosRef.current.x) * alpha;
        const smoothY = currentCursorPosRef.current.y + (targetY - currentCursorPosRef.current.y) * alpha;
        
        currentCursorPosRef.current = { x: smoothX, y: smoothY };

        // Update DOM Cursor (No React State)
        if (cursorRef.current) {
            cursorRef.current.style.display = 'block';
            // Need to mirror visual position: 100% - x
            const visualX = (1 - (smoothX / canvas.width)) * 100;
            const visualY = (smoothY / canvas.height) * 100;
            cursorRef.current.style.transform = `translate3d(${videoRef.current.offsetWidth * (visualX/100)}px, ${videoRef.current.offsetHeight * (visualY/100)}px, 0)`;
            
            // Visual Feedback
            cursorRef.current.classList.toggle('pinching', isPinching);
            cursorRef.current.classList.toggle('eraser-mode', brushType === BrushType.ERASER);
        }

        // Check UI Zones
        const isHoveringUI = checkZones(smoothX, smoothY, canvas.width, canvas.height);

        // Draw if pinching and not touching UI
        if (!isHoveringUI) {
            drawStroke(smoothX, smoothY, isPinching, brushType);
        } else {
            // Break stroke if moving over UI
            lastPointRef.current = null;
        }

      } else {
        // No hand
        if (cursorRef.current) cursorRef.current.style.display = 'none';
        lastPointRef.current = null;
        
        // Reset Calibration if hand lost during calibration
        if (!isCalibrated) {
            calibrationFramesRef.current = 0;
            setCalibrationProgress(0);
        }
      }
    }
    requestRef.current = requestAnimationFrame(predictWebcam);
  }, [isCalibrated, brushType, brushSize, isDrawing, setBrushType, onClear, inputMode]);

  // Loop Management
  useEffect(() => {
    if (isWebcamReady && isModelLoaded && isDrawing) {
       requestRef.current = requestAnimationFrame(predictWebcam);
    } else {
       if (requestRef.current) cancelAnimationFrame(requestRef.current);
    }
    return () => {
        if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [isWebcamReady, isModelLoaded, isDrawing, predictWebcam]);


  // Mouse/Touch Handlers (Fallback)
  const handleMouseDown = (e: any) => {
      if(inputMode !== 'MOUSE') return;
      
      const canvas = canvasRef.current;
      if(!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      // X is usually mirrored in CSS for display, but logic X matches canvas
      // BUT the canvas itself is scaled -1 in CSS.
      // So visual right is logic left (0).
      // If I click on visual right (high clientX), I want logic x=0.
      // Canvas width 1280. 
      // Visual click 1280 -> Logic 0.
      const x = (clientX - rect.left) * scaleX;
      const y = (clientY - rect.top) * scaleY;
      
      // Because canvas is mirrored via CSS transform scale-x-100, 
      // drawing at x=10 shows at x=10 on canvas texture, but visually it appears on the right?
      // No, transform -scale-x-100 flips the ELEMENT. 
      // So pixel 0 is on the right.
      // If I click on the right (visual), I am clicking on pixel 0.
      // If I click on the left (visual), I am clicking on pixel 1280.
      const invertedX = canvas.width - x;
      
      lastPointRef.current = { x: invertedX, y };
      drawStroke(invertedX, y, true, brushType);
  };
  
  const handleMouseMove = (e: any) => {
     if(inputMode !== 'MOUSE') return;
     if (!e.touches && e.buttons !== 1) return;
     
     const canvas = canvasRef.current;
     if(!canvas) return;
     const rect = canvas.getBoundingClientRect();
     const clientX = e.touches ? e.touches[0].clientX : e.clientX;
     const clientY = e.touches ? e.touches[0].clientY : e.clientY;
     const scaleX = canvas.width / rect.width;
     const scaleY = canvas.height / rect.height;
     const x = (clientX - rect.left) * scaleX;
     const y = (clientY - rect.top) * scaleY;
     
     const invertedX = canvas.width - x;
     drawStroke(invertedX, y, true, brushType);
  };

  const handleCapture = useCallback(() => {
    if (!videoRef.current || !canvasRef.current) return;
    const sketchData = canvasRef.current.toDataURL('image/png');
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = videoRef.current.videoWidth;
    tempCanvas.height = videoRef.current.videoHeight;
    const tempCtx = tempCanvas.getContext('2d');
    if (tempCtx) {
      tempCtx.translate(tempCanvas.width, 0);
      tempCtx.scale(-1, 1);
      tempCtx.drawImage(videoRef.current, 0, 0);
    }
    const photoData = tempCanvas.toDataURL('image/jpeg', 0.8);
    onCapture(sketchData, photoData);
  }, [onCapture]);

  useEffect(() => {
    (window as any).triggerCapture = handleCapture;
    (window as any).triggerClear = () => {
        if(canvasRef.current) {
            const ctx = canvasRef.current.getContext('2d');
            ctx?.clearRect(0,0, canvasRef.current.width, canvasRef.current.height);
            lastPointRef.current = null;
        }
    };
    return () => {
        delete (window as any).triggerCapture;
        delete (window as any).triggerClear;
    }
  }, [handleCapture]);

  return (
    <div className={`relative w-full max-w-3xl aspect-[4/3] mx-auto bg-black rounded-2xl overflow-hidden shadow-2xl border border-gray-800 group select-none ${inputMode === 'MOUSE' ? 'cursor-crosshair' : 'cursor-none'}`}>
      {/* Video Feed */}
      <video 
        ref={videoRef}
        className="absolute inset-0 w-full h-full object-cover transform -scale-x-100"
        muted
        playsInline
      />
      
      {/* Drawing Canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full touch-none transform -scale-x-100"
        onMouseDown={handleMouseDown}
        onMouseUp={() => lastPointRef.current = null}
        onMouseMove={handleMouseMove}
        onTouchStart={handleMouseDown}
        onTouchEnd={() => lastPointRef.current = null}
        onTouchMove={handleMouseMove}
      />
      
      {/* Virtual UI Layer (Only visible in Gesture Mode) */}
      {inputMode === 'GESTURE' && (
          <div className="absolute inset-0 pointer-events-none">
              {ZONES.map(zone => (
                  <div 
                    key={zone.id}
                    className={`absolute flex items-center justify-center rounded-xl border-2 border-white/30 backdrop-blur-sm transition-all duration-300 ${zone.color} ${zone.action === 'pen' && brushType === BrushType.PEN ? 'ring-4 ring-white scale-110 opacity-100' : ''} ${zone.action === 'eraser' && brushType === BrushType.ERASER ? 'ring-4 ring-white scale-110 opacity-100' : ''} opacity-60`}
                    style={{
                        left: `${zone.x}%`,
                        top: `${zone.y}%`,
                        width: `${zone.w}%`,
                        height: `${zone.h}%`
                    }}
                  >
                      <span className="text-white font-bold text-xs md:text-sm drop-shadow-md">{zone.label}</span>
                      <div className="absolute bottom-0 left-0 h-1 bg-white transition-all duration-75" style={{ width: hoveredZoneRef.current === zone.id ? `${(hoverTimerRef.current / 40) * 100}%` : '0%' }}></div>
                  </div>
              ))}
          </div>
      )}

      {/* Hand Tracking Cursor DOM */}
      <div 
        ref={cursorRef}
        className="cursor-ring"
        style={{
            position: 'absolute',
            top: 0, 
            left: 0,
            width: '24px',
            height: '24px',
            pointerEvents: 'none',
            zIndex: 100,
            display: 'none',
            willChange: 'transform'
        }}
      >
          <div className="w-2 h-2 bg-white rounded-full absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2"></div>
      </div>
      
      <style>{`
        .cursor-ring {
            border: 2px solid #ec4899;
            border-radius: 50%;
            transition: width 0.2s, height 0.2s, background-color 0.2s, border-radius 0.2s;
            box-shadow: 0 0 10px rgba(236, 72, 153, 0.5);
        }
        .cursor-ring.pinching {
            background-color: rgba(236, 72, 153, 0.8);
            width: 16px;
            height: 16px;
        }
        .cursor-ring.eraser-mode {
            border-color: #fff;
            border-radius: 4px;
            width: 40px;
            height: 40px;
            box-shadow: 0 0 15px rgba(255, 255, 255, 0.5);
        }
        .cursor-ring.eraser-mode.pinching {
             background-color: rgba(255, 255, 255, 0.8);
        }
      `}</style>

      {/* Template Overlay */}
      {activeTemplate && (
         <div className="absolute inset-0 pointer-events-none opacity-30 flex items-center justify-center transform -scale-x-100">
             <svg viewBox="0 0 300 300" className="w-2/3 h-2/3 stroke-white stroke-2 fill-none">
                 <path d={activeTemplate.svgPath} />
             </svg>
         </div>
      )}

      {/* Initialization & Calibration Overlay */}
      {(!isWebcamReady || !isModelLoaded) && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-900 text-white z-50">
            <div className="text-center">
                <div className="w-10 h-10 border-4 border-brand-accent border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                <p>Initializing Vision System...</p>
            </div>
        </div>
      )}

      {isWebcamReady && isModelLoaded && inputMode === 'GESTURE' && !isCalibrated && (
         <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 backdrop-blur-sm z-40 animate-fade-in">
             <div className="w-48 h-48 border-4 border-dashed border-white/50 rounded-3xl flex items-center justify-center mb-4 relative overflow-hidden">
                  <svg className="w-24 h-24 text-white/30" fill="currentColor" viewBox="0 0 24 24"><path d="M20.25 3.75a.75.75 0 0 0-1.5 0v5.5a.75.75 0 0 0 1.5 0v-5.5ZM3.75 13.5a.75.75 0 0 0 1.5 0v-4.5a.75.75 0 0 0-1.5 0v4.5ZM7.5 6a.75.75 0 0 0 1.5 0v9.5a.75.75 0 0 0-1.5 0V6ZM12.75 3.75a.75.75 0 0 0-1.5 0v11.5a.75.75 0 0 0 1.5 0v-11.5Z" /></svg>
                  <div className="absolute bottom-0 left-0 w-full h-2 bg-gray-700">
                      <div className="h-full bg-brand-accent transition-all duration-100" style={{ width: `${calibrationProgress}%` }}></div>
                  </div>
             </div>
             <h3 className="text-2xl font-bold text-white mb-2">Show Your Hand</h3>
             <p className="text-gray-300 max-w-xs text-center">Hold your hand steady in the frame to calibrate the cursor.</p>
         </div>
      )}

      {inputMode === 'GESTURE' && isCalibrated && (
         <div className="absolute top-4 left-1/2 transform -translate-x-1/2 bg-black/30 backdrop-blur-md px-4 py-2 rounded-full text-xs md:text-sm text-white pointer-events-none flex items-center gap-2 border border-white/10">
             <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
             <span>Pinch Index & Thumb to {brushType === BrushType.ERASER ? 'Erase' : 'Draw'}</span>
         </div>
      )}
    </div>
  );
};

export default WebcamDrawing;