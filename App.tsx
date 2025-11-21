
import React, { useState, useEffect } from 'react';
import { AppMode, Message, Task, AuditEntry } from './types';
import { initializeGemini } from './services/geminiService';
import Dashboard from './components/Dashboard';
import ChatInterface from './components/ChatInterface';
import LiveVoiceMode from './components/LiveVoiceMode';
import MemoryGraph from './components/MemoryGraph';
import AuditTimeline from './components/AuditTimeline';
import Settings from './components/Settings';
import Notifications from './components/Notifications';
import { LayoutDashboard, MessageSquare, Mic, BrainCircuit, Menu, X, Settings as SettingsIcon, Bell } from 'lucide-react';

const App: React.FC = () => {
  const [hasKey, setHasKey] = useState<boolean>(false);
  const [mode, setMode] = useState<AppMode>(AppMode.DASHBOARD);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [auditLogs, setAuditLogs] = useState<AuditEntry[]>([]);
  
  // Lifted State for User Profile & Persona
  const [userName, setUserName] = useState<string>('User');
  const [persona, setPersona] = useState<string>('tutor');
  
  const [tasks, setTasks] = useState<Task[]>([
      { id: '1', title: 'Physics Homework', status: 'pending', category: 'study' },
      { id: '2', title: 'Call Mom', status: 'completed', category: 'personal' }
  ]);

  const addAuditLog = (action: string, target: string) => {
      const newLog: AuditEntry = {
          id: Date.now().toString(),
          action,
          target,
          timestamp: Date.now(),
          status: 'success'
      };
      setAuditLogs(prev => [newLog, ...prev]);
  };

  const handleAddTask = (task: Task) => {
      setTasks(prev => [task, ...prev]);
      addAuditLog('create_reminder', task.title);
  };

  // Initialize API Key & Profile
  useEffect(() => {
      // Load Profile & Persona
      const savedName = localStorage.getItem('mindscan_user_name');
      if (savedName) setUserName(savedName);

      const savedPersona = localStorage.getItem('mindscan_persona');
      if (savedPersona) setPersona(savedPersona);

      const init = async () => {
          if ((window as any).aistudio) {
              try {
                  const selected = await (window as any).aistudio.hasSelectedApiKey();
                  if (selected) {
                      if (process.env.API_KEY) {
                         initializeGemini(process.env.API_KEY);
                         setHasKey(true);
                      }
                      return;
                  }
              } catch (e) {
                  console.error("AIStudio check failed", e);
              }
          }
          
          if (process.env.API_KEY) {
              setHasKey(true);
              initializeGemini(process.env.API_KEY);
          }
      }
      init();
  }, []);

  const handleSelectKey = async () => {
      if ((window as any).aistudio) {
          try {
             await (window as any).aistudio.openSelectKey();
             const hasKeyNow = await (window as any).aistudio.hasSelectedApiKey();
             if (hasKeyNow || process.env.API_KEY) {
                setHasKey(true);
                if (process.env.API_KEY) {
                    initializeGemini(process.env.API_KEY);
                }
             }
          } catch (e) {
             console.error("Key selection error", e);
          }
      }
  };

  const handleUpdatePersona = (newPersona: string) => {
      setPersona(newPersona);
      localStorage.setItem('mindscan_persona', newPersona);
  };

  const NavItem = ({ targetMode, icon: Icon, label }: { targetMode: AppMode, icon: any, label: string }) => (
    <button 
        onClick={() => { setMode(targetMode); setIsSidebarOpen(false); }}
        className={`flex items-center gap-3 w-full p-3 rounded-xl transition-all mb-1 ${
            mode === targetMode 
            ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/50' 
            : 'text-gray-400 hover:bg-gray-800 hover:text-white'
        }`}
    >
        <Icon size={20} />
        <span className="font-medium text-sm">{label}</span>
    </button>
  );

  if (!hasKey) {
      return (
          <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4">
              <div className="max-w-md w-full bg-gray-900 rounded-2xl border border-gray-800 p-8 shadow-2xl text-center">
                  <div className="flex justify-center mb-6">
                      <div className="w-16 h-16 bg-cyan-500 rounded-full animate-pulse flex items-center justify-center shadow-[0_0_30px_rgba(6,182,212,0.6)]">
                          <BrainCircuit className="text-white" size={32} />
                      </div>
                  </div>
                  <h1 className="text-2xl font-bold text-white mb-2">MindScan AI</h1>
                  <p className="text-gray-400 mb-8">
                      To activate your neural link, please select a Google Cloud Project with the Gemini API enabled.
                  </p>
                  
                  <button 
                      onClick={handleSelectKey}
                      className="w-full bg-cyan-600 hover:bg-cyan-500 text-white font-bold py-3 px-4 rounded-lg transition-all shadow-lg shadow-cyan-500/30 mb-4"
                  >
                      Select API Key
                  </button>

                  <p className="text-xs text-gray-600">
                      Note: You must use a paid project. See <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noreferrer" className="text-cyan-500 underline">Billing Documentation</a>.
                  </p>
              </div>
          </div>
      )
  }

  return (
    <div className="flex h-screen bg-gray-950 text-white overflow-hidden relative font-sans">
      
      {isSidebarOpen && (
          <div className="fixed inset-0 bg-black/80 z-40 md:hidden backdrop-blur-sm" onClick={() => setIsSidebarOpen(false)}></div>
      )}

      <aside className={`
          fixed md:relative z-50 w-64 h-full bg-gray-900 border-r border-gray-800 flex flex-col p-4 transition-transform duration-300
          ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
      `}>
        <div className="flex items-center gap-3 mb-8 px-2">
            <div className="w-8 h-8 bg-gradient-to-br from-cyan-500 to-purple-600 rounded-lg flex items-center justify-center shadow-lg shadow-cyan-500/20">
                <BrainCircuit size={18} className="text-white" />
            </div>
            <span className="font-bold text-xl tracking-tight">MindScan</span>
            <button onClick={() => setIsSidebarOpen(false)} className="md:hidden ml-auto text-gray-400"><X size={20} /></button>
        </div>

        <nav className="flex-1">
            <div className="space-y-1 mb-6">
                <h3 className="px-3 text-xs font-bold text-gray-600 uppercase tracking-widest mb-2">Main</h3>
                <NavItem targetMode={AppMode.DASHBOARD} icon={LayoutDashboard} label="Dashboard" />
                <NavItem targetMode={AppMode.CHAT} icon={MessageSquare} label="Chat & Scan" />
                <NavItem targetMode={AppMode.LIVE_VOICE} icon={Mic} label="Live Voice" />
                <NavItem targetMode={AppMode.MEMORY} icon={BrainCircuit} label="Memory Cortex" />
            </div>
            <div className="space-y-1">
                <h3 className="px-3 text-xs font-bold text-gray-600 uppercase tracking-widest mb-2">System</h3>
                <NavItem targetMode={AppMode.NOTIFICATIONS} icon={Bell} label="Notifications" />
                <NavItem targetMode={AppMode.SETTINGS} icon={SettingsIcon} label="Settings" />
            </div>
        </nav>

        <div className="mt-auto pt-4 border-t border-gray-800">
            <div className="flex items-center gap-3 p-2 bg-gray-800/50 rounded-xl">
                <img src="https://picsum.photos/id/64/200/200" alt="User" className="w-9 h-9 rounded-full border border-gray-600" />
                <div>
                    <p className="text-xs font-semibold truncate max-w-[100px]">{userName}</p>
                    <p className="text-[10px] text-green-400 flex items-center gap-1">
                        <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse"></span> Connected
                    </p>
                </div>
            </div>
        </div>
      </aside>

      <main className="flex-1 flex flex-col h-full relative w-full bg-gray-950">
        <div className="md:hidden h-14 border-b border-gray-800 flex items-center justify-between px-4 bg-gray-900/90 backdrop-blur shrink-0">
            <div className="flex items-center gap-2">
                <div className="w-6 h-6 bg-cyan-500 rounded flex items-center justify-center">
                    <BrainCircuit size={14} />
                </div>
                <span className="font-bold">MindScan</span>
            </div>
            <button onClick={() => setIsSidebarOpen(true)} className="text-gray-300">
                <Menu size={24} />
            </button>
        </div>

        <div className="flex-1 overflow-hidden relative">
            <div className="absolute inset-0 p-4 md:p-0 max-w-5xl mx-auto w-full h-full">
                {mode === AppMode.DASHBOARD && (
                    <Dashboard 
                        tasks={tasks} 
                        userName={userName} 
                        onNavigate={(view) => setMode(view as AppMode)}
                        onAddTask={handleAddTask}
                    />
                )}
                
                {mode === AppMode.CHAT && (
                    <div className="h-full bg-gray-900 md:rounded-2xl border-x border-gray-800 overflow-hidden shadow-xl">
                        <ChatInterface 
                            messages={messages} 
                            setMessages={setMessages} 
                            onAddAudit={addAuditLog}
                            persona={persona}
                        />
                    </div>
                )}

                {mode === AppMode.LIVE_VOICE && (
                    <div className="h-full flex flex-col items-center justify-center">
                        <LiveVoiceMode 
                            onClose={() => setMode(AppMode.DASHBOARD)} 
                            userName={userName}
                            persona={persona}
                        />
                    </div>
                )}

                {mode === AppMode.MEMORY && (
                    <div className="h-full overflow-y-auto p-4 md:p-6 custom-scrollbar">
                        <header className="mb-6">
                            <h2 className="text-2xl font-bold text-cyan-400">Neural Graph</h2>
                            <p className="text-sm text-gray-500">Visualizing long-term knowledge clusters.</p>
                        </header>
                        <MemoryGraph />
                        
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
                            <div className="lg:col-span-1">
                                <div className="p-4 bg-gray-900 border border-gray-800 rounded-xl h-full">
                                    <h3 className="font-bold mb-4 text-green-400 text-sm uppercase tracking-wider">Context State</h3>
                                    <ul className="text-sm text-gray-400 space-y-2">
                                        <li className="flex items-center gap-2"><span className="w-1.5 h-1.5 bg-green-500 rounded-full"></span> Mode: Academic Focus</li>
                                        <li className="flex items-center gap-2"><span className="w-1.5 h-1.5 bg-green-500 rounded-full"></span> Persona: {persona.charAt(0).toUpperCase() + persona.slice(1)}</li>
                                        <li className="flex items-center gap-2"><span className="w-1.5 h-1.5 bg-green-500 rounded-full"></span> Language: English</li>
                                    </ul>
                                </div>
                            </div>
                            <div className="lg:col-span-2">
                                <div className="p-4 bg-gray-900 border border-gray-800 rounded-xl h-full">
                                    <AuditTimeline 
                                        entries={auditLogs} 
                                        onUndo={(id) => console.log("Undo", id)} 
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {mode === AppMode.SETTINGS && (
                    <Settings 
                        onUpdateProfile={(name) => setUserName(name)} 
                        currentPersona={persona}
                        onUpdatePersona={handleUpdatePersona}
                    />
                )}
                
                {mode === AppMode.NOTIFICATIONS && <Notifications />}
            </div>
        </div>
      </main>

      {mode !== AppMode.LIVE_VOICE && (
        <button 
            onClick={() => setMode(AppMode.LIVE_VOICE)}
            className="md:hidden fixed bottom-6 right-6 w-14 h-14 bg-cyan-500 hover:bg-cyan-400 rounded-full flex items-center justify-center shadow-[0_0_20px_rgba(6,182,212,0.5)] z-30 transition-transform active:scale-95"
        >
            <Mic className="text-white" size={28} />
        </button>
      )}
    </div>
  );
};

export default App;
