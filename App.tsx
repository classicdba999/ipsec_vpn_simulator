
import React, { useState, useCallback, useRef, useEffect } from 'react';
import { VPNConfig, SimulationState, LogEntry, SimulationMode } from './types';
import { DEFAULT_ALICE_CONFIG, DEFAULT_BOB_CONFIG, PLACEHOLDER_LOGS } from './constants';
import { VPNConfigPanel } from './components/VPNConfigPanel';
import { NetworkVisualizer } from './components/NetworkVisualizer';
import { LogViewer } from './components/LogViewer';
import { Play, RotateCcw, Shield, FastForward, StepForward, Activity, Lightbulb, Globe, Lock, Key, ArrowRight, Terminal } from 'lucide-react';

const App: React.FC = () => {
  const [aliceConfig, setAliceConfig] = useState<VPNConfig>(DEFAULT_ALICE_CONFIG);
  const [bobConfig, setBobConfig] = useState<VPNConfig>(DEFAULT_BOB_CONFIG);
  
  const [simState, setSimState] = useState<SimulationState>(SimulationState.IDLE);
  const [mode, setMode] = useState<SimulationMode>(SimulationMode.INTERACTIVE);
  const [logs, setLogs] = useState<LogEntry[]>(PLACEHOLDER_LOGS);
  
  // Simulation Steps State
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isWaitingForStep, setIsWaitingForStep] = useState(false);
  const [packetLabel, setPacketLabel] = useState<string>('');
  const stepTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const addLog = useCallback((source: LogEntry['source'], message: string, type: LogEntry['type'] = 'info', detail?: string) => {
    setLogs(prev => [...prev, {
      id: Math.random().toString(36).substr(2, 9),
      timestamp: new Date().toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      source,
      message,
      type,
      detail
    }]);
  }, []);

  // --- Step Logic ---
  const stepDescriptions: Record<number, { title: string; description: string }> = {
    1: { 
      title: "Initialize IKE Phase 1", 
      description: "Alice will initiate the Main Mode negotiation to establish a secure management channel (ISAKMP SA)." 
    },
    2: { 
      title: "Send Proposal (Packet 1)", 
      description: "Alice sends her security policy proposal (Encryption, Hash, Diffie-Hellman Group) to Bob." 
    },
    3: { 
      title: "Validate Proposal", 
      description: "Bob receives Alice's proposal and checks if it matches his local configuration." 
    },
    4: { 
      title: "Send Acceptance (Packet 2)", 
      description: "Bob agrees to the proposal and sends his acceptance back to Alice." 
    },
    5: { 
      title: "Key Exchange (Packets 3-4)", 
      description: "Both parties exchange Diffie-Hellman public keys and Nonces to generate the shared secret key." 
    },
    6: { 
      title: "Authentication (Packets 5-6)", 
      description: "Parties exchange encrypted IDs and Hash payloads to verify identity using the Pre-Shared Key (PSK)." 
    },
    7: { 
      title: "Phase 1 Complete", 
      description: " The ISAKMP SA is established. The channel is now secure." 
    },
    8: { 
      title: "Initialize Phase 2", 
      description: "Start Quick Mode to negotiate IPsec SAs for actual data encryption (ESP)." 
    },
    9: { 
      title: "Establish Tunnel", 
      description: "Finalize IPsec SPIs and bring up the encrypted data tunnel." 
    }
  };

  const executeStep = useCallback((stepIndex: number, currentMode: SimulationMode) => {
    setIsWaitingForStep(false);
    
    // Safety check if config is missing (unlikely)
    if (!aliceConfig || !bobConfig) return;

    // Helper to proceed to next step
    const proceed = (nextStep: number, delayOverride?: number) => {
       setCurrentStepIndex(nextStep);
       const delay = delayOverride ?? (currentMode === SimulationMode.AUTO ? 3000 : 0);
       
       if (currentMode === SimulationMode.AUTO) {
           stepTimeoutRef.current = setTimeout(() => {
               executeStep(nextStep, currentMode);
           }, delay);
       } else {
           // In interactive, we only wait if we are NOT finishing the last step
           if (nextStep <= 9) {
               setIsWaitingForStep(true);
           }
       }
    };

    switch (stepIndex) {
      case 1: // INIT
        setSimState(SimulationState.PHASE1_INIT);
        addLog('System', 'Initializing IKE Main Mode Negotiation...', 'info');
        proceed(2);
        break;

      case 2: // Alice Proposal
        setSimState(SimulationState.PHASE1_NEGOTIATING);
        setPacketLabel('ISAKMP: SA Proposal');
        addLog('Alice', 'Building ISAKMP Security Association (SA) Payload...', 'info');
        addLog('Alice', '>>> Sending Packet 1 (SA) >>>', 'info', 
`HDR, SA (DOI=IPSEC, SIT=IDENTITY)
  Proposal #1:
    - Transform #1:
      - ID: IKE
      - ENCR: ${aliceConfig.encryption}
      - HASH: ${aliceConfig.hash}
      - AUTH: Pre-Shared Key
      - GROUP: ${aliceConfig.dhGroup}
      - LIFE: 86400s`);
        proceed(3);
        break;

      case 3: // Bob Processing
        setPacketLabel('');
        addLog('Bob', 'Received Packet 1. Parsing SA Payload...', 'info');
        
        const encryptionMatch = aliceConfig.encryption === bobConfig.encryption;
        const hashMatch = aliceConfig.hash === bobConfig.hash;
        const dhMatch = aliceConfig.dhGroup === bobConfig.dhGroup;
        
        if (!encryptionMatch || !hashMatch || !dhMatch) {
            let mismatches = [];
            if (!encryptionMatch) mismatches.push(`Encryption: ${aliceConfig.encryption} != ${bobConfig.encryption}`);
            if (!hashMatch) mismatches.push(`Hash: ${aliceConfig.hash} != ${bobConfig.hash}`);
            if (!dhMatch) mismatches.push(`DH: ${aliceConfig.dhGroup} != ${bobConfig.dhGroup}`);
            
            addLog('Bob', 'Policy Mismatch Detected! Dropping proposal.', 'error', 
`REJECT REASON:
${mismatches.join('\n')}`);
            setSimState(SimulationState.PHASE1_FAILURE);
            // Stop logic here
        } else {
            addLog('Bob', 'Proposal matched local policy. Accepting.', 'success');
            proceed(4, currentMode === SimulationMode.AUTO ? 1000 : 0);
        }
        break;

      case 4: // Bob Reply
        setPacketLabel('ISAKMP: SA Accept');
        addLog('Bob', '<<< Sending Packet 2 (SA) <<<', 'info',
`HDR, SA
  Proposal #1:
    - Transform #1: (Selected)
      - ENCR: ${bobConfig.encryption}
      - HASH: ${bobConfig.hash}
      - GROUP: ${bobConfig.dhGroup}`);
        proceed(5);
        break;

      case 5: // Key Exchange
        setPacketLabel('ISAKMP: KE + Nonce');
        addLog('Alice', 'Generating Diffie-Hellman Private Key...', 'info');
        addLog('Alice', '>>> Sending Packet 3 (KE, Nonce) >>>', 'info', 
`HDR, KE, NONCE
  - KE: <${aliceConfig.dhGroup} Public Key Data>
  - NONCE: <Random Data for liveness>`);
        
        setTimeout(() => {
             addLog('Bob', 'Received KE. Computing Shared Secret (SKEYID)...', 'warning', `SKEYID = prf(PSK, Ni | Nr)`);
             addLog('Bob', '<<< Sending Packet 4 (KE, Nonce) <<<', 'info',
`HDR, KE, NONCE
  - KE: <${bobConfig.dhGroup} Public Key Data>
  - NONCE: <Random Data>`);
             proceed(6);
        }, currentMode === SimulationMode.AUTO ? 2500 : 500);
        break;

      case 6: // Authentication
        setPacketLabel('ISAKMP: ID + Hash (Encrypted)');
        addLog('System', '--- ENCRYPTION ENABLED FOR SUBSEQUENT PACKETS ---', 'warning');
        addLog('Alice', '>>> Sending Packet 5 (ID, HASH) >>>', 'info', 
`HDR*, ID, HASH
  *Payload is Encrypted with SKEYID_e
  - ID: 192.168.10.1 (Alice)
  - HASH: prf(SKEYID, <Handshake Data>)`);
        
        const pskMatch = aliceConfig.psk === bobConfig.psk;
        
        setTimeout(() => {
            if (!pskMatch) {
                addLog('Bob', 'Decrypted payload. Verifying Hash...', 'info');
                addLog('Bob', 'Hash Verification FAILED.', 'error', 'Calculated Hash != Received Hash. Pre-Shared Key is likely incorrect.');
                setSimState(SimulationState.ERROR);
            } else {
                addLog('Bob', 'Hash Verified. Identity Confirmed.', 'success');
                addLog('Bob', '<<< Sending Packet 6 (ID, HASH) <<<', 'success',
`HDR*, ID, HASH
  *Payload Encrypted
  - ID: 10.0.50.1 (Bob)`);
                proceed(7);
            }
        }, currentMode === SimulationMode.AUTO ? 2500 : 500);
        break;
      
      case 7: // Phase 1 Complete
         setPacketLabel('');
         setSimState(SimulationState.PHASE1_SUCCESS);
         addLog('System', 'PHASE 1 ESTABLISHED', 'success', 'ISAKMP SA Active. Bidirectional secure management channel created.');
         proceed(8);
         break;

      case 8: // Phase 2
         setSimState(SimulationState.PHASE2_NEGOTIATING);
         setPacketLabel('Quick Mode: Hash + SA');
         addLog('Alice', 'Initiating Quick Mode (Phase 2)...', 'info');
         addLog('Alice', 'Negotiating IPsec SAs (ESP)', 'info', 
`HDR*, HASH, SA, NONCE, ID
  - Proposal: ESP, AES-256, HMAC-SHA256
  - Traffic Selectors: Subnet A <-> Subnet B`);
         proceed(9);
         break;

      case 9: // Connected
         setPacketLabel('');
         setSimState(SimulationState.CONNECTED);
         addLog('System', 'PHASE 2 ESTABLISHED', 'success');
         addLog('VPN-Monitor', 'VPN TUNNEL UP', 'success', 'Traffic is now flowing securely via ESP.');
         // No next step
         break;
    }
  }, [aliceConfig, bobConfig, addLog]);


  // Watch for mode switching to Auto. If we were waiting, resume immediately.
  useEffect(() => {
    if (mode === SimulationMode.AUTO && isWaitingForStep && currentStepIndex > 0) {
      if (stepTimeoutRef.current) clearTimeout(stepTimeoutRef.current);
      // Small delay to make it feel natural
      stepTimeoutRef.current = setTimeout(() => {
        executeStep(currentStepIndex, SimulationMode.AUTO);
      }, 500);
    }
  }, [mode, isWaitingForStep, currentStepIndex, executeStep]);

  const startSimulation = () => {
    if (simState !== SimulationState.IDLE && simState !== SimulationState.ERROR && simState !== SimulationState.PHASE1_FAILURE && simState !== SimulationState.CONNECTED) return;
    
    setLogs([]);
    setSimState(SimulationState.IDLE);
    setCurrentStepIndex(1);
    
    // Start!
    if (mode === SimulationMode.AUTO) {
        setIsWaitingForStep(false);
        executeStep(1, SimulationMode.AUTO);
    } else {
        setIsWaitingForStep(true);
    }
  };

  const resetSimulation = () => {
    if (stepTimeoutRef.current) clearTimeout(stepTimeoutRef.current);
    setSimState(SimulationState.IDLE);
    setCurrentStepIndex(0);
    setIsWaitingForStep(false);
    setPacketLabel('');
    setLogs(PLACEHOLDER_LOGS);
    addLog('System', 'Simulation reset.', 'info');
  };

  const currentStepInfo = stepDescriptions[currentStepIndex];

  return (
    <div className="h-screen w-screen overflow-hidden bg-slate-950 text-slate-200 flex flex-col">
      {/* Header */}
      <header className="h-14 border-b border-slate-800 bg-slate-900/90 backdrop-blur flex items-center justify-between px-6 shrink-0 z-20 shadow-lg">
        <div className="flex items-center gap-3">
          <Shield className="w-6 h-6 text-cyber-500" />
          <h1 className="text-lg font-bold tracking-tight bg-gradient-to-r from-blue-400 to-green-400 bg-clip-text text-transparent">
            NetSim: IPsec Visualizer
          </h1>
        </div>
        
        <div className="flex items-center gap-4">
             <div className="bg-slate-900 p-1 rounded-lg border border-slate-700 flex">
                <button 
                    onClick={() => setMode(SimulationMode.AUTO)}
                    disabled={simState.includes('NEGOTIATING')}
                    className={`flex items-center gap-2 px-3 py-1 rounded-md text-xs font-medium transition-colors ${mode === SimulationMode.AUTO ? 'bg-cyber-600 text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}
                >
                    <FastForward className="w-3 h-3" />
                    Auto Mode
                </button>
                <button 
                    onClick={() => setMode(SimulationMode.INTERACTIVE)}
                    disabled={simState.includes('NEGOTIATING')}
                    className={`flex items-center gap-2 px-3 py-1 rounded-md text-xs font-medium transition-colors ${mode === SimulationMode.INTERACTIVE ? 'bg-purple-600 text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}
                >
                    <StepForward className="w-3 h-3" />
                    Interactive
                </button>
             </div>
             
             <div className="h-6 w-px bg-slate-800 mx-2" />

             {simState === SimulationState.IDLE || simState === SimulationState.CONNECTED || simState === SimulationState.ERROR || simState === SimulationState.PHASE1_FAILURE ? (
                 <button
                    onClick={startSimulation}
                    className="flex items-center gap-2 px-4 py-1.5 bg-green-600 hover:bg-green-500 text-white font-bold rounded-lg shadow transition-all active:scale-95 text-xs uppercase tracking-wide"
                >
                    <Play className="w-3 h-3 fill-current" /> Initialize
                </button>
             ) : (
                <button
                    onClick={resetSimulation}
                    className="flex items-center gap-2 px-4 py-1.5 bg-red-900/50 hover:bg-red-900/80 border border-red-700 text-red-300 font-bold rounded-lg transition-all active:scale-95 text-xs uppercase tracking-wide"
                >
                    <RotateCcw className="w-3 h-3" /> Abort
                </button>
             )}
             
             <button
                onClick={resetSimulation}
                className={`flex items-center gap-2 px-3 py-1.5 text-slate-400 hover:text-white transition-colors text-xs ${simState === SimulationState.IDLE ? 'hidden' : ''}`}
            >
                <RotateCcw className="w-3 h-3" /> Reset
            </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex overflow-hidden">
        
        {/* Left Column: Config & Visuals */}
        <div className="flex-1 flex flex-col p-6 gap-4 overflow-y-auto bg-slate-950">
            {/* Visualizer Container */}
            <div className="shrink-0">
                <div className="flex items-center gap-2 mb-2 px-1">
                    <Activity className="w-4 h-4 text-cyber-400" />
                    <h2 className="text-sm font-bold text-slate-300 uppercase tracking-wider">Topology & Simulation</h2>
                </div>
                <NetworkVisualizer 
                    state={simState} 
                    mode={mode}
                    isWaiting={isWaitingForStep}
                    packetLabel={packetLabel}
                />
            </div>

            {/* Bottom Row: Configs + Did You Know (3 Column Grid) */}
            <div className="grid grid-cols-3 gap-4 h-full">
                <div className="flex flex-col h-full">
                    <VPNConfigPanel 
                        title="Site A Config" 
                        config={aliceConfig} 
                        onChange={setAliceConfig} 
                        color="blue"
                        compact={true}
                        readOnly={simState !== SimulationState.IDLE && simState !== SimulationState.ERROR && simState !== SimulationState.PHASE1_FAILURE}
                    />
                </div>
                
                <div className="flex flex-col h-full">
                     <VPNConfigPanel 
                        title="Site B Config" 
                        config={bobConfig} 
                        onChange={setBobConfig} 
                        color="purple" 
                        compact={true}
                        readOnly={simState !== SimulationState.IDLE && simState !== SimulationState.ERROR && simState !== SimulationState.PHASE1_FAILURE}
                    />
                </div>

                {/* Did You Know? Column */}
                <div className="bg-slate-900/40 rounded-xl border border-slate-800 p-4 flex flex-col gap-3 backdrop-blur-sm h-fit">
                    <div className="flex items-center gap-2 pb-2 border-b border-slate-800/50">
                       <Lightbulb className="w-4 h-4 text-yellow-400" />
                       <h2 className="text-sm font-bold text-slate-300 uppercase tracking-wider">Did You Know?</h2>
                    </div>

                     {/* Fact 1 */}
                    <div className="flex gap-3 p-2 rounded hover:bg-slate-800/50 transition-colors">
                        <div className="mt-1"><Globe className="w-3 h-3 text-cyber-400" /></div>
                        <div>
                            <span className="text-[10px] font-bold uppercase text-slate-400 block mb-0.5">UDP Ports</span>
                            <p className="text-[11px] text-slate-500 leading-tight">
                                IKE uses <strong>UDP 500</strong>. If NAT is found, it floats to <strong>UDP 4500</strong>.
                            </p>
                        </div>
                    </div>

                    {/* Fact 2 */}
                    <div className="flex gap-3 p-2 rounded hover:bg-slate-800/50 transition-colors">
                         <div className="mt-1"><Key className="w-3 h-3 text-purple-400" /></div>
                         <div>
                            <span className="text-[10px] font-bold uppercase text-slate-400 block mb-0.5">Diffie-Hellman</span>
                            <p className="text-[11px] text-slate-500 leading-tight">
                                DH exchanges public numbers to create a shared secret. The key itself is never sent.
                            </p>
                         </div>
                    </div>

                    {/* Fact 3 */}
                    <div className="flex gap-3 p-2 rounded hover:bg-slate-800/50 transition-colors">
                         <div className="mt-1"><Lock className="w-3 h-3 text-green-400" /></div>
                         <div>
                            <span className="text-[10px] font-bold uppercase text-slate-400 block mb-0.5">Tunnel Mode</span>
                            <p className="text-[11px] text-slate-500 leading-tight">
                                IPsec encrypts the entire original IP packet and adds a new IP header.
                            </p>
                         </div>
                    </div>
                </div>
            </div>
        </div>

        {/* Right Column: Logs & Controller (WIDER) */}
        <div className="w-[650px] shrink-0 border-l border-slate-800 bg-slate-925 flex flex-col shadow-2xl z-20">
            {/* Logs Area: 75% Height */}
            <div className="flex-grow-[3] h-[75%] overflow-hidden border-b border-slate-800 flex flex-col">
                <LogViewer logs={logs} />
            </div>
            
            {/* Simulation Controller (Replacing AI Tutor): 25% Height */}
            <div className="flex-grow-[1] h-[25%] bg-slate-900 border-t border-slate-700 flex flex-col">
                <div className="p-3 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
                     <div className="flex items-center gap-2">
                        <Terminal className="w-4 h-4 text-cyber-400" />
                        <h3 className="font-bold text-slate-200">Simulation Controller</h3>
                     </div>
                     <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase ${mode === SimulationMode.AUTO ? 'bg-cyber-900 text-cyber-400' : 'bg-purple-900 text-purple-400'}`}>
                         {mode} Mode
                     </span>
                </div>

                <div className="p-6 flex flex-col justify-center h-full relative overflow-hidden">
                    {/* Background Pattern */}
                    <div className="absolute inset-0 opacity-[0.03] bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-slate-100 via-slate-900 to-slate-900 pointer-events-none" />
                    
                    {simState === SimulationState.IDLE ? (
                        <div className="text-center text-slate-500">
                            <p className="text-sm">Ready to initialize simulation.</p>
                            <p className="text-xs opacity-70 mt-1">Configure endpoints and click Initialize.</p>
                        </div>
                    ) : (
                         <div className="space-y-4 relative z-10">
                            <div>
                                <h4 className="text-xs font-bold text-cyber-500 uppercase tracking-widest mb-1">Current Step</h4>
                                <p className="text-lg font-bold text-white leading-tight">
                                    {currentStepInfo?.title || "Complete"}
                                </p>
                            </div>
                            
                            <p className="text-sm text-slate-400 border-l-2 border-slate-700 pl-3">
                                {currentStepInfo?.description || "The IPsec tunnel is fully established and traffic is flowing."}
                            </p>
                            
                            {/* Interactive Control Button */}
                            {mode === SimulationMode.INTERACTIVE && isWaitingForStep && currentStepIndex <= 9 && (
                                <button 
                                    onClick={() => executeStep(currentStepIndex, mode)}
                                    className="w-full py-3 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold rounded-lg shadow-lg flex items-center justify-center gap-2 transition-all active:scale-95 group"
                                >
                                    <span>Execute Next Step</span>
                                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                                </button>
                            )}
                            
                            {/* Auto Mode status */}
                            {mode === SimulationMode.AUTO && simState !== SimulationState.CONNECTED && simState !== SimulationState.ERROR && (
                                <div className="flex items-center gap-2 text-cyber-400 text-xs font-mono animate-pulse">
                                    <Activity className="w-3 h-3" />
                                    <span>Executing automatic sequence...</span>
                                </div>
                            )}
                         </div>
                    )}
                </div>
            </div>
        </div>
      </main>
    </div>
  );
};

export default App;
