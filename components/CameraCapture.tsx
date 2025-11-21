import React, { useRef, useEffect, useState } from 'react';
import { X, Camera, RotateCcw, Loader2 } from 'lucide-react';

interface CameraCaptureProps {
    onCapture: (base64: string) => void;
    onClose: () => void;
}

const CameraCapture: React.FC<CameraCaptureProps> = ({ onCapture, onClose }) => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [stream, setStream] = useState<MediaStream | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const startCamera = async () => {
            try {
                setLoading(true);
                const mediaStream = await navigator.mediaDevices.getUserMedia({
                    video: { 
                        facingMode: { ideal: 'environment' }, // Prefer rear camera
                        width: { ideal: 1920 },
                        height: { ideal: 1080 }
                    }, 
                    audio: false
                });
                setStream(mediaStream);
                if (videoRef.current) {
                    videoRef.current.srcObject = mediaStream;
                }
                setLoading(false);
            } catch (err) {
                console.error("Camera access error:", err);
                setError("Could not access camera. Please ensure permissions are granted.");
                setLoading(false);
            }
        };

        startCamera();

        return () => {
            if (stream) {
                stream.getTracks().forEach(track => track.stop());
            }
        };
    }, []);

    const takePhoto = () => {
        if (videoRef.current && canvasRef.current) {
            const video = videoRef.current;
            const canvas = canvasRef.current;
            
            // Set canvas dimensions to match video
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            
            const ctx = canvas.getContext('2d');
            if (ctx) {
                // Flip horizontally if using front camera (optional check, omitted for simplicity as we prefer env)
                ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
                
                // Convert to base64 (remove prefix)
                const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
                const base64 = dataUrl.split(',')[1];
                
                onCapture(base64);
                
                // Cleanup
                if (stream) stream.getTracks().forEach(track => track.stop());
                onClose();
            }
        }
    };

    return (
        <div className="fixed inset-0 z-50 bg-black flex flex-col items-center justify-center">
            {/* Header */}
            <div className="absolute top-0 left-0 right-0 p-4 flex justify-between items-center z-20 bg-gradient-to-b from-black/80 to-transparent">
                <div className="text-white font-mono text-sm tracking-widest uppercase">Scanner Mode</div>
                <button onClick={onClose} className="p-2 rounded-full bg-gray-800/50 text-white hover:bg-gray-700 transition-colors">
                    <X size={24} />
                </button>
            </div>

            {/* Viewfinder */}
            <div className="relative w-full h-full flex items-center justify-center bg-gray-900 overflow-hidden">
                {loading && <Loader2 className="animate-spin text-cyan-400" size={48} />}
                {error ? (
                    <div className="text-center px-6">
                        <p className="text-red-400 mb-4">{error}</p>
                        <button onClick={onClose} className="px-4 py-2 bg-gray-800 rounded text-white">Close</button>
                    </div>
                ) : (
                    <video 
                        ref={videoRef} 
                        autoPlay 
                        playsInline 
                        className="w-full h-full object-cover"
                    />
                )}
                <canvas ref={canvasRef} className="hidden" />
                
                {/* Grid Overlay */}
                {!loading && !error && (
                    <div className="absolute inset-0 pointer-events-none">
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[80%] h-[60%] border border-cyan-400/30 rounded-lg">
                            <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-cyan-400"></div>
                            <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-cyan-400"></div>
                            <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-cyan-400"></div>
                            <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-cyan-400"></div>
                        </div>
                    </div>
                )}
            </div>

            {/* Controls */}
            {!loading && !error && (
                <div className="absolute bottom-0 left-0 right-0 p-8 pb-12 flex justify-center items-center z-20 bg-gradient-to-t from-black/90 to-transparent">
                    <button 
                        onClick={takePhoto}
                        className="w-20 h-20 rounded-full border-4 border-white bg-white/20 flex items-center justify-center active:scale-95 transition-transform"
                    >
                        <div className="w-16 h-16 bg-white rounded-full"></div>
                    </button>
                </div>
            )}
        </div>
    );
};

export default CameraCapture;