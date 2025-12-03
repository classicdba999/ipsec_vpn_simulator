
import React from 'react';
import { VPNConfig, EncryptionAlgo, HashAlgo, DHGroup } from '../types';
import { ENCRYPTION_OPTIONS, HASH_OPTIONS, DH_OPTIONS } from '../constants';
import { Settings, Lock, Fingerprint, RefreshCw, Key } from 'lucide-react';

interface VPNConfigPanelProps {
  title: string;
  config: VPNConfig;
  onChange: (newConfig: VPNConfig) => void;
  readOnly?: boolean;
  color: 'blue' | 'purple';
  compact?: boolean;
}

export const VPNConfigPanel: React.FC<VPNConfigPanelProps> = ({
  title,
  config,
  onChange,
  readOnly = false,
  color,
  compact = false,
}) => {
  if (!config) {
    return (
      <div className="p-4 rounded-xl border border-red-500 bg-red-900/20 text-red-400">
        Error: Configuration unavailable.
      </div>
    );
  }

  const borderColor = color === 'blue' ? 'border-cyber-500' : 'border-purple-500';
  const iconColor = color === 'blue' ? 'text-cyber-400' : 'text-purple-400';
  const bgColor = color === 'blue' ? 'bg-cyber-900/50' : 'bg-purple-900/20';

  const handleChange = (key: keyof VPNConfig, value: string) => {
    if (readOnly) return;
    onChange({ ...config, [key]: value as any });
  };

  // Compact styles
  const containerPadding = compact ? 'p-3' : 'p-4';
  const spacing = compact ? 'space-y-2' : 'space-y-4';
  const labelSize = compact ? 'text-[10px]' : 'text-xs';
  const inputPadding = compact ? 'p-1.5 text-xs' : 'p-2.5 text-sm';
  const titleSize = compact ? 'text-sm' : 'text-lg';

  return (
    <div className={`${containerPadding} rounded-xl border ${borderColor} ${bgColor} backdrop-blur-sm shadow-xl transition-all duration-300`}>
      <div className={`flex items-center gap-2 ${compact ? 'mb-2' : 'mb-4'}`}>
        <Settings className={`${compact ? 'w-4 h-4' : 'w-5 h-5'} ${iconColor}`} />
        <h2 className={`${titleSize} font-bold text-slate-100 truncate`}>{title}</h2>
        {readOnly && <span className="text-[10px] bg-slate-700 px-1.5 py-0.5 rounded text-slate-300 ml-auto">ISP Managed</span>}
      </div>

      <div className={spacing}>
        {/* Encryption */}
        <div className="space-y-0.5">
          <label className={`flex items-center gap-1.5 ${labelSize} font-semibold text-slate-400 uppercase tracking-wider`}>
            <Lock className={compact ? "w-2.5 h-2.5" : "w-3 h-3"} /> IKE Encryption
          </label>
          <div className="relative">
            <select
              disabled={readOnly}
              value={config.encryption}
              onChange={(e) => handleChange('encryption', e.target.value)}
              className={`w-full bg-slate-900 border border-slate-700 text-slate-200 rounded-lg focus:ring-2 focus:ring-${color}-500 focus:border-${color}-500 block ${inputPadding} appearance-none disabled:opacity-50 cursor-pointer`}
            >
              {ENCRYPTION_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Hash */}
        <div className="space-y-0.5">
          <label className={`flex items-center gap-1.5 ${labelSize} font-semibold text-slate-400 uppercase tracking-wider`}>
            <Fingerprint className={compact ? "w-2.5 h-2.5" : "w-3 h-3"} /> Integrity (Hash)
          </label>
          <select
            disabled={readOnly}
            value={config.hash}
            onChange={(e) => handleChange('hash', e.target.value)}
            className={`w-full bg-slate-900 border border-slate-700 text-slate-200 rounded-lg focus:ring-2 focus:ring-${color}-500 focus:border-${color}-500 block ${inputPadding} disabled:opacity-50 cursor-pointer`}
          >
            {HASH_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>{opt}</option>
            ))}
          </select>
        </div>

        {/* DH Group */}
        <div className="space-y-0.5">
          <label className={`flex items-center gap-1.5 ${labelSize} font-semibold text-slate-400 uppercase tracking-wider`}>
            <RefreshCw className={compact ? "w-2.5 h-2.5" : "w-3 h-3"} /> Diffie-Hellman Group
          </label>
          <select
            disabled={readOnly}
            value={config.dhGroup}
            onChange={(e) => handleChange('dhGroup', e.target.value)}
            className={`w-full bg-slate-900 border border-slate-700 text-slate-200 rounded-lg focus:ring-2 focus:ring-${color}-500 focus:border-${color}-500 block ${inputPadding} disabled:opacity-50 cursor-pointer`}
          >
            {DH_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>{opt}</option>
            ))}
          </select>
        </div>

        {/* PSK */}
        <div className="space-y-0.5">
          <label className={`flex items-center gap-1.5 ${labelSize} font-semibold text-slate-400 uppercase tracking-wider`}>
            <Key className={compact ? "w-2.5 h-2.5" : "w-3 h-3"} /> Pre-Shared Key
          </label>
          <input
            type="password"
            disabled={readOnly}
            value={config.psk}
            onChange={(e) => handleChange('psk', e.target.value)}
            placeholder="Secret Key"
            className={`bg-slate-900 border border-slate-700 text-slate-200 rounded-lg focus:ring-2 focus:ring-${color}-500 focus:border-${color}-500 block w-full ${inputPadding} disabled:opacity-50 font-mono`}
          />
        </div>
      </div>
    </div>
  );
};
