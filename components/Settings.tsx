
import React, { useState, useEffect } from 'react';
import { User, Shield, Volume2, Bell, Smartphone, LogOut, ChevronRight, Database, Brain, Lock, FileDown, Trash2, X, Save, Check, Activity, Sparkles } from 'lucide-react';

interface SettingsProps {
    onUpdateProfile?: (name: string) => void;
    currentPersona: string;
    onUpdatePersona: (persona: string) => void;
}

const Settings: React.FC<SettingsProps> = ({ onUpdateProfile, currentPersona, onUpdatePersona }) => {
  const [activeModal, setActiveModal] = useState<'profile' | 'vault' | null>(null);
  
  const [userProfile, setUserProfile] = useState({ name: 'User', email: 'student@mindscan.ai' });
  const [vaultEnabled, setVaultEnabled] = useState(false);
  const [notifs, setNotifs] = useState(true);

  useEffect(() => {
      const savedName = localStorage.getItem('mindscan_user_name');
      if (savedName) setUserProfile(prev => ({ ...prev, name: savedName }));
      const savedVault = localStorage.getItem('mindscan_vault');
      if (savedVault) setVaultEnabled(savedVault === 'true');
  }, []);

  const handleSaveProfile = () => {
      localStorage.setItem('mindscan_user_name', userProfile.name);
      if (onUpdateProfile) {
          onUpdateProfile(userProfile.name);
      }
      setActiveModal(null);
  };

  const handleToggleVault = () => {
      const newState = !vaultEnabled;
      setVaultEnabled(newState);
      localStorage.setItem('mindscan_vault', String(newState));
  };

  // Components
  const Section = ({ title, children }: { title: string, children: React.ReactNode }) => (
      <div className="mb-8 animate-in slide-in-from-bottom-2 fade-in duration-500">
          <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-4 ml-2 flex items-center gap-2">
              {title}
          </h3>
          <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden divide-y divide-gray-800 shadow-md">
              {children}
          </div>
      </div>
  );

  const SettingItem = ({ 
      icon: Icon, 
      label, 
      value, 
      type = 'arrow', 
      onClick,
      active,
      desc
  }: { 
      icon: any, 
      label: string, 
      value?: string, 
      type?: 'arrow' | 'toggle' | 'select', 
      onClick?: () => void,
      active?: boolean,
      desc?: string
  }) => (
      <button 
        onClick={onClick}
        className="w-full flex items-center justify-between p-4 hover:bg-gray-800/50 transition-colors text-left group relative"
      >
          <div className="flex items-center gap-3">
              <div className={`p-2 rounded-lg transition-colors ${active ? 'bg-cyan-500/20 text-cyan-400' : 'bg-gray-800 text-gray-400 group-hover:text-gray-300'}`}>
                  <Icon size={18} />
              </div>
              <div>
                  <div className={`text-sm font-medium ${active ? 'text-cyan-400' : 'text-gray-200'}`}>{label}</div>
                  {desc && <div className="text-[10px] text-gray-500 mt-0.5">{desc}</div>}
              </div>
          </div>
          <div className="flex items-center gap-2">
              {value && <span className="text-xs text-gray-500">{value}</span>}
              {type === 'arrow' && <ChevronRight size={16} className="text-gray-600" />}
              {type === 'toggle' && (
                  <div className={`w-8 h-4 rounded-full relative transition-colors ${active ? 'bg-cyan-900' : 'bg-gray-700'}`}>
                      <div className={`w-4 h-4 rounded-full absolute top-0 shadow-sm transition-all ${active ? 'right-0 bg-cyan-400' : 'left-0 bg-gray-400'}`}></div>
                  </div>
              )}
              {type === 'select' && active && <Check size={16} className="text-cyan-400" />}
          </div>
      </button>
  );

  return (
    <div className="w-full h-full overflow-y-auto p-6 pb-20 relative custom-scrollbar">
        <header className="mb-8">
            <h1 className="text-2xl font-bold text-white mb-2">Settings</h1>
            <p className="text-gray-400 text-sm">Configure your MindScan experience.</p>
        </header>

        {/* Account Section */}
        <Section title="Identity & Security">
            <SettingItem 
                icon={User} 
                label="Personal Info" 
                desc="Update name and contact details"
                value={userProfile.name} 
                onClick={() => setActiveModal('profile')} 
            />
            <SettingItem 
                icon={Shield} 
                label="Privacy Vault" 
                desc="Biometric lock for long-term memories"
                value={vaultEnabled ? "Active" : "Off"} 
                type="toggle"
                active={vaultEnabled}
                onClick={() => setActiveModal('vault')}
            />
        </Section>

        {/* Persona Tuning */}
        <Section title="Brain Configuration">
            <SettingItem 
                icon={Brain} 
                label="English Tutor" 
                desc="Friendly, educational, uses analogies."
                type="select" 
                active={currentPersona === 'tutor'}
                onClick={() => onUpdatePersona('tutor')}
            />
            <SettingItem 
                icon={Sparkles} 
                label="Strict Professional" 
                desc="Concise, formal, high precision."
                type="select" 
                active={currentPersona === 'pro'}
                onClick={() => onUpdatePersona('pro')}
            />
             <SettingItem 
                icon={Smartphone} 
                label="Casual Friend" 
                desc="Relaxed, slang-friendly, chatty."
                type="select" 
                active={currentPersona === 'friend'}
                onClick={() => onUpdatePersona('friend')}
            />
        </Section>

        {/* System */}
        <Section title="System & Data">
            <SettingItem 
                icon={Bell} 
                label="Notifications" 
                type="toggle" 
                active={notifs}
                onClick={() => setNotifs(!notifs)}
            />
            <SettingItem 
                icon={FileDown} 
                label="Export Chat History" 
                desc="Download conversations as JSON"
                onClick={() => {
                    const blob = new Blob([JSON.stringify({ user: userProfile.name, date: new Date() }, null, 2)], { type: "application/json" });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = "mindscan_history.json";
                    a.click();
                }}
            />
            <button 
                onClick={() => {
                   if(confirm("Are you sure? This will clear all local memory caches.")) {
                       localStorage.clear();
                       alert("Cache cleared. Please reload.");
                   }
                }}
                className="w-full flex items-center gap-3 p-4 hover:bg-red-900/10 transition-colors text-left group border-t border-gray-800"
            >
                <div className="p-2 bg-gray-800 rounded-lg text-gray-400 group-hover:text-red-400 transition-colors">
                   <Trash2 size={18} />
                </div>
                <div>
                    <div className="text-sm font-medium text-gray-200 group-hover:text-red-400">Clear Memory Cache</div>
                    <div className="text-[10px] text-gray-500">Frees up local storage space</div>
                </div>
            </button>
        </Section>

        <Section title="Danger Zone">
            <button 
                onClick={() => window.location.reload()}
                className="w-full flex items-center gap-3 p-4 text-red-400 hover:bg-red-900/10 transition-colors text-left"
            >
                <div className="p-2 bg-red-900/20 rounded-lg">
                   <LogOut size={18} />
                </div>
                <span className="text-sm font-medium">Reboot System</span>
            </button>
        </Section>

        <div className="text-center mt-12 mb-8">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gray-800 border border-gray-700">
                <Activity size={12} className="text-green-400 animate-pulse" />
                <p className="text-xs text-gray-400 font-mono">MindScan OS v2.1.0 • Gemini Flash</p>
            </div>
        </div>

        {/* --- MODALS --- */}

        {/* Profile Modal */}
        {activeModal === 'profile' && (
            <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
                <div className="bg-gray-900 border border-gray-700 rounded-2xl w-full max-w-sm p-6 shadow-2xl animate-in zoom-in-95">
                    <div className="flex justify-between items-center mb-6">
                        <h3 className="text-lg font-bold text-white flex items-center gap-2"><User size={20} /> Edit Profile</h3>
                        <button onClick={() => setActiveModal(null)} className="text-gray-400 hover:text-white"><X size={20} /></button>
                    </div>
                    <div className="space-y-4">
                        <div>
                            <label className="text-xs text-gray-500 uppercase font-bold block mb-1">Display Name</label>
                            <input 
                                value={userProfile.name}
                                onChange={(e) => setUserProfile({...userProfile, name: e.target.value})}
                                className="w-full bg-gray-800 border border-gray-700 rounded-lg p-3 text-white focus:border-cyan-500 outline-none"
                            />
                        </div>
                        <div>
                            <label className="text-xs text-gray-500 uppercase font-bold block mb-1">Email ID</label>
                            <input 
                                value={userProfile.email}
                                onChange={(e) => setUserProfile({...userProfile, email: e.target.value})}
                                className="w-full bg-gray-800 border border-gray-700 rounded-lg p-3 text-white focus:border-cyan-500 outline-none"
                            />
                        </div>
                        <button 
                            onClick={handleSaveProfile}
                            className="w-full py-3 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl font-bold mt-2 flex items-center justify-center gap-2 transition-all"
                        >
                            <Save size={18} /> Save Changes
                        </button>
                    </div>
                </div>
            </div>
        )}

        {/* Vault Modal */}
        {activeModal === 'vault' && (
            <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
                <div className="bg-gray-900 border border-gray-700 rounded-2xl w-full max-w-sm p-6 shadow-2xl animate-in zoom-in-95">
                    <div className="flex justify-between items-center mb-4">
                        <h3 className="text-lg font-bold text-white flex items-center gap-2"><Lock size={20} className="text-yellow-400" /> Privacy Vault</h3>
                        <button onClick={() => setActiveModal(null)} className="text-gray-400 hover:text-white"><X size={20} /></button>
                    </div>
                    
                    <div className="bg-gray-800/50 p-4 rounded-lg mb-6 text-sm text-gray-300 leading-relaxed border border-gray-700">
                        MindScan Vault encrypts your long-term memories (Memories Cortex) using a simulated secure enclave.
                        <br/><br/>
                        <span className="text-yellow-500 text-xs font-bold">Status: {vaultEnabled ? "SECURE" : "UNLOCKED"}</span>
                    </div>

                    <div className="flex items-center justify-between p-4 bg-gray-800 rounded-xl mb-4 cursor-pointer hover:bg-gray-700 transition-colors" onClick={handleToggleVault}>
                        <span className="font-medium text-sm text-white">Biometric Lock</span>
                        <div className={`w-12 h-6 rounded-full relative transition-colors ${vaultEnabled ? 'bg-green-500' : 'bg-gray-600'}`}>
                             <div className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-all ${vaultEnabled ? 'right-1' : 'left-1'}`}></div>
                        </div>
                    </div>

                    <button 
                        onClick={() => setActiveModal(null)}
                        className="w-full py-3 bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-400 rounded-xl font-bold border border-cyan-500/30"
                    >
                        Close
                    </button>
                </div>
            </div>
        )}
    </div>
  );
};

export default Settings;
