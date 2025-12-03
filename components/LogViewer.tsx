import React, { useEffect, useRef } from 'react';
import { LogEntry } from '../types';
import { Terminal, Info, AlertTriangle, CheckCircle, XCircle } from 'lucide-react';

interface LogViewerProps {
  logs: LogEntry[];
}

export const LogViewer: React.FC<LogViewerProps> = ({ logs }) => {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  const getLogIcon = (type: LogEntry['type']) => {
    switch (type) {
      case 'error': return <XCircle className="w-4 h-4 text-red-500 mt-0.5" />;
      case 'success': return <CheckCircle className="w-4 h-4 text-green-500 mt-0.5" />;
      case 'warning': return <AlertTriangle className="w-4 h-4 text-yellow-500 mt-0.5" />;
      default: return <Info className="w-4 h-4 text-slate-500 mt-0.5" />;
    }
  };

  return (
    <div className="bg-slate-950 rounded-xl border border-slate-800 h-full flex flex-col font-mono text-xs shadow-inner overflow-hidden">
      <div className="p-3 border-b border-slate-800 flex items-center justify-between bg-slate-900/80 backdrop-blur-sm">
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-cyber-500" />
          <span className="font-bold text-slate-200 tracking-wider">SYSTEM LOGS</span>
        </div>
        <span className="text-[10px] text-slate-500 uppercase">/var/log/isakmp.log</span>
      </div>
      
      <div className="flex-1 overflow-y-auto p-4 space-y-3 scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-transparent">
        {logs.length === 0 && (
          <div className="text-slate-600 italic text-center mt-10 opacity-50">
            -- No activity recorded --
          </div>
        )}
        
        {logs.map((log) => (
          <div key={log.id} className="flex gap-3 group animate-in fade-in slide-in-from-bottom-2 duration-300">
            {/* Timestamp & Source Column */}
            <div className="flex flex-col items-end shrink-0 w-24 gap-0.5">
              <span className="text-slate-500 font-medium opacity-70">{log.timestamp}</span>
              <span className={`font-bold text-[10px] px-1.5 py-0.5 rounded uppercase tracking-wider ${
                log.source === 'Alice' ? 'bg-cyber-900/50 text-cyber-400 border border-cyber-900' : 
                log.source === 'Bob' ? 'bg-purple-900/50 text-purple-400 border border-purple-900' : 
                'bg-slate-800 text-slate-400 border border-slate-700'
              }`}>
                {log.source}
              </span>
            </div>

            {/* Icon */}
            <div className="shrink-0 pt-0.5">
              {getLogIcon(log.type)}
            </div>

            {/* Message & Details */}
            <div className="flex-1 min-w-0">
              <p className={`leading-relaxed whitespace-pre-wrap ${
                log.type === 'error' ? 'text-red-300' : 
                log.type === 'success' ? 'text-green-300' : 
                log.type === 'warning' ? 'text-yellow-200' : 
                'text-slate-300'
              }`}>
                {log.message}
              </p>
              
              {/* Technical Detail Block (Simulated Packet Dump) */}
              {log.detail && (
                <div className="mt-2 bg-slate-900/80 border-l-2 border-slate-700 p-2 rounded-r text-[10px] text-slate-400 font-mono overflow-x-auto">
                  <pre className="whitespace-pre-wrap">{log.detail}</pre>
                </div>
              )}
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
    </div>
  );
};