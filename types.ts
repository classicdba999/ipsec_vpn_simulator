
export enum EncryptionAlgo {
  AES_128 = 'AES-128',
  AES_256 = 'AES-256',
  DES_3 = '3DES',
}

export enum HashAlgo {
  SHA1 = 'SHA-1',
  SHA256 = 'SHA-256',
  MD5 = 'MD5',
}

export enum DHGroup {
  GROUP_2 = 'Group 2 (1024-bit)',
  GROUP_14 = 'Group 14 (2048-bit)',
  GROUP_19 = 'Group 19 (EC 256-bit)',
}

export interface VPNConfig {
  encryption: EncryptionAlgo;
  hash: HashAlgo;
  dhGroup: DHGroup;
  psk: string;
}

export enum SimulationState {
  IDLE = 'IDLE',
  PHASE1_INIT = 'PHASE1_INIT',
  PHASE1_NEGOTIATING = 'PHASE1_NEGOTIATING',
  PHASE1_SUCCESS = 'PHASE1_SUCCESS',
  PHASE1_FAILURE = 'PHASE1_FAILURE',
  PHASE2_INIT = 'PHASE2_INIT',
  PHASE2_NEGOTIATING = 'PHASE2_NEGOTIATING',
  CONNECTED = 'CONNECTED',
  ERROR = 'ERROR',
}

export enum SimulationMode {
  AUTO = 'AUTO',
  INTERACTIVE = 'INTERACTIVE',
}

export interface LogEntry {
  id: string;
  timestamp: string;
  source: 'System' | 'Alice' | 'Bob' | 'VPN-Monitor';
  message: string;
  type: 'info' | 'success' | 'error' | 'warning';
  detail?: string;
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}
