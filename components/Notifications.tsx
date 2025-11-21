import React from 'react';
import { Bell, Check, Clock } from 'lucide-react';
import { AppNotification } from '../types';

const Notifications = () => {
  const notifications: AppNotification[] = [
      { id: '1', title: 'System Update', message: 'MindScan core capabilities have been upgraded to Gemini 2.0 Flash.', time: '2m ago', type: 'info', read: false },
      { id: '2', title: 'Study Reminder', message: 'Physics revision is due. Topic: Thermodynamics.', time: '30m ago', type: 'alert', read: false },
      { id: '3', title: 'Goal Achieved', message: 'You completed 5 tasks yesterday. Keep it up!', time: '1d ago', type: 'success', read: true }
  ];

  return (
    <div className="w-full h-full overflow-y-auto p-6 pb-20">
       <header className="mb-8 flex items-center justify-between">
            <div>
                <h1 className="text-2xl font-bold text-white mb-2">Notifications</h1>
                <p className="text-gray-400 text-sm">Recent alerts and updates.</p>
            </div>
            <button className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1">
                <Check size={14} /> Mark all read
            </button>
        </header>

        <div className="space-y-3">
            {notifications.map(n => (
                <div key={n.id} className={`p-4 rounded-xl border ${n.read ? 'bg-gray-900/30 border-gray-800' : 'bg-gray-800/50 border-gray-700'} flex gap-4 transition-all hover:bg-gray-800`}>
                    <div className={`mt-1 w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                        n.type === 'alert' ? 'bg-red-500/20 text-red-400' : 
                        n.type === 'success' ? 'bg-green-500/20 text-green-400' : 
                        'bg-cyan-500/20 text-cyan-400'
                    }`}>
                        <Bell size={16} />
                    </div>
                    <div className="flex-1">
                        <div className="flex justify-between items-start mb-1">
                            <h4 className={`text-sm font-semibold ${n.read ? 'text-gray-400' : 'text-white'}`}>{n.title}</h4>
                            <span className="text-[10px] text-gray-500 flex items-center gap-1">
                                <Clock size={10} /> {n.time}
                            </span>
                        </div>
                        <p className="text-xs text-gray-400 leading-relaxed">{n.message}</p>
                    </div>
                    {!n.read && <div className="w-2 h-2 bg-cyan-500 rounded-full mt-2"></div>}
                </div>
            ))}
        </div>
    </div>
  );
};

export default Notifications;