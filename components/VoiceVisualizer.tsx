import React, { useEffect, useRef } from 'react';

interface VoiceVisualizerProps {
  isActive: boolean;
  userAnalyser: AnalyserNode | null;
  aiAnalyser: AnalyserNode | null;
}

const VoiceVisualizer: React.FC<VoiceVisualizerProps> = ({ isActive, userAnalyser, aiAnalyser }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>(0);
  const angleRef = useRef<number>(0);

  // Configuration
  const numPoints = 300;
  const baseRadius = 80;

  const getVolume = (analyser: AnalyserNode | null) => {
      if (!analyser) return 0;
      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      analyser.getByteFrequencyData(dataArray);
      
      let sum = 0;
      // Check first 30 bins for bass/speech frequencies
      const count = Math.min(dataArray.length, 50);
      for (let i = 0; i < count; i++) {
          sum += dataArray[i];
      }
      return sum / count;
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Handle High DPI
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    // Generate Sphere Points (Fibonacci Sphere)
    const points: {x: number, y: number, z: number}[] = [];
    const goldenRatio = (1 + Math.sqrt(5)) / 2;
    
    for (let i = 0; i < numPoints; i++) {
        const theta = 2 * Math.PI * i / goldenRatio;
        const phi = Math.acos(1 - 2 * (i + 0.5) / numPoints);
        points.push({
            x: Math.cos(theta) * Math.sin(phi),
            y: Math.sin(theta) * Math.sin(phi),
            z: Math.cos(phi)
        });
    }

    const render = () => {
      requestRef.current = requestAnimationFrame(render);
      
      // Clear
      ctx.clearRect(0, 0, rect.width, rect.height);

      // Audio Data
      const userVol = getVolume(userAnalyser);
      const aiVol = getVolume(aiAnalyser);

      // Animation Logic
      const totalActivity = userVol + aiVol;
      const isTalking = totalActivity > 10;
      
      // Rotate
      const baseSpeed = 0.003;
      angleRef.current += baseSpeed + (totalActivity * 0.0001);

      // Determine Color & Scale
      let r = 6, g = 182, b = 212; // Default Cyan
      let scale = 1;

      if (aiVol > 10) {
          // AI: Purple/Pink
          r = 168; g = 85; b = 247;
          scale = 1 + (aiVol / 100);
      } else if (userVol > 10) {
          // User: Cyan/Bright
          r = 34; g = 211; b = 238;
          scale = 1 + (userVol / 100);
      } else {
          // Idle
          scale = 1 + Math.sin(Date.now() / 2000) * 0.05;
      }

      // Draw Points
      points.forEach(p => {
          // 3D Rotation around Y and X axis
          const cosY = Math.cos(angleRef.current);
          const sinY = Math.sin(angleRef.current);
          const cosX = Math.cos(angleRef.current * 0.3);
          const sinX = Math.sin(angleRef.current * 0.3);

          // Rotate Y
          let x = p.x * baseRadius * scale;
          let y = p.y * baseRadius * scale;
          let z = p.z * baseRadius * scale;

          let x2 = x * cosY - z * sinY;
          let z2 = z * cosY + x * sinY;

          // Rotate X
          let y3 = y * cosX - z2 * sinX;
          let z3 = z2 * cosX + y * sinX;

          // Perspective Projection
          const fov = 300;
          const zScale = fov / (fov + z3);
          
          const x2d = centerX + x2 * zScale;
          const y2d = centerY + y3 * zScale;
          
          // Alpha based on depth
          const alpha = (z3 + baseRadius*scale) / (2 * baseRadius*scale);
          const size = 1.5 * zScale;

          if (zScale > 0) {
            ctx.beginPath();
            ctx.arc(x2d, y2d, size, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${Math.max(0.1, alpha)})`;
            ctx.fill();
          }
      });
    };

    render();

    return () => cancelAnimationFrame(requestRef.current);
  }, [userAnalyser, aiAnalyser]);

  return (
    <div className="flex items-center justify-center w-full h-64 relative">
         <canvas 
            ref={canvasRef} 
            className="w-full h-full z-10"
         />
         {!isActive && (
             <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <span className="text-xs font-mono text-gray-600 tracking-widest uppercase animate-pulse">Neural Link Offline</span>
             </div>
         )}
    </div>
  );
};

export default VoiceVisualizer;