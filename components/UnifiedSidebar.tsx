
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import { BoxSelect, ChevronDown, FastForward, Grab, History, Info, Key, LayoutGrid, Loader2, MousePointer2, RotateCcw, Scan, Send, Settings2, Thermometer, ThumbsDown, ThumbsUp, Trophy, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { LogOverlay } from '../App';
import { DetectedItem, DetectType, LogEntry, Provider } from '../types';

interface UnifiedSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  onSend: (prompt: string, type: DetectType, temperature: number, enableThinking: boolean, modelId: string, provider: Provider) => void;
  onPickup: () => void;
  isLoading: boolean;
  hasDetectedItems: boolean;
  logs: LogEntry[];
  onOpenLog: (log: LogEntry) => void;
  isDarkMode: boolean;
  isPickingUp?: boolean;
  playbackSpeed?: number;
  onRatePerformance: (logId: string, performance: 'success' | 'partial' | 'failure') => void;
}

type Tab = 'logic' | 'history' | 'leaderboard' | 'keys';

export function UnifiedSidebar({ 
  isOpen, onClose, onSend, onPickup, isLoading, hasDetectedItems, logs, onOpenLog, isDarkMode, isPickingUp = false, playbackSpeed = 1, onRatePerformance
}: UnifiedSidebarProps) {
  const [activeTab, setActiveTab] = useState<Tab>('logic');
  const [prompt, setPrompt] = useState('red cubes');
  const [type, setType] = useState<DetectType>('2D bounding boxes');
  const [temperature, setTemperature] = useState(0.1);
  const [enableThinking, setEnableThinking] = useState(true);
  const [provider, setProvider] = useState<Provider>('google');
  const [modelId, setModelId] = useState('gemini-robotics-er-1.5-preview');
  
  const [keys, setKeys] = useState({ google: '', openai: '', openrouter: '' });

  useEffect(() => {
    const saved = localStorage.getItem('robotics_api_keys');
    if (saved) setKeys(JSON.parse(saved));
  }, []);

  const saveKeys = (newKeys: typeof keys) => {
    setKeys(newKeys);
    localStorage.setItem('robotics_api_keys', JSON.stringify(newKeys));
  };

  const getLeaderboard = () => {
    const stats: Record<string, { total: number, success: number }> = {};
    logs.forEach(log => {
      const key = `${log.provider}:${log.model}`;
      if (!stats[key]) stats[key] = { total: 0, success: 0 };
      stats[key].total++;
      if (log.performance === 'success') stats[key].success++;
    });
    return Object.entries(stats)
      .map(([id, s]) => ({ id, rate: (s.success / s.total) * 100, total: s.total }))
      .sort((a, b) => b.rate - a.rate);
  };

  const isKeyAvailable = () => {
    if (provider === 'google') return !!(keys.google || process.env.API_KEY);
    if (provider === 'openai') return !!keys.openai;
    if (provider === 'openrouter') return !!keys.openrouter;
    return false;
  };

  if (!isOpen) return null;

  const providerModels: Record<Provider, string[]> = {
    google: ['gemini-robotics-er-1.5-preview', 'gemini-3-flash-preview', 'gemini-3-pro-preview'],
    openai: ['gpt-4o', 'gpt-4o-mini'],
    openrouter: ['anthropic/claude-3.5-sonnet', 'meta-llama/llama-3.1-405b']
  };

  const panelBase = isDarkMode ? "bg-slate-900/80 border-white/10 text-slate-100 shadow-slate-950/40" : "bg-white/70 border-white/80 text-slate-800 shadow-slate-200/40";
  const headerBorder = isDarkMode ? "border-white/5 bg-white/5" : "border-slate-100 bg-white/40";
  const inputBg = isDarkMode ? "bg-slate-950 border-white/5 text-slate-100 shadow-none" : "bg-white/50 border-slate-200 text-slate-800 shadow-inner";
  const tabActive = isDarkMode ? "text-indigo-400 border-indigo-400" : "text-indigo-600 border-indigo-600";

  return (
    <div className={`absolute top-4 bottom-4 left-4 right-4 min-[660px]:left-auto min-[660px]:top-10 min-[660px]:right-10 min-[660px]:bottom-10 min-[660px]:w-96 glass-panel rounded-[2.5rem] flex flex-col z-40 overflow-hidden shadow-2xl transition-all border border-white/20 ${panelBase}`}>
      
      {/* Navigation Tabs */}
      <div className={`flex border-b shrink-0 ${headerBorder}`}>
        {(['logic', 'history', 'leaderboard', 'keys'] as Tab[]).map((tab) => (
          <button key={tab} onClick={() => setActiveTab(tab)} className={`flex-1 py-4 text-[10px] font-bold uppercase tracking-widest border-b-2 transition-all flex flex-col items-center gap-1 ${activeTab === tab ? tabActive : 'border-transparent text-slate-400 hover:text-slate-200'}`}>
            {tab === 'logic' && <LayoutGrid className="w-4 h-4" />}
            {tab === 'history' && <History className="w-4 h-4" />}
            {tab === 'leaderboard' && <Trophy className="w-4 h-4" />}
            {tab === 'keys' && <Key className="w-4 h-4" />}
            <span className="hidden min-[660px]:block">{tab}</span>
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-6">
        {activeTab === 'logic' && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2">
            <section className="space-y-3">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Model Config</label>
              <div className="flex gap-2">
                {(['google', 'openai', 'openrouter'] as Provider[]).map(p => (
                  <button key={p} onClick={() => { setProvider(p); setModelId(providerModels[p][0]); }} className={`flex-1 py-2 rounded-xl text-[9px] font-bold uppercase border transition-all ${provider === p ? (isDarkMode ? 'bg-indigo-600 border-indigo-500 text-white' : 'bg-indigo-600 border-indigo-500 text-white') : (isDarkMode ? 'bg-slate-800 border-white/5 text-slate-400' : 'bg-white border-slate-200 text-slate-600')}`}>{p}</button>
                ))}
              </div>
              <select value={modelId} onChange={(e) => setModelId(e.target.value)} className={`w-full rounded-xl border px-3 py-2.5 text-xs font-bold focus:outline-none transition-colors ${inputBg}`}>
                {providerModels[provider].map(m => <option key={m} value={m}>{m}</option>)}
              </select>
            </section>

            <section className="space-y-3">
               <div className={`p-1.5 rounded-2xl flex gap-1 border ${isDarkMode ? 'bg-slate-800/40 border-white/5' : 'bg-slate-100/50 border-slate-200/50'}`}>
                  {(['2D bounding boxes', 'Segmentation masks', 'Points'] as DetectType[]).map((t) => (
                    <button key={t} onClick={() => setType(t)} className={`flex-1 py-3 rounded-xl flex flex-col items-center gap-1 transition-all ${type === t ? (isDarkMode ? 'bg-slate-700 text-indigo-400' : 'bg-white text-indigo-600 shadow-sm') : 'text-slate-500'}`}>
                      {t === '2D bounding boxes' && <BoxSelect className="w-4 h-4" />}
                      {t === 'Segmentation masks' && <Scan className="w-4 h-4" />}
                      {t === 'Points' && <MousePointer2 className="w-4 h-4" />}
                      <span className="text-[8px] font-bold uppercase">{t.split(' ')[0]}</span>
                    </button>
                  ))}
               </div>
            </section>

            <section className="space-y-4">
              <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} className={`w-full rounded-2xl px-4 py-3 text-sm focus:outline-none transition-all h-24 border ${inputBg}`} placeholder="Describe target objects..." />
              <div className="flex gap-3">
                <button 
                  onClick={() => onSend(prompt, type, temperature, enableThinking, modelId, provider)} 
                  disabled={isLoading || !isKeyAvailable()} 
                  className={`flex-1 py-4 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 transition-all ${isLoading || !isKeyAvailable() ? 'bg-slate-800 text-slate-600 cursor-not-allowed opacity-50' : 'bg-slate-900 text-white hover:bg-black dark:bg-slate-100 dark:text-slate-900'}`}
                >
                  {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />} Detect
                </button>
                <button onClick={onPickup} disabled={!hasDetectedItems || isLoading} className={`flex-1 py-4 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 transition-all ${hasDetectedItems ? 'bg-indigo-600 text-white shadow-xl' : 'bg-slate-800 text-slate-600'}`}><Grab className="w-4 h-4" /> Pickup</button>
              </div>
              {!isKeyAvailable() && (
                <p className="text-[10px] text-center text-amber-500 font-medium animate-pulse">Missing API key for {provider}. Add it in the Keys tab.</p>
              )}
            </section>
          </div>
        )}

        {activeTab === 'history' && (
          <div className="space-y-4 animate-in fade-in slide-in-from-right-4">
            {logs.length === 0 ? <div className="text-center py-20 text-slate-500 italic text-sm">No trials recorded</div> : logs.map(log => (
              <div key={log.id} onClick={() => onOpenLog(log)} className={`group flex gap-4 p-3 border rounded-2xl transition-all cursor-pointer ${isDarkMode ? 'bg-white/5 border-white/5 hover:bg-white/10' : 'bg-white/40 border-slate-100 hover:shadow-md'}`}>
                <div className="relative w-16 h-16 rounded-xl overflow-hidden border border-white/10 shrink-0"><img src={log.imageSrc} className="w-full h-full object-cover" /><LogOverlay log={log} /></div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-center mb-1">
                    <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded uppercase ${isDarkMode ? 'bg-indigo-500/20 text-indigo-400' : 'bg-indigo-50 text-indigo-600'}`}>{log.provider}</span>
                    <div className="flex gap-1">
                      <button onClick={(e) => { e.stopPropagation(); onRatePerformance(log.id, 'success'); }} className={`p-1 rounded ${log.performance === 'success' ? 'bg-green-500 text-white' : 'text-slate-500'}`}><ThumbsUp className="w-3 h-3" /></button>
                      <button onClick={(e) => { e.stopPropagation(); onRatePerformance(log.id, 'failure'); }} className={`p-1 rounded ${log.performance === 'failure' ? 'bg-red-500 text-white' : 'text-slate-500'}`}><ThumbsDown className="w-3 h-3" /></button>
                    </div>
                  </div>
                  <p className="text-[11px] font-bold truncate">{log.model}</p>
                  <p className="text-[9px] text-slate-400 truncate mt-0.5">{log.prompt}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'leaderboard' && (
          <div className="space-y-6 animate-in fade-in slide-in-from-top-4">
            <h3 className="text-center text-indigo-400 font-bold tracking-tighter text-2xl">Model Leaderboard</h3>
            <div className="space-y-4">
              {getLeaderboard().length === 0 ? <p className="text-center text-slate-500 text-xs py-10">Rate some logs to see stats</p> : getLeaderboard().map((m, i) => (
                <div key={m.id} className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-white/5 border-white/5' : 'bg-white border-slate-100 shadow-sm'}`}>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-[10px] font-black uppercase text-slate-400">{i + 1}. {m.id.split(':')[0]}</span>
                    <span className="text-[10px] font-mono text-indigo-400">{m.rate.toFixed(0)}% Accuracy</span>
                  </div>
                  <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full bg-indigo-500 transition-all duration-1000" style={{ width: `${m.rate}%` }} />
                  </div>
                  <div className="mt-2 flex justify-between text-[8px] text-slate-500 font-bold uppercase tracking-widest">
                    <span>{m.id.split(':')[1]}</span>
                    <span>{m.total} TRIALS</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'keys' && (
          <div className="space-y-6 animate-in fade-in slide-in-from-left-4">
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-[10px] text-amber-200 leading-relaxed">
              Enter your API keys below to power the spatial reasoning loop. Keys are stored safely in your browser's local storage.
            </div>
            <section className="space-y-4">
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Google Gemini API Key</label>
                <input 
                  type="password" 
                  value={keys.google} 
                  onChange={(e) => saveKeys({ ...keys, google: e.target.value })} 
                  className={`w-full rounded-xl border px-3 py-2 text-xs focus:outline-none ${inputBg}`} 
                  placeholder={process.env.API_KEY ? "System key detected (Optional)" : "AI... (Required)"} 
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-400 uppercase">OpenAI API Key</label>
                <input type="password" value={keys.openai} onChange={(e) => saveKeys({ ...keys, openai: e.target.value })} className={`w-full rounded-xl border px-3 py-2 text-xs focus:outline-none ${inputBg}`} placeholder="sk-..." />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-400 uppercase">OpenRouter API Key</label>
                <input type="password" value={keys.openrouter} onChange={(e) => saveKeys({ ...keys, openrouter: e.target.value })} className={`w-full rounded-xl border px-3 py-2 text-xs focus:outline-none ${inputBg}`} placeholder="sk-or-..." />
              </div>
            </section>
          </div>
        )}
      </div>
      <div className={`p-6 border-t ${headerBorder}`}>
        <button onClick={onClose} className="w-full py-3 rounded-xl border border-white/10 text-[10px] font-bold uppercase tracking-widest hover:bg-white/5 transition-all">Close Panel</button>
      </div>
    </div>
  );
}
