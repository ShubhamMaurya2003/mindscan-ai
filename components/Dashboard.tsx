
import React, { useEffect, useState, useCallback } from 'react';
import { Task, AppNotification } from '../types';
import { Clock, BookOpen, BrainCircuit, RefreshCw, Zap, ScanLine, Mic, Bell, Calendar, Plus, X } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { generateDailySummary } from '../services/geminiService';

interface DashboardProps {
  tasks: Task[];
  userName: string;
  onNavigate: (view: string) => void;
  onAddTask: (task: Task) => void;
}

interface SummaryItem {
    text: string;
    category: 'task' | 'tip' | 'weather';
}

const Dashboard: React.FC<DashboardProps> = ({ tasks, userName, onNavigate, onAddTask }) => {
  const [summaryItems, setSummaryItems] = useState<SummaryItem[]>([]);
  const [isLoadingSummary, setIsLoadingSummary] = useState(true);
  const [showReminderModal, setShowReminderModal] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskCategory, setNewTaskCategory] = useState<'study'|'work'|'personal'>('study');

  const [notifications, setNotifications] = useState<AppNotification[]>([
      { id: '1', title: 'System Update', message: 'MindScan capabilities upgraded.', time: '2m ago', type: 'info', read: false },
      { id: '2', title: 'Study Reminder', message: 'Physics revision due in 1 hour.', time: '30m ago', type: 'alert', read: false }
  ]);
  
  const completed = tasks.filter(t => t.status === 'completed').length;
  const pending = tasks.length - completed;
  
  const data = [
    { name: 'Completed', value: completed },
    { name: 'Pending', value: pending },
  ];

  const COLORS = ['#10b981', '#3b82f6'];

  const fetchSummary = useCallback(async () => {
      setIsLoadingSummary(true);
      try {
          const data = await generateDailySummary(userName, tasks);
          if (data && data.length > 0) {
              setSummaryItems(data as SummaryItem[]);
          }
      } catch (e) {
          console.error("Summary fetch failed", e);
      } finally {
          setIsLoadingSummary(false);
      }
  }, [userName, tasks]);

  useEffect(() => {
      fetchSummary();
  }, [fetchSummary]);

  const handleAddTaskSubmit = () => {
      if (!newTaskTitle.trim()) return;
      const task: Task = {
          id: Date.now().toString(),
          title: newTaskTitle,
          status: 'pending',
          category: newTaskCategory,
          dueDate: new Date().toISOString()
      };
      onAddTask(task);
      setNewTaskTitle('');
      setShowReminderModal(false);
  };

  const QuickActionTile = ({ icon: Icon, title, subtitle, onClick, colorClass }: any) => (
      <button 
        onClick={onClick} 
        className={`p-4 rounded-xl border border-gray-700/50 hover:border-${colorClass}-500/50 bg-gradient-to-br from-gray-800/50 to-gray-900 transition-all group text-left relative overflow-hidden`}
      >
          <div className={`absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity text-${colorClass}-400`}>
              <Icon size={64} />
          </div>
          <div className={`bg-${colorClass}-500/20 w-10 h-10 rounded-full flex items-center justify-center text-${colorClass}-400 mb-3 group-hover:bg-${colorClass}-500 group-hover:text-white transition-colors`}>
              <Icon size={20} />
          </div>
          <p className="font-semibold text-sm text-gray-200">{title}</p>
          <p className="text-xs text-gray-500 group-hover:text-gray-400">{subtitle}</p>
      </button>
  );

  return (
    <div className="w-full h-full overflow-y-auto pb-20 custom-scrollbar relative">
      {/* Modal Overlay */}
      {showReminderModal && (
          <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
              <div className="bg-gray-900 border border-gray-700 rounded-2xl w-full max-w-sm p-6 shadow-2xl">
                  <div className="flex justify-between items-center mb-4">
                      <h3 className="text-lg font-bold text-white">Add Reminder</h3>
                      <button onClick={() => setShowReminderModal(false)} className="text-gray-400 hover:text-white">
                          <X size={20} />
                      </button>
                  </div>
                  <div className="space-y-4">
                      <div>
                          <label className="text-xs text-gray-500 uppercase font-bold block mb-1">Task Title</label>
                          <input 
                              autoFocus
                              value={newTaskTitle}
                              onChange={(e) => setNewTaskTitle(e.target.value)}
                              className="w-full bg-gray-800 border border-gray-700 rounded-lg p-3 text-white focus:outline-none focus:border-cyan-500"
                              placeholder="e.g. Revise Chapter 4"
                          />
                      </div>
                      <div>
                          <label className="text-xs text-gray-500 uppercase font-bold block mb-1">Category</label>
                          <div className="flex gap-2">
                              {['study', 'work', 'personal'].map(cat => (
                                  <button 
                                    key={cat}
                                    onClick={() => setNewTaskCategory(cat as any)}
                                    className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize transition-colors ${newTaskCategory === cat ? 'bg-cyan-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}
                                  >
                                      {cat}
                                  </button>
                              ))}
                          </div>
                      </div>
                      <button 
                          onClick={handleAddTaskSubmit}
                          disabled={!newTaskTitle.trim()}
                          className={`w-full py-3 rounded-xl font-bold transition-all mt-2 ${newTaskTitle.trim() ? 'bg-cyan-600 hover:bg-cyan-500 text-white' : 'bg-gray-800 text-gray-500'}`}
                      >
                          Create Reminder
                      </button>
                  </div>
              </div>
          </div>
      )}

      {/* Live Status Bar */}
      <div className="flex items-center justify-between mb-6 bg-gray-900/50 border border-gray-800 rounded-lg p-2 px-4 backdrop-blur-md sticky top-0 z-30 shadow-sm">
          <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                  <span className="text-xs font-mono text-gray-400">ONLINE</span>
              </div>
              <div className="h-3 w-[1px] bg-gray-700"></div>
              <span className="text-xs font-mono text-gray-500">MEMORY: SYNCED</span>
          </div>
          <button onClick={() => onNavigate('NOTIFICATIONS')} className="relative text-gray-400 hover:text-cyan-400 transition-colors">
              <Bell size={16} />
              {notifications.some(n => !n.read) && <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-red-500 rounded-full"></span>}
          </button>
      </div>

      <header className="mb-6">
        <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 to-purple-500">
          Hello, {userName}
        </h1>
        <p className="text-gray-400 mt-1 text-sm">Ready to learn something new today?</p>
      </header>

      {/* Daily Summary Card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <div className="lg:col-span-2 bg-gray-800/50 border border-gray-700 rounded-xl p-5 backdrop-blur-sm flex flex-col relative overflow-hidden group">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-cyan-500 to-purple-500 opacity-50"></div>
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-cyan-300 flex items-center gap-2">
                    <Zap size={18} className="text-yellow-400" /> Daily Briefing
                </h3>
                <button 
                    onClick={fetchSummary}
                    disabled={isLoadingSummary}
                    className={`p-1.5 rounded-full hover:bg-gray-700 text-gray-400 transition-all ${isLoadingSummary ? 'animate-spin' : ''}`}
                >
                    <RefreshCw size={14} />
                </button>
            </div>
            
            {isLoadingSummary ? (
                <div className="space-y-3 flex-1">
                    <div className="h-4 bg-gray-700/50 rounded animate-pulse w-3/4"></div>
                    <div className="h-4 bg-gray-700/50 rounded animate-pulse w-1/2"></div>
                    <div className="h-4 bg-gray-700/50 rounded animate-pulse w-2/3"></div>
                </div>
            ) : (
                <ul className="space-y-4 text-sm text-gray-300 flex-1">
                    {summaryItems.map((item, index) => (
                        <li key={index} className="flex items-start gap-3">
                            <span className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 shadow-[0_0_5px] ${
                                item.category === 'task' ? 'bg-cyan-400 shadow-cyan-400' :
                                item.category === 'tip' ? 'bg-purple-400 shadow-purple-400' :
                                'bg-yellow-400 shadow-yellow-400'
                            }`}></span>
                            <span className="leading-relaxed">{item.text}</span>
                        </li>
                    ))}
                </ul>
            )}
        </div>

        {/* Focus Stats */}
        <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-5 backdrop-blur-sm flex flex-col justify-between">
            <div>
                <h3 className="text-lg font-semibold text-purple-300 flex items-center gap-2 mb-1">
                    <BrainCircuit size={18} /> Focus
                </h3>
                <p className="text-gray-400 text-xs">Task Completion Rate</p>
            </div>
            <div className="flex items-center justify-center h-32">
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie
                            data={data}
                            cx="50%"
                            cy="50%"
                            innerRadius={35}
                            outerRadius={50}
                            paddingAngle={5}
                            dataKey="value"
                            stroke="none"
                        >
                            {data.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                        </Pie>
                    </PieChart>
                </ResponsiveContainer>
                <div className="absolute text-2xl font-bold text-white">{Math.round((completed / (tasks.length || 1)) * 100)}%</div>
            </div>
        </div>
      </div>

      {/* Quick Actions */}
      <h2 className="text-xs uppercase tracking-widest text-gray-500 font-bold mb-4">Quick Actions</h2>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <QuickActionTile 
              icon={ScanLine} 
              title="Scan Now" 
              subtitle="OCR & Explain" 
              onClick={() => onNavigate('CHAT')} 
              colorClass="cyan" 
          />
          <QuickActionTile 
              icon={Mic} 
              title="Live Voice" 
              subtitle="Conversational Mode" 
              onClick={() => onNavigate('LIVE_VOICE')} 
              colorClass="purple" 
          />
          <QuickActionTile 
              icon={Clock} 
              title="Add Reminder" 
              subtitle="Schedule Task" 
              onClick={() => setShowReminderModal(true)}
              colorClass="green" 
          />
          <QuickActionTile 
              icon={BookOpen} 
              title="Memory" 
              subtitle="View Knowledge" 
              onClick={() => onNavigate('MEMORY')} 
              colorClass="yellow" 
          />
      </div>
    </div>
  );
};

export default Dashboard;
