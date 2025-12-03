import { EncryptionAlgo, HashAlgo, DHGroup } from './types';
import type { VPNConfig, LogEntry } from './types';

export const DEFAULT_ALICE_CONFIG: VPNConfig = {
  encryption: EncryptionAlgo.AES_256,
  hash: HashAlgo.SHA256,
  dhGroup: DHGroup.GROUP_14,
  psk: 'secret123',
};

export const DEFAULT_BOB_CONFIG: VPNConfig = {
  encryption: EncryptionAlgo.AES_256,
  hash: HashAlgo.SHA256,
  dhGroup: DHGroup.GROUP_14,
  psk: 'secret123',
};

export const ENCRYPTION_OPTIONS = Object.values(EncryptionAlgo);
export const HASH_OPTIONS = Object.values(HashAlgo);
export const DH_OPTIONS = Object.values(DHGroup);

export const PLACEHOLDER_LOGS: LogEntry[] = [
  { id: '1', timestamp: '00:00:00', source: 'System', message: 'Simulator Ready. Configure endpoints and initiate connection.', type: 'info' },
];