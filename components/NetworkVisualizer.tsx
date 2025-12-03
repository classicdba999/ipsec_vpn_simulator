
import React, { useEffect, useState } from 'react';
import { SimulationState, SimulationMode } from '../types';
import { Server, Cloud, ShieldCheck, ShieldAlert, Lock, Unlock, ArrowRight, FileText, Activity } from 'lucide-react';

interface NetworkVisualizerProps {
  state: SimulationState;
  mode: SimulationMode;
  isWaiting: boolean;
  packetLabel?: string;
}

export const NetworkVisualizer: React.FC<NetworkVisualizerProps> = ({ 
  state, 
  mode,
  isWaiting,
  packetLabel
}) => {
  const isConnected = state === SimulationState.CONNECTED;
  const isError = state === SimulationState.ERROR || state === SimulationState.PHASE1_FAILURE;
  const isNegotiating = state.includes('NEGOTIATING') || state.includes('INIT');
  const isPhase1 = state.includes('PHASE1');
  const isPhase2 = state.includes('PHASE2');

  // Determine direction (simplified, usually alternating based on steps in parent)
  const isAliceToBob = packetLabel && !packetLabel.includes('Reply') && !packetLabel.includes('Accept') && !packetLabel.includes('<<<');
  
  return (
    <div className="relative w-full h-[400px] bg-slate-950/80 rounded-2xl border border-slate-700 overflow-hidden flex flex-col shadow-2xl group">
      
      {/* Background Grid & Decor */}
      <div className="absolute inset-0 grid grid-cols-[repeat(40,minmax(0,1fr))] grid-rows-[repeat(20,minmax(0,1fr))] opacity-[0.03] pointer-events-none">
        {Array.from({ length: 800 }).map((_, i) => (
          <div key={i} className="border-[0.5px] border-white" />
        ))}
      </div>
      
      {/* Phase Indicator - Top Center */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 z-10 flex gap-2">
         <div className={`px-4 py-1 rounded-full border text-xs font-bold transition-all duration-500 ${isPhase1 ? 'bg-cyber-900/80 border-cyber-500 text-cyber-400 shadow-[0_0_15px_rgba(59,130,246,0.5)]' : 'bg-slate-900/50 border-slate-800 text-slate-600'}`}>
            PHASE 1 (ISAKMP)
         </div>
         <div className={`px-4 py-1 rounded-full border text-xs font-bold transition-all duration-500 ${isPhase2 ? 'bg-purple-900/80 border-purple-500 text-purple-400 shadow-[0_0_15px_rgba(168,85,247,0.5)]' : 'bg-slate-900/50 border-slate-800 text-slate-600'}`}>
            PHASE 2 (IPSEC)
         </div>
         <div className={`px-4 py-1 rounded-full border text-xs font-bold transition-all duration-500 ${isConnected ? 'bg-green-900/80 border-green-500 text-green-400 shadow-[0_0_15px_rgba(34,197,94,0.5)]' : 'bg-slate-900/50 border-slate-800 text-slate-600'}`}>
            DATA TUNNEL
         </div>
      </div>

      {/* Connection Layer (SVG) */}
      <div className="absolute inset-0 flex items-center justify-center">
        <svg className="w-full h-full max-w-4xl px-20 overflow-visible">
            {/* Definitions for Gradients */}
            <defs>
              <linearGradient id="tunnelGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#3b82f6" stopOpacity="0" />
                <stop offset="20%" stopColor="#3b82f6" stopOpacity="0.2" />
                <stop offset="50%" stopColor="#3b82f6" stopOpacity="0.4" />
                <stop offset="80%" stopColor="#3b82f6" stopOpacity="0.2" />
                <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
              </linearGradient>
              <filter id="glow">
                <feGaussianBlur stdDeviation="4" result="coloredBlur"/>
                <feMerge>
                  <feMergeNode in="coloredBlur"/>
                  <feMergeNode in="SourceGraphic"/>
                </feMerge>
              </filter>
            </defs>

            {/* Base Wire */}
            <line x1="10%" y1="50%" x2="90%" y2="50%" stroke="#1e293b" strokeWidth="2" />
            
            {/* The VPN Tunnel Visual (Outer Pipe) */}
            <g className={`transition-opacity duration-1000 ${isConnected ? 'opacity-100' : 'opacity-0'}`}>
               <path 
                 d="M 20% 45% L 80% 45% L 80% 55% L 20% 55% Z" 
                 fill="url(#tunnelGradient)" 
                 stroke="none"
               />
               <line x1="20%" y1="45%" x2="80%" y2="45%" stroke="#3b82f6" strokeWidth="1" strokeDasharray="4 4" opacity="0.5" />
               <line x1="20%" y1="55%" x2="80%" y2="55%" stroke="#3b82f6" strokeWidth="1" strokeDasharray="4 4" opacity="0.5" />
               
               {/* Lock Icons on Tunnel Ends */}
               <circle cx="20%" cy="50%" r="12" fill="#0f172a" stroke="#3b82f6" strokeWidth="2" />
               <circle cx="80%" cy="50%" r="12" fill="#0f172a" stroke="#3b82f6" strokeWidth="2" />
            </g>

            {/* Negotiation Dashed Line */}
            <line 
              x1="10%" y1="50%" x2="90%" y2="50%" 
              stroke={isError ? "#ef4444" : "#60a5fa"} 
              strokeWidth={isConnected ? 0 : 3} 
              strokeDasharray={isNegotiating ? "8,8" : "0"}
              className={`transition-all duration-300 ${isNegotiating ? 'opacity-100 animate-[dash_1s_linear_infinite]' : 'opacity-0'}`}
            />
        </svg>

        {/* Lock Icons Overlay (React) - Rendered over SVG */}
        <div className={`absolute inset-0 w-full h-full max-w-4xl px-20 pointer-events-none transition-opacity duration-1000 ${isConnected ? 'opacity-100' : 'opacity-0'}`}>
           <div className="absolute left-[20%] top-1/2 -translate-y-1/2 -translate-x-1/2 text-cyber-500 bg-slate-900 rounded-full p-1 border border-cyber-500 shadow-[0_0_10px_rgba(59,130,246,0.5)]">
              <Lock className="w-4 h-4" />
           </div>
           <div className="absolute right-[20%] right-0 top-1/2 -translate-y-1/2 translate-x-1/2 text-cyber-500 bg-slate-900 rounded-full p-1 border border-cyber-500 shadow-[0_0_10px_rgba(59,130,246,0.5)]">
              <Lock className="w-4 h-4" />
           </div>
        </div>
      </div>

      {/* Main Nodes & Animations */}
      <div className="relative z-10 flex-1 flex items-center justify-between px-16 sm:px-24">
        
        {/* Node A (Alice) */}
        <div className="flex flex-col items-center gap-4 relative group">
          <div className="relative bg-slate-900 p-6 rounded-2xl border-2 border-cyber-500 shadow-[0_0_30px_rgba(59,130,246,0.2)] z-20">
             <Server className="w-12 h-12 text-cyber-400" />
             {isConnected && (
               <div className="absolute -top-1 -right-1">
                 <div className="w-3 h-3 bg-green-500 rounded-full animate-ping absolute" />
                 <div className="w-3 h-3 bg-green-500 rounded-full relative" />
               </div>
             )}
          </div>
          <div className="text-center z-20 bg-slate-950/50 px-3 py-1 rounded-lg backdrop-blur">
            <span className="block font-bold text-cyber-400 tracking-wider">SITE A</span>
          </div>
        </div>

        {/* Center Zone */}
        <div className="flex flex-col items-center justify-center h-full w-full max-w-md mx-4 relative">
            
            {/* Status Icon */}
            <div className={`transition-all duration-500 ${isWaiting ? 'opacity-20 blur-sm' : 'opacity-100'}`}>
                {isConnected ? (
                  <div className="flex flex-col items-center">
                    <ShieldCheck className="w-16 h-16 text-green-500 drop-shadow-[0_0_20px_rgba(34,197,94,0.4)]" />
                    <span className="text-green-500 font-bold text-xs tracking-widest mt-2 animate-pulse">SECURE TUNNEL ACTIVE</span>
                  </div>
                ) : isError ? (
                  <ShieldAlert className="w-16 h-16 text-red-500 drop-shadow-[0_0_20px_rgba(239,68,68,0.4)] animate-bounce" />
                ) : (
                  <Cloud className={`w-16 h-16 ${isNegotiating ? 'text-slate-500 animate-pulse' : 'text-slate-800'}`} />
                )}
            </div>

            {/* Negotiation Packet Animation */}
            {!isWaiting && packetLabel && isNegotiating && (
                <div className="absolute top-1/2 w-full pointer-events-none">
                    <div className={`absolute top-0 -translate-y-1/2 flex flex-col items-center gap-2 ${isAliceToBob ? 'animate-packet-right' : 'animate-packet-left'}`}>
                        <div className="bg-yellow-500 text-slate-950 text-[10px] font-bold px-2 py-0.5 rounded shadow-lg whitespace-nowrap border border-yellow-300">
                          {packetLabel}
                        </div>
                        <div className="w-3 h-3 bg-yellow-400 rounded-full shadow-[0_0_15px_rgba(250,204,21,0.8)]" />
                    </div>
                </div>
            )}

            {/* Continuous Data Traffic Animation (When Connected) */}
            {isConnected && (
              <div className="absolute top-1/2 w-full pointer-events-none h-20 -mt-10">
                  {/* Packet 1 */}
                  <div className="absolute top-1/2 -translate-y-1/2 flex items-center gap-2 animate-flow-1">
                      <div className="w-8 h-6 bg-slate-800 rounded border border-slate-600 flex items-center justify-center relative shadow-lg">
                         <FileText className="w-3 h-3 text-slate-400" />
                         <div className="absolute -top-2 left-1/2 -translate-x-1/2">
                            <Lock className="w-3 h-3 text-green-400" />
                         </div>
                      </div>
                  </div>
                   {/* Packet 2 */}
                  <div className="absolute top-1/2 -translate-y-1/2 flex items-center gap-2 animate-flow-2">
                       <div className="w-8 h-6 bg-slate-800 rounded border border-slate-600 flex items-center justify-center relative shadow-lg">
                         <FileText className="w-3 h-3 text-slate-400" />
                         <div className="absolute -top-2 left-1/2 -translate-x-1/2">
                            <Lock className="w-3 h-3 text-green-400" />
                         </div>
                      </div>
                  </div>
                   {/* Packet 3 */}
                  <div className="absolute top-1/2 -translate-y-1/2 flex items-center gap-2 animate-flow-3">
                       <div className="w-8 h-6 bg-slate-800 rounded border border-slate-600 flex items-center justify-center relative shadow-lg">
                         <FileText className="w-3 h-3 text-slate-400" />
                         <div className="absolute -top-2 left-1/2 -translate-x-1/2">
                            <Lock className="w-3 h-3 text-green-400" />
                         </div>
                      </div>
                  </div>
              </div>
            )}
        </div>

        {/* Node B (Bob) */}
        <div className="flex flex-col items-center gap-4 relative group">
          <div className="relative bg-slate-900 p-6 rounded-2xl border-2 border-purple-500 shadow-[0_0_30px_rgba(168,85,247,0.2)] z-20">
             <Server className="w-12 h-12 text-purple-400" />
             {isConnected && (
               <div className="absolute -top-1 -right-1">
                 <div className="w-3 h-3 bg-green-500 rounded-full animate-ping absolute" />
                 <div className="w-3 h-3 bg-green-500 rounded-full relative" />
               </div>
             )}
          </div>
          <div className="text-center z-20 bg-slate-950/50 px-3 py-1 rounded-lg backdrop-blur">
            <span className="block font-bold text-purple-400 tracking-wider">SITE B</span>
          </div>
        </div>

      </div>

      <style>{`
        @keyframes dash { to { stroke-dashoffset: -24; } }
      `}</style>
    </div>
  );
};
