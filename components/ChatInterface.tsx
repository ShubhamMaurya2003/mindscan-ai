
import React, { useState, useRef, useEffect } from 'react';
import { Message, Flashcard, OCRResult } from '../types';
import { sendChatMessage, generateFlashcards, analyzeImage } from '../services/geminiService';
import { Send, Image as ImageIcon, Loader2, ScanLine, Sparkles, X, BrainCircuit, Camera, FileText, Zap, Layers, ScanEye, AlertTriangle } from 'lucide-react';
import OCRResultPanel from './OCRResultPanel';
import CameraCapture from './CameraCapture';

interface ChatInterfaceProps {
  messages: Message[];
  setMessages: React.Dispatch<React.SetStateAction<Message[]>>;
  onAddAudit: (action: string, target: string) => void;
  persona?: string;
}

const ChatInterface: React.FC<ChatInterfaceProps> = ({ messages, setMessages, onAddAudit, persona = 'tutor' }) => {
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [ocrData, setOcrData] = useState<OCRResult | null>(null);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading, selectedImage, ocrData, error]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      setError(null);
      const file = e.target.files?.[0];
      if (!file) return;

      // Validation
      if (!file.type.startsWith('image/')) {
          setError("Unsupported file type. Please upload an image (JPG, PNG).");
          return;
      }
      if (file.size > 10 * 1024 * 1024) { // 10MB limit
          setError("Image file is too large (Max 10MB).");
          return;
      }

      const reader = new FileReader();
      reader.onloadend = () => {
          const base64String = reader.result as string;
          const base64Data = base64String.split(',')[1];
          setSelectedImage(base64Data);
          setOcrData(null); // Reset OCR when new image loaded
      };
      reader.onerror = () => {
          setError("Failed to read the image file.");
      };
      reader.readAsDataURL(file);
      // Reset input so same file can be selected again if needed
      e.target.value = '';
  };

  const handleCameraCapture = (base64: string) => {
      setError(null);
      setSelectedImage(base64);
      setOcrData(null);
  };

  const handleScan = async () => {
      if (!selectedImage || isAnalyzing) return;
      setError(null);
      setIsAnalyzing(true);
      try {
          const result = await analyzeImage(selectedImage);
          setOcrData(result);
          onAddAudit('scan_image', `Subject: ${result.subject}`);
      } catch (e: any) {
          console.error("Scan Error", e);
          let msg = "Failed to analyze image.";
          if (e.message === "QUOTA_EXCEEDED") msg = "Quota Exceeded. Please check your billing.";
          else if (e.message === "NETWORK_ERROR") msg = "Network Error. Please check connection.";
          setError(msg);
      } finally {
          setIsAnalyzing(false);
      }
  };

  const executeAction = async (type: 'explain' | 'summarize' | 'flashcards' | 'save') => {
      if (!ocrData || !selectedImage) return;
      setError(null);
      
      const promptMap = {
          explain: `Explain this ${ocrData.subject} topic to me step-by-step as a tutor.`,
          summarize: `Summarize this text in 3 bullet points.`,
          flashcards: `Generate flashcards from this content.`,
          save: `Save this content to my memory.`
      };

      const prompt = promptMap[type];
      const userMsg: Message = {
          id: Date.now().toString(),
          role: 'user',
          content: prompt,
          timestamp: new Date(),
          attachments: [selectedImage],
          metadata: { ocr: ocrData }
      };

      setMessages(prev => [...prev, userMsg]);
      
      // Clear current staging
      setSelectedImage(null);
      setOcrData(null);
      setIsLoading(true);

      try {
          let responseText = "";
          if (type === 'flashcards') {
              responseText = await generateFlashcards("Create flashcards.", selectedImage);
              onAddAudit('create_flashcards', ocrData.subject);
          } else {
              responseText = await sendChatMessage(messages, prompt, selectedImage, persona);
              onAddAudit(type === 'save' ? 'save_memory' : 'generate_content', ocrData.subject);
          }

          const aiMsg: Message = {
              id: (Date.now() + 1).toString(),
              role: 'model',
              content: responseText,
              timestamp: new Date()
          };
          setMessages(prev => [...prev, aiMsg]);
      } catch (e: any) {
          console.error(e);
          const isQuota = e.message === "QUOTA_EXCEEDED" || e.message?.includes('429');
          setMessages(prev => [...prev, {
            id: (Date.now() + 1).toString(),
            role: 'system',
            content: isQuota 
                ? "⚠️ **System Alert: Quota Exceeded**\n\nYou have reached the usage limits for the Gemini API. Please wait a while or upgrade your billing plan." 
                : "⚠️ Error processing request. Please try again.",
            timestamp: new Date()
        }]);
      } finally {
          setIsLoading(false);
      }
  };

  const handleSend = async (overrideInput?: string) => {
    const textToSend = overrideInput || input;
    
    if ((!textToSend.trim() && !selectedImage) || isLoading) return;
    setError(null);

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: textToSend,
      timestamp: new Date(),
      attachments: selectedImage ? [selectedImage] : undefined
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    const imageToSend = selectedImage;
    
    // Clear staging
    setSelectedImage(null);
    setOcrData(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    
    setIsLoading(true);

    try {
      const responseText = await sendChatMessage(messages, textToSend, imageToSend || undefined, persona);
      onAddAudit('chat_response', 'General Query');
      
      const aiMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        content: responseText || "I processed that, but couldn't generate a text response.",
        timestamp: new Date()
      };
      setMessages(prev => [...prev, aiMsg]);

    } catch (error: any) {
      console.error("Error generating response:", error);
      
      let errorMessage = "⚠️ Neural Link Disrupted. Please check your connection.";
      if (error.message === "QUOTA_EXCEEDED" || error.message?.includes('429') || error.message?.includes('quota')) {
          errorMessage = "⚠️ **System Alert: Quota Exceeded**\n\nYou have reached the usage limits for the Gemini API. Please upgrade your plan in Google Cloud Console to continue.";
      }

      setMessages(prev => [...prev, {
          id: (Date.now() + 1).toString(),
          role: 'system',
          content: errorMessage,
          timestamp: new Date()
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const renderContent = (content: string) => {
      if (content.trim().startsWith('{') && content.includes('"flashcards"')) {
          try {
              const data = JSON.parse(content);
              if (data.flashcards && Array.isArray(data.flashcards)) {
                  return (
                      <div className="mt-2 grid gap-3 grid-cols-1 sm:grid-cols-2">
                          {data.flashcards.map((card: Flashcard, idx: number) => (
                              <div key={idx} className="bg-gray-900/50 p-3 rounded-lg border border-cyan-500/20 hover:border-cyan-500/50 transition-colors group relative overflow-hidden">
                                  <div className={`absolute top-0 right-0 px-2 py-0.5 text-[9px] uppercase font-bold ${
                                      card.difficulty === 'easy' ? 'bg-green-500/20 text-green-400' :
                                      card.difficulty === 'hard' ? 'bg-red-500/20 text-red-400' : 'bg-yellow-500/20 text-yellow-400'
                                  }`}>
                                      {card.difficulty || 'medium'}
                                  </div>
                                  <div className="text-xs text-cyan-400 font-bold mb-1 uppercase tracking-wider">Q: {card.question}</div>
                                  <div className="h-[1px] bg-gray-700 my-2"></div>
                                  <div className="text-sm text-gray-300">{card.answer}</div>
                              </div>
                          ))}
                      </div>
                  )
              }
          } catch (e) {}
      }
      return <div className="whitespace-pre-wrap text-sm leading-relaxed font-light">{content}</div>;
  };

  return (
    <div className="flex flex-col h-full bg-gray-900 relative">
      {isCameraOpen && (
          <CameraCapture 
              onCapture={handleCameraCapture} 
              onClose={() => setIsCameraOpen(false)} 
          />
      )}

      {/* Header */}
      <div className="absolute top-0 left-0 right-0 h-14 bg-gray-900/90 backdrop-blur-md border-b border-gray-800 z-10 flex items-center px-4 justify-between shadow-sm">
          <div className="flex items-center gap-2 text-cyan-400 text-sm font-medium">
             <BrainCircuit size={18} />
             <span className="tracking-tight">MindScan Cortex</span>
          </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 pt-20 space-y-6 custom-scrollbar pb-40">
        {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full mt-10">
                <button 
                    onClick={() => setIsCameraOpen(true)} 
                    className="relative mb-6 group transition-all focus:outline-none"
                >
                    <div className="w-24 h-24 bg-cyan-500/10 rounded-full flex items-center justify-center animate-pulse border border-cyan-500/20 group-hover:bg-cyan-500/20 group-hover:scale-105 transition-all">
                        <Camera size={48} className="text-cyan-400" />
                    </div>
                    <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 bg-gray-800 px-4 py-1 rounded-full border border-gray-700 text-xs text-cyan-400 font-bold tracking-wider shadow-lg flex items-center gap-1 whitespace-nowrap">
                        <ScanLine size={12} /> TAP TO SCAN
                    </div>
                </button>
                <p className="text-xl font-medium text-cyan-300 tracking-tight">MindScan Ready</p>
                <p className="text-sm text-gray-500 mt-2 text-center max-w-xs">
                    Capture a photo or upload an image to start analyzing.
                </p>
            </div>
        )}
        
        {messages.map((msg) => (
          <div key={msg.id} className={`flex w-full ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`flex flex-col max-w-[90%] md:max-w-[75%] ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                <span className="text-[10px] text-gray-500 mb-1 px-1 uppercase tracking-wider">
                    {msg.role === 'model' ? 'MindScan AI' : msg.role === 'system' ? 'System Alert' : 'You'}
                </span>

                <div className={`relative rounded-2xl p-4 shadow-sm w-full ${
                    msg.role === 'user'
                    ? 'bg-cyan-900/80 text-cyan-50 rounded-tr-sm border border-cyan-700/50'
                    : msg.role === 'system' 
                    ? 'bg-red-900/30 text-red-200 border border-red-800/50 shadow-[0_0_15px_rgba(220,38,38,0.1)]' 
                    : 'bg-gray-800/90 text-gray-100 rounded-tl-sm border border-gray-700'
                }`}>
                    {msg.role === 'system' && <AlertTriangle size={16} className="absolute -left-2 -top-2 bg-red-900 text-red-200 rounded-full p-0.5 border border-red-700" />}
                    
                    {msg.attachments && msg.attachments.length > 0 && (
                        <div className="mb-3 relative group overflow-hidden rounded-lg border border-white/10 bg-black/50">
                            <img 
                                src={`data:image/jpeg;base64,${msg.attachments[0]}`} 
                                alt="attachment" 
                                className="max-w-full max-h-64 object-contain"
                            />
                        </div>
                    )}
                    
                    {renderContent(msg.content)}
                    
                    <div className="text-[10px] opacity-40 mt-2 text-right font-mono">
                        {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                </div>
            </div>
          </div>
        ))}
        
        {(isLoading || isAnalyzing) && (
          <div className="flex justify-start w-full">
            <div className="bg-gray-800/50 border border-gray-700 rounded-2xl rounded-tl-sm p-4 flex items-center gap-3">
                <Loader2 size={16} className="animate-spin text-cyan-400" />
                <span className="text-xs text-gray-400 animate-pulse">
                    {isAnalyzing ? 'Analyzing Image Structure...' : 'Processing Neural Response...'}
                </span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 bg-gray-900 border-t border-gray-800 sticky bottom-0 z-20">
        
        {/* Error Message Banner */}
        {error && (
            <div className="mb-3 bg-red-900/30 border border-red-800 rounded-xl p-3 flex items-center gap-3 animate-in slide-in-from-bottom-2 shadow-lg">
                <AlertTriangle className="text-red-400 shrink-0" size={18} />
                <span className="text-sm text-red-200 font-medium">{error}</span>
                <button onClick={() => setError(null)} className="ml-auto text-red-400 hover:text-red-200 p-1 rounded-md hover:bg-red-900/50 transition-colors">
                    <X size={16} />
                </button>
            </div>
        )}

        {/* OCR Preview Stage */}
        {selectedImage && (
            <div className="mb-3 bg-gray-800 rounded-xl p-3 border border-gray-700 shadow-xl animate-in slide-in-from-bottom-4">
                {ocrData ? (
                    <OCRResultPanel 
                        result={ocrData}
                        onExplain={() => executeAction('explain')}
                        onSummarize={() => executeAction('summarize')}
                        onFlashcards={() => executeAction('flashcards')}
                        onSave={() => executeAction('save')}
                    />
                ) : (
                     <div className="flex items-center gap-4">
                        <div className="relative w-16 h-16 rounded-lg overflow-hidden border border-gray-600 bg-black">
                            <img src={`data:image/jpeg;base64,${selectedImage}`} className="w-full h-full object-cover" alt="preview" />
                        </div>
                        <div className="flex-1">
                             <p className="text-sm text-gray-300 font-medium">Image Staged</p>
                             <p className="text-xs text-gray-500">Scan to unlock text actions.</p>
                        </div>
                        <button 
                             onClick={handleScan}
                             disabled={isAnalyzing}
                             className="flex items-center gap-2 px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold rounded-lg transition-all shadow-lg shadow-cyan-900/20 disabled:opacity-50 disabled:cursor-wait"
                        >
                             {isAnalyzing ? <Loader2 size={14} className="animate-spin" /> : <ScanEye size={14} />}
                             SCAN TEXT
                        </button>
                        <button onClick={() => { setSelectedImage(null); setOcrData(null); setError(null); }} className="p-2 hover:bg-gray-700 rounded-lg text-gray-400 transition-colors">
                            <X size={18} />
                        </button>
                     </div>
                )}
            </div>
        )}

        {/* Input Field */}
        <div className="flex items-end gap-2 bg-gray-800 p-2 rounded-2xl border border-gray-700 focus-within:border-cyan-500/50 transition-all shadow-lg">
          <input 
            type="file" 
            accept="image/*" 
            className="hidden" 
            ref={fileInputRef}
            onChange={handleImageUpload}
          />

          <button 
            onClick={() => setIsCameraOpen(true)}
            className={`p-3 rounded-xl transition-colors ${selectedImage ? 'text-gray-400' : 'text-gray-400 hover:text-cyan-400 hover:bg-gray-700'}`}
            title="Camera"
          >
            <Camera size={20} />
          </button>

          <button 
            onClick={() => fileInputRef.current?.click()}
            className={`p-3 rounded-xl transition-colors ${selectedImage ? 'text-cyan-400 bg-cyan-900/30' : 'text-gray-400 hover:text-cyan-400 hover:bg-gray-700'}`}
            title="Upload Image"
          >
            <ImageIcon size={20} />
          </button>
          
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                }
            }}
            placeholder={selectedImage ? "Comment on this image..." : "Ask MindScan..."}
            className="flex-1 bg-transparent text-white placeholder-gray-500 focus:outline-none px-2 py-3 max-h-32 min-h-[44px] resize-none text-sm"
            rows={1}
          />
          
          <button
            onClick={() => handleSend()}
            disabled={isLoading || (!input.trim() && !selectedImage)}
            className={`p-3 rounded-xl transition-all mb-[1px] ${
              (input.trim() || selectedImage) && !isLoading
                ? 'bg-cyan-600 hover:bg-cyan-500 text-white shadow-lg'
                : 'bg-gray-700 text-gray-500 cursor-not-allowed'
            }`}
          >
            <Send size={20} />
          </button>
        </div>
      </div>
      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #374151; border-radius: 3px; }
      `}</style>
    </div>
  );
};

export default ChatInterface;
