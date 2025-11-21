
import React, { useEffect, useState, useRef, useCallback } from 'react';
import { LiveServerMessage, Modality, GoogleGenAI } from '@google/genai';
import { MINDSCAN_LIVE_INSTRUCTION, MODEL_LIVE } from '../constants';
import { createAudioBlob, decodeBase64ToBytes, decodeAudioData, downsampleTo16k } from '../services/audioUtils';
import VoiceVisualizer from './VoiceVisualizer';
import { Mic, MicOff, PhoneOff, Activity, Loader2, X, AlertTriangle, WifiOff, RotateCcw } from 'lucide-react';

interface LiveVoiceModeProps {
  onClose: () => void;
  userName?: string;
}

const LiveVoiceMode: React.FC<LiveVoiceModeProps> = ({ onClose, userName = 'User' }) => {
  const [connected, setConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [status, setStatus] = useState<string>("Tap microphone to start");
  const [transcript, setTranscript] = useState<{role: 'user' | 'ai', text: string}[]>([]);
  
  // Audio Refs
  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const inputNodeRef = useRef<ScriptProcessorNode | null>(null);
  const outputNodeRef = useRef<GainNode | null>(null);
  const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  
  // Visualizer Analysers
  const aiAnalyserRef = useRef<AnalyserNode | null>(null);
  const userAnalyserRef = useRef<AnalyserNode | null>(null);
  
  // Playback timing
  const nextStartTimeRef = useRef<number>(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  
  // Session
  const sessionRef = useRef<any>(null);
  const isLiveRef = useRef<boolean>(false); 
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [transcript]);

  const cleanupAudio = useCallback(() => {
    isLiveRef.current = false;

    if (sessionRef.current) {
        try { sessionRef.current.close(); } catch (e) { console.warn("Session close warning", e); }
        sessionRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (inputNodeRef.current) {
      inputNodeRef.current.disconnect();
      inputNodeRef.current = null;
    }
    if (sourceNodeRef.current) {
        sourceNodeRef.current.disconnect();
        sourceNodeRef.current = null;
    }
    if (inputAudioContextRef.current) {
      inputAudioContextRef.current.close().catch(() => {});
      inputAudioContextRef.current = null;
    }
    if (outputAudioContextRef.current) {
      outputAudioContextRef.current.close().catch(() => {});
      outputAudioContextRef.current = null;
    }
    sourcesRef.current.forEach(s => {
        try { s.stop(); } catch(e) {}
    });
    sourcesRef.current.clear();
    setConnected(false);
    setIsConnecting(false);
  }, []);

  const startSession = async () => {
    if (connected || isConnecting) return;

    if (!navigator.onLine) {
        setError("No Internet Connection. Please go online.");
        return;
    }

    try {
      cleanupAudio();
      setIsConnecting(true);
      setError(null);
      setStatus("Establishing Neural Link...");
      setTranscript([]);
      
      if (!process.env.API_KEY) {
          throw new Error("API Key is missing.");
      }
      
      const client = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      // Audio Setup
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      
      inputAudioContextRef.current = new AudioContextClass();
      outputAudioContextRef.current = new AudioContextClass({ sampleRate: 24000 });
      
      await inputAudioContextRef.current.resume();
      await outputAudioContextRef.current.resume();

      const inputCtx = inputAudioContextRef.current;
      userAnalyserRef.current = inputCtx.createAnalyser();
      userAnalyserRef.current.fftSize = 256;

      const outputCtx = outputAudioContextRef.current;
      outputNodeRef.current = outputCtx.createGain();
      outputNodeRef.current.connect(outputCtx.destination);
      
      aiAnalyserRef.current = outputCtx.createAnalyser();
      aiAnalyserRef.current.fftSize = 256;
      outputNodeRef.current.connect(aiAnalyserRef.current);

      const stream = await navigator.mediaDevices.getUserMedia({ 
          audio: {
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
              channelCount: 1
          },
          video: false 
      });
      streamRef.current = stream;

      const sessionPromise = client.live.connect({
        model: MODEL_LIVE,
        config: {
          responseModalities: [Modality.AUDIO],
          // Inject user name into system instruction for better personalization
          systemInstruction: MINDSCAN_LIVE_INSTRUCTION(userName),
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } },
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
        },
        callbacks: {
          onopen: () => {
            console.log("MindScan Live Connected");
            setConnected(true);
            setIsConnecting(false);
            setStatus("Listening...");
            isLiveRef.current = true;
            
            const inputCtx = inputAudioContextRef.current;
            if (!inputCtx) return;

            const source = inputCtx.createMediaStreamSource(stream);
            sourceNodeRef.current = source;
            if (userAnalyserRef.current) source.connect(userAnalyserRef.current);

            // Use larger buffer to ensure stability
            const processor = inputCtx.createScriptProcessor(4096, 1, 1);
            inputNodeRef.current = processor;

            processor.onaudioprocess = (e) => {
              if (!isLiveRef.current) return;
              
              const inputData = e.inputBuffer.getChannelData(0);
              // Efficient downsampling
              const downsampledData = downsampleTo16k(inputData, inputCtx.sampleRate);
              const pcmBlob = createAudioBlob(downsampledData, 16000);
              
              // Use promise chain but don't block processing next frame
              sessionPromise.then(session => {
                 if (session && isLiveRef.current) {
                    session.sendRealtimeInput({ media: pcmBlob });
                 }
              });
            };

            source.connect(processor);
            processor.connect(inputCtx.destination);
          },
          onmessage: async (message: LiveServerMessage) => {
             if (message.serverContent?.interrupted) {
                sourcesRef.current.forEach(s => {
                    try { s.stop(); } catch(e){}
                });
                sourcesRef.current.clear();
                nextStartTimeRef.current = 0;
                setStatus("Interrupted...");
            }

            if (!isLiveRef.current) return;

            const inputTrans = message.serverContent?.inputTranscription?.text;
            const outputTrans = message.serverContent?.outputTranscription?.text;

            if (inputTrans) {
               setTranscript(prev => {
                  const last = prev[prev.length - 1];
                  if (last && last.role === 'user') {
                      return [...prev.slice(0, -1), { role: 'user', text: last.text + inputTrans }];
                  }
                  return [...prev, { role: 'user', text: inputTrans }];
               });
            }
            if (outputTrans) {
               setTranscript(prev => {
                  const last = prev[prev.length - 1];
                  if (last && last.role === 'ai') {
                      return [...prev.slice(0, -1), { role: 'ai', text: last.text + outputTrans }];
                  }
                  return [...prev, { role: 'ai', text: outputTrans }];
               });
            }

            const base64Audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
            
            if (base64Audio && outputAudioContextRef.current && outputNodeRef.current) {
                const ctx = outputAudioContextRef.current;
                nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
                
                try {
                    const audioBytes = decodeBase64ToBytes(base64Audio);
                    const audioBuffer = await decodeAudioData(audioBytes, ctx, 24000, 1);
                    
                    const source = ctx.createBufferSource();
                    source.buffer = audioBuffer;
                    source.connect(outputNodeRef.current!);
                    
                    source.addEventListener('ended', () => {
                        sourcesRef.current.delete(source);
                    });

                    source.start(nextStartTimeRef.current);
                    nextStartTimeRef.current += audioBuffer.duration;
                    sourcesRef.current.add(source);
                    setStatus("Speaking...");
                } catch (e) {
                    console.error("Audio decode error", e);
                }
            }
            
            if (message.serverContent?.turnComplete) {
                 setStatus("Listening...");
            }
          },
          onclose: (e: CloseEvent) => {
            console.log("Session closed", e);
            
            if (isLiveRef.current) {
                setStatus("Connection Lost");
                if (e.code !== 1000) setError("Connection disrupted.");
            }
            
            setConnected(false);
            setIsConnecting(false);
            isLiveRef.current = false;
          },
          onerror: (e: any) => {
            console.error("Session error:", e);
            setStatus("Connection Error");
            const msg = e?.message || JSON.stringify(e);
            if (msg.includes('429') || msg.includes('quota')) {
                setError("QUOTA EXCEEDED: Plan limit reached. Check billing.");
            } else if (msg.includes('Network') || msg.includes('network')) {
                setError("NETWORK ERROR: Check firewall or connection.");
            } else {
                setError("Connection failed. Please retry.");
            }
          }
        }
      });

      const session = await sessionPromise;
      sessionRef.current = session;

    } catch (err: any) {
      console.error("Setup failed:", err);
      let errMsg = "Connection failed. Please check API Key and Network.";
      const msg = err.message || JSON.stringify(err);
      
      if (msg.includes('429') || msg.includes('quota') || msg.includes('RESOURCE_EXHAUSTED')) {
          errMsg = "QUOTA EXCEEDED: You have reached your API limit.";
      } else if (msg.includes('Network') || msg.includes('network')) {
          errMsg = "NETWORK ERROR: Cannot reach Gemini. Check Internet/Firewall.";
      }

      setError(errMsg);
      setStatus("Connection Failed");
      cleanupAudio();
    } finally {
      setIsConnecting(false);
    }
  };

  const handleEndCall = () => {
      cleanupAudio();
      onClose();
  };

  const toggleMute = () => {
      setIsMuted(!isMuted);
      if (streamRef.current) {
          streamRef.current.getAudioTracks().forEach(track => {
              track.enabled = !isMuted;
          });
      }
  };

  useEffect(() => {
    return () => { cleanupAudio(); }
  }, [cleanupAudio]);

  return (
    <div className="flex flex-col h-full w-full max-w-md mx-auto p-4 relative">
      <div className="absolute top-0 left-0 right-0 p-4 flex justify-between items-center z-20">
           <div className="flex items-center gap-2">
              <Activity className={`text-cyan-400 ${connected ? 'animate-pulse' : ''}`} size={18} />
              <span className="text-xs font-mono text-cyan-400 uppercase tracking-widest">
                  {connected ? "Live Neural Link" : "Offline"}
              </span>
           </div>
           <button onClick={handleEndCall} className="text-gray-400 hover:text-white">
               <span className="sr-only">Close</span>
               <X className="w-6 h-6" />
           </button>
      </div>

      {/* Transcript View */}
      <div className="flex-1 overflow-y-auto mt-12 mb-8 space-y-4 p-2 mask-image-gradient custom-scrollbar" ref={scrollRef}>
          {transcript.length === 0 && connected && (
             <div className="flex flex-col items-center justify-center h-full opacity-50">
                 <p className="text-gray-400 text-sm animate-pulse">Listening to {userName}...</p>
             </div>
          )}
          {transcript.map((t, i) => (
              <div key={i} className={`flex ${t.role === 'user' ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2`}>
                  <div className={`max-w-[85%] px-4 py-3 rounded-2xl text-sm leading-relaxed shadow-md ${
                      t.role === 'user' 
                      ? 'bg-cyan-900/40 text-cyan-100 rounded-tr-sm border border-cyan-800/50 backdrop-blur-sm' 
                      : 'bg-gray-800/60 text-gray-100 rounded-tl-sm border border-gray-700/50 backdrop-blur-sm'
                  }`}>
                      {t.text}
                  </div>
              </div>
          ))}
          {error && (
              <div className="p-4 bg-red-900/80 border border-red-700 rounded-xl text-center mx-4 mt-6 backdrop-blur-md flex flex-col items-center gap-3 animate-in zoom-in-95 shadow-2xl">
                  {error.includes("Internet") || error.includes("NETWORK") ? (
                      <WifiOff className="text-red-300" size={28} />
                  ) : (
                      <AlertTriangle className="text-red-300" size={28} />
                  )}
                  <div>
                    <p className="text-white font-bold mb-1">Connection Lost</p>
                    <p className="text-xs text-red-200 mb-3">{error}</p>
                  </div>
                  <button 
                    onClick={startSession}
                    className="flex items-center gap-2 px-4 py-2 bg-white text-red-900 rounded-lg text-xs font-bold hover:bg-gray-200 transition-colors"
                  >
                      <RotateCcw size={14} /> RECONNECT
                  </button>
              </div>
          )}
      </div>

      {/* Status & Visualizer */}
      <div className="flex flex-col items-center justify-end min-h-[200px] pb-8 relative z-10 bg-gradient-to-t from-gray-950 via-gray-950/90 to-transparent">
          <div className="w-full h-48 relative flex items-center justify-center">
               <VoiceVisualizer 
                  isActive={connected} 
                  userAnalyser={userAnalyserRef.current} 
                  aiAnalyser={aiAnalyserRef.current}
               />
          </div>
          
          <div className="text-center mb-6 h-6">
             <p className={`text-xs font-bold tracking-[0.2em] uppercase animate-pulse ${status.includes("Error") || status.includes("Lost") || status.includes("Failed") ? "text-red-400" : "text-cyan-400"}`}>
                {status}
             </p>
          </div>

          <div className="flex items-center gap-6">
            {!connected ? (
                <button 
                    onClick={startSession}
                    disabled={isConnecting}
                    className={`group relative flex items-center justify-center w-16 h-16 rounded-full transition-all active:scale-95 ${
                        isConnecting 
                        ? 'bg-gray-800 cursor-wait' 
                        : 'bg-cyan-600 hover:bg-cyan-500 text-white shadow-[0_0_30px_rgba(6,182,212,0.4)]'
                    }`}
                >
                    {isConnecting ? (
                        <Loader2 size={24} className="animate-spin text-cyan-300" />
                    ) : (
                        <>
                            <div className="absolute inset-0 rounded-full border-2 border-cyan-400 opacity-30 group-hover:animate-ping" />
                            <Mic size={24} />
                        </>
                    )}
                </button>
            ) : (
                <>
                    <button 
                        onClick={toggleMute}
                        className={`p-4 rounded-full ${isMuted ? 'bg-red-500/20 text-red-400 border-red-500' : 'bg-gray-800/80 text-gray-300 border-gray-700 hover:bg-gray-700'} border transition-all backdrop-blur-sm`}
                    >
                        {isMuted ? <MicOff size={20} /> : <Mic size={20} />}
                    </button>
                    <button 
                        onClick={handleEndCall}
                        className="p-4 rounded-full bg-red-600 hover:bg-red-500 text-white shadow-[0_0_20px_rgba(220,38,38,0.4)] transition-all"
                    >
                        <PhoneOff size={24} />
                    </button>
                </>
            )}
          </div>
      </div>
      <style>{`
        .mask-image-gradient {
           mask-image: linear-gradient(to bottom, transparent 0%, black 10%, black 90%, transparent 100%);
        }
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #374151; border-radius: 2px; }
      `}</style>
    </div>
  );
};

export default LiveVoiceMode;
