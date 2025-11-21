import React from 'react';
import { AuditEntry } from '../types';
import { Clock, CheckCircle, XCircle, RotateCcw, Activity } from 'lucide-react';

interface AuditTimelineProps {
  entries: AuditEntry[];
  onUndo: (id: string) => void;
}

const AuditTimeline: React.FC<AuditTimelineProps> = ({ entries, onUndo }) => {
  return (
    <div className="w-full">
        <div className="flex items-center gap-2 mb-4">
            <Activity size={16} className="text-cyan-400" />
            <h3 className="text-sm font-bold text-gray-400 uppercase tracking-widest">Neural Logs</h3>
        </div>
        
        <div className="relative pl-4 border-l border-gray-800 space-y-6">
            {entries.length === 0 && (
                <p className="text-xs text-gray-600 italic pl-2">No recent neural activity.</p>
            )}
            {entries.map((entry, index) => (
                <div key={entry.id} className="relative group">
                    <div className={`absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full border-2 border-gray-900 ${
                        entry.status === 'success' ? 'bg-green-500' : 
                        entry.status === 'pending' ? 'bg-yellow-500 animate-pulse' : 'bg-red-500'
                    }`}></div>
                    
                    <div className="flex items-start justify-between pl-2">
                        <div>
                            <p className="text-xs font-mono text-cyan-300 mb-0.5 uppercase">{entry.action.replace('_', ' ')}</p>
                            <p className="text-sm text-gray-300 font-medium">{entry.target}</p>
                            <p className="text-[10px] text-gray-500 flex items-center gap-1 mt-1">
                                <Clock size={10} /> 
                                {new Date(entry.timestamp).toLocaleTimeString()}
                            </p>
                        </div>
                        
                        {entry.status === 'success' && (
                            <button 
                                onClick={() => onUndo(entry.id)}
                                className="opacity-0 group-hover:opacity-100 transition-opacity px-2 py-1 bg-gray-800 hover:bg-gray-700 rounded border border-gray-700 text-[10px] text-gray-300 flex items-center gap-1"
                            >
                                <RotateCcw size={10} /> Undo
                            </button>
                        )}
                    </div>
                </div>
            ))}
        </div>
    </div>
  );
};

export default AuditTimeline;