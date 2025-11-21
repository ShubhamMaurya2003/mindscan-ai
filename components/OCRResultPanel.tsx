import React from 'react';
import { FileText, Zap, Layers, Save, Copy } from 'lucide-react';
import { OCRResult } from '../types';

interface OCRResultPanelProps {
  result: OCRResult;
  onExplain: () => void;
  onSummarize: () => void;
  onFlashcards: () => void;
  onSave: () => void;
}

const OCRResultPanel: React.FC<OCRResultPanelProps> = ({ result, onExplain, onSummarize, onFlashcards, onSave }) => {
  return (
    <div className="w-full bg-gray-900 border border-cyan-500/30 rounded-xl overflow-hidden mb-4 shadow-lg shadow-cyan-900/20 animate-in fade-in slide-in-from-bottom-2">
        {/* Header */}
        <div className="bg-gray-800/50 px-4 py-2 flex items-center justify-between border-b border-gray-700">
            <div className="flex items-center gap-2">
                <div className="bg-cyan-500/20 p-1.5 rounded-md">
                    <FileText size={14} className="text-cyan-400" />
                </div>
                <span className="text-xs font-bold text-cyan-100 uppercase tracking-wider">Scan Result</span>
            </div>
            <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 bg-purple-500/20 text-purple-300 text-[10px] rounded-full border border-purple-500/30">
                    {result.subject}
                </span>
                <span className="text-[10px] text-gray-500">{Math.round(result.confidence * 100)}% confidence</span>
            </div>
        </div>

        {/* Content Preview */}
        <div className="p-4 bg-black/20">
            <p className="text-sm text-gray-300 font-mono leading-relaxed line-clamp-4">
                {result.text}
            </p>
        </div>

        {/* Action Grid */}
        <div className="grid grid-cols-4 divide-x divide-gray-800 border-t border-gray-800">
            <button onClick={onExplain} className="flex flex-col items-center justify-center p-3 hover:bg-gray-800 transition-colors group">
                <Zap size={18} className="text-yellow-400 mb-1 group-hover:scale-110 transition-transform" />
                <span className="text-[10px] text-gray-400 group-hover:text-white">Explain</span>
            </button>
            <button onClick={onSummarize} className="flex flex-col items-center justify-center p-3 hover:bg-gray-800 transition-colors group">
                <FileText size={18} className="text-cyan-400 mb-1 group-hover:scale-110 transition-transform" />
                <span className="text-[10px] text-gray-400 group-hover:text-white">Summarize</span>
            </button>
            <button onClick={onFlashcards} className="flex flex-col items-center justify-center p-3 hover:bg-gray-800 transition-colors group">
                <Layers size={18} className="text-purple-400 mb-1 group-hover:scale-110 transition-transform" />
                <span className="text-[10px] text-gray-400 group-hover:text-white">Flashcards</span>
            </button>
            <button onClick={onSave} className="flex flex-col items-center justify-center p-3 hover:bg-gray-800 transition-colors group">
                <Save size={18} className="text-green-400 mb-1 group-hover:scale-110 transition-transform" />
                <span className="text-[10px] text-gray-400 group-hover:text-white">Save</span>
            </button>
        </div>
    </div>
  );
};

export default OCRResultPanel;