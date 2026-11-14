/**
 * Central Transaction Status Lifecycle
 *
 * CRITICAL ARCHITECTURAL RULES:
 * - RECEIVED != VERIFIED (Packet received over BLE medium, cryptographic signature not yet checked).
 * - VERIFIED != ACCEPTED (Digital signature is mathematically sound, but limit / nonce check pending).
 * - ACCEPTED != SETTLED (Transaction committed to local offline ledger, but server reconciliation pending).
 * - Never mark an offline transaction as SETTLED before authoritative central clearinghouse synchronization.
 */
export type TransactionStatus =
  | 'CREATED'       // Transaction constructed in local state
  | 'SIGNED'        // Cryptographically signed with Ed25519 private key
  | 'SENT'          // Broadcasted across simulated BLE channel
  | 'RECEIVED'      // Arrived at peer device via BLE frame (unverified)
  | 'VERIFIED'      // Digital signature & canonical digest validated
  | 'PENDING_SYNC'  // Stored in local WAL ledger awaiting internet sync
  | 'ACCEPTED'      // Approved by receiver offline wallet state
  | 'REJECTED'      // Blocked (Replay, Tamper, Limits, Expired)
  | 'SETTLED';      // Fully cleared & reconciled with central bank ledger

export type TransactionType = 'SEND' | 'RECEIVE';
export type PaymentMedium = 'BLUETOOTH_LE' | 'ACOUSTIC' | 'QR_OFFLINE';
export type NetworkState = 'ONLINE' | 'OFFLINE' | 'SYNCING';

/**
 * Monetary representation rule:
 * All currency amounts MUST be represented as integer paise (1 INR = 100 paise).
 * No floating point math for balances or transfers.
 */
export interface UserProfile {
  id: string;
  fullName: string;
  upiId: string;
  phoneNumber: string;
  deviceId: string;
  publicKey: string;
  isKycVerified: boolean;
  avatarUrl?: string;
}

export interface WalletState {
  totalBalancePaise: number;           // Authoritative online balance in paise
  availableOfflineBalancePaise: number;// Usable offline funds in paise
  allocatedOfflinePaise: number;       // Spending limit cap in paise
  spentInCurrentCyclePaise: number;    // Spent during current offline cycle in paise
  lastSyncedAt: string;
  status: 'ACTIVE' | 'LOCKED' | 'SUSPENDED';
}

export interface Transaction {
  id: string;
  txId: string;
  type: TransactionType;
  amountPaise: number;                 // Integer paise
  senderUpiId: string;
  receiverUpiId: string;
  senderDeviceId: string;
  receiverDeviceId: string;
  status: TransactionStatus;
  medium: PaymentMedium;
  sequenceNumber: number;
  nonce: string;
  prevTxHash: string;
  idempotencyKey: string;
  timestamp: string;                   // ISO 8601
  settledAt?: string;
  description?: string;
  verificationHash?: string;
  failureReason?: string;
}

export interface OfflineQueueItem {
  id: string;
  transaction: Transaction;
  queuedAt: string;
  retryCount: number;
  syncStatus: 'QUEUED' | 'IN_FLIGHT' | 'FAILED' | 'RECONCILED';
  conflictFlag?: 'NONE' | 'DOUBLE_SPEND_RISK' | 'SEQUENCE_GAP';
  errorMessage?: string;
}

export interface NearbyDevice {
  id: string;
  name: string;
  upiId: string;
  rssi: number; // Signal strength dBm
  distanceApprox: string;
  pairingStatus: 'UNPAIRED' | 'PAIRING' | 'CONNECTED' | 'DISCONNECTED';
  supportedProtocols: string[];
  batteryLevel?: number;
}

export interface SecurityEvent {
  id: string;
  title: string;
  description: string;
  severity: 'INFO' | 'WARNING' | 'CRITICAL';
  timestamp: string;
  category: 'REPLAY_CHECK' | 'SIGNATURE_CHECK' | 'IDEMPOTENCY' | 'LIMIT_ENFORCEMENT' | 'CRASH_RECOVERY';
  status: 'MITIGATED' | 'BLOCKED' | 'FLAGGED';
}

export interface OfflineAllocationHistory {
  id: string;
  amountPaise: number;
  allocatedAt: string;
  expiresAt: string;
  cycleSequence: number;
  status: 'ACTIVE' | 'EXPIRED' | 'RECONCILED';
}
