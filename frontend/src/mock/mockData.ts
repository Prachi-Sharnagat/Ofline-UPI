import { UserProfile, WalletState, Transaction, NearbyDevice, OfflineQueueItem, SecurityEvent, OfflineAllocationHistory } from '../types';

export const MOCK_USER: UserProfile = {
  id: 'USR-IN-88921',
  fullName: 'Prachi Sharnagat',
  upiId: 'prachi@okaxis',
  phoneNumber: '+91 98765 43210',
  deviceId: 'DEV-PIXEL-8A-90F',
  publicKey: 'c0c106480ca2822bceb35018b6878ad4489a22f4621982bde09148bfa9230198',
  isKycVerified: true,
};

export const MOCK_WALLET: WalletState = {
  totalBalancePaise: 2500000,           // ₹25,000.00
  availableOfflineBalancePaise: 200000, // ₹2,000.00 available to spend offline
  allocatedOfflinePaise: 500000,        // ₹5,000.00 maximum offline allocation limit
  spentInCurrentCyclePaise: 125000,     // ₹1,250.00 spent in current cycle
  lastSyncedAt: new Date(Date.now() - 3600000 * 2).toISOString(),
  status: 'ACTIVE',
};

export const MOCK_TRANSACTIONS: Transaction[] = [
  {
    id: 'tx-001',
    txId: 'TXN-9F8A2B11CC01',
    type: 'SEND',
    amountPaise: 35000, // ₹350.00
    senderUpiId: 'prachi@okaxis',
    receiverUpiId: 'sharma.groceries@okhdfc',
    senderDeviceId: 'DEV-PIXEL-8A-90F',
    receiverDeviceId: 'DEV-POS-NCR-401',
    status: 'ACCEPTED', // Accepted offline, pending sync
    medium: 'BLUETOOTH_LE',
    sequenceNumber: 14,
    nonce: '8a1f9e02c5d411ef',
    prevTxHash: 'd3f281e01928bc3210459a8820cfb89012aef912048592019384729103847192',
    idempotencyKey: 'IDEM-prachi@okaxis-14-8a1f9e',
    timestamp: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
    description: 'Weekly organic veggies',
    verificationHash: '992a8f01bced',
  },
  {
    id: 'tx-002',
    txId: 'TXN-7B32E001DD94',
    type: 'RECEIVE',
    amountPaise: 12000, // ₹120.00
    senderUpiId: 'rahul.kumar@okicici',
    receiverUpiId: 'prachi@okaxis',
    senderDeviceId: 'DEV-MOTO-G84',
    receiverDeviceId: 'DEV-PIXEL-8A-90F',
    status: 'PENDING_SYNC',
    medium: 'BLUETOOTH_LE',
    sequenceNumber: 3,
    nonce: '772b11e998a002cc',
    prevTxHash: '11aa22bb33cc44dd55ee66ff77889900112233445566778899aabbccddeeff00',
    idempotencyKey: 'IDEM-rahul-3-772b11',
    timestamp: new Date(Date.now() - 1000 * 60 * 55).toISOString(),
    description: 'Coffee & snack split',
  },
  {
    id: 'tx-003',
    txId: 'TXN-55A1B88200EF',
    type: 'SEND',
    amountPaise: 50000, // ₹500.00
    senderUpiId: 'prachi@okaxis',
    receiverUpiId: 'metro.fare@okaxis',
    senderDeviceId: 'DEV-PIXEL-8A-90F',
    receiverDeviceId: 'DEV-METRO-GATE-12',
    status: 'SETTLED', // Reconciled on central ledger
    medium: 'BLUETOOTH_LE',
    sequenceNumber: 13,
    nonce: '00f129bc88a10e54',
    prevTxHash: '88776655443322110099887766554433221100ffeeddccbbaa99887766554433',
    idempotencyKey: 'IDEM-prachi@okaxis-13-00f129',
    timestamp: new Date(Date.now() - 3600000 * 5).toISOString(),
    settledAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    description: 'Metro smart transit pass recharge',
  },
  {
    id: 'tx-004',
    txId: 'TXN-33B9C1100AA2',
    type: 'SEND',
    amountPaise: 40000, // ₹400.00
    senderUpiId: 'prachi@okaxis',
    receiverUpiId: 'cafe.delight@okaxis',
    senderDeviceId: 'DEV-PIXEL-8A-90F',
    receiverDeviceId: 'DEV-CAFE-POS-02',
    status: 'SETTLED',
    medium: 'QR_OFFLINE',
    sequenceNumber: 12,
    nonce: '9900a1b2c3d4e5f6',
    prevTxHash: '00112233445566778899aabbccddeeff00112233445566778899aabbccddeeff',
    idempotencyKey: 'IDEM-prachi@okaxis-12-9900a1',
    timestamp: new Date(Date.now() - 3600000 * 26).toISOString(),
    settledAt: new Date(Date.now() - 3600000 * 20).toISOString(),
    description: 'Sandwich & latte lunch',
  },
  {
    id: 'tx-005',
    txId: 'TXN-11F2E8899A04',
    type: 'SEND',
    amountPaise: 900000, // ₹9,000.00 (Exceeds offline cap!)
    senderUpiId: 'prachi@okaxis',
    receiverUpiId: 'electronics.hub@okaxis',
    senderDeviceId: 'DEV-PIXEL-8A-90F',
    receiverDeviceId: 'DEV-POS-HUB-01',
    status: 'REJECTED',
    medium: 'BLUETOOTH_LE',
    sequenceNumber: 15,
    nonce: 'ff00ee11dd22cc33',
    prevTxHash: 'd3f281e01928bc3210459a8820cfb89012aef912048592019384729103847192',
    idempotencyKey: 'IDEM-prachi@okaxis-15-ff00ee',
    timestamp: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
    description: 'Wireless earbuds (Offline limit exceeded)',
    failureReason: 'Transaction amount exceeds maximum single offline transfer limit (₹2,000.00).',
  },
];

export const MOCK_NEARBY_DEVICES: NearbyDevice[] = [
  {
    id: 'DEV-BLE-01',
    name: 'Sharma Groceries POS',
    upiId: 'sharma.groceries@okhdfc',
    rssi: -48,
    distanceApprox: '~ 1.2 meters',
    pairingStatus: 'CONNECTED',
    supportedProtocols: ['BLE 5.2', 'Secure-P2P-v1', 'Ed25519-Signed'],
    batteryLevel: 94,
  },
  {
    id: 'DEV-BLE-02',
    name: "Rahul's Phone (Pixel 7)",
    upiId: 'rahul.kumar@okicici',
    rssi: -62,
    distanceApprox: '~ 3.5 meters',
    pairingStatus: 'UNPAIRED',
    supportedProtocols: ['BLE 5.0', 'Secure-P2P-v1'],
    batteryLevel: 68,
  },
  {
    id: 'DEV-BLE-03',
    name: 'Metro Gate Automated Terminal #4',
    upiId: 'metro.transit@okaxis',
    rssi: -78,
    distanceApprox: '~ 7.0 meters',
    pairingStatus: 'UNPAIRED',
    supportedProtocols: ['BLE 5.2', 'NFC-Bridge', 'Ed25519-Signed'],
  },
  {
    id: 'DEV-BLE-04',
    name: 'Cafe Delight Terminal',
    upiId: 'cafe.delight@okaxis',
    rssi: -84,
    distanceApprox: '~ 9.8 meters',
    pairingStatus: 'UNPAIRED',
    supportedProtocols: ['BLE 5.0', 'Acoustic-Fallback'],
    batteryLevel: 82,
  },
];

export const MOCK_OFFLINE_QUEUE: OfflineQueueItem[] = [
  {
    id: 'Q-001',
    transaction: MOCK_TRANSACTIONS[0],
    queuedAt: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
    retryCount: 0,
    syncStatus: 'QUEUED',
    conflictFlag: 'NONE',
  },
  {
    id: 'Q-002',
    transaction: MOCK_TRANSACTIONS[1],
    queuedAt: new Date(Date.now() - 1000 * 60 * 55).toISOString(),
    retryCount: 1,
    syncStatus: 'QUEUED',
    conflictFlag: 'NONE',
  },
];

export const MOCK_SECURITY_EVENTS: SecurityEvent[] = [
  {
    id: 'SEC-001',
    title: 'Ed25519 Signature Verified',
    description: 'Incoming payment packet TXN-7B32E001DD94 validated using sender public key.',
    severity: 'INFO',
    timestamp: new Date(Date.now() - 1000 * 60 * 55).toISOString(),
    category: 'SIGNATURE_CHECK',
    status: 'MITIGATED',
  },
  {
    id: 'SEC-002',
    title: 'Single-Use Nonce Enforced',
    description: 'Unique cryptographic nonce registered in local O(1) table. Replay vector closed.',
    severity: 'INFO',
    timestamp: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
    category: 'REPLAY_CHECK',
    status: 'MITIGATED',
  },
  {
    id: 'SEC-003',
    title: 'Offline Limit Breach Blocked',
    description: 'Attempted ₹9,000 transfer exceeded cycle authorization ceiling (₹5,000 cap).',
    severity: 'WARNING',
    timestamp: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
    category: 'LIMIT_ENFORCEMENT',
    status: 'BLOCKED',
  },
  {
    id: 'SEC-004',
    title: 'WAL State Consistency Check Passed',
    description: 'SHA-256 state checksum verified after storage engine reload. No bit-rot detected.',
    severity: 'INFO',
    timestamp: new Date(Date.now() - 3600000 * 12).toISOString(),
    category: 'CRASH_RECOVERY',
    status: 'MITIGATED',
  },
];

export const MOCK_CHART_ACTIVITY = [
  { day: 'Mon', spentPaise: 45000, receivedPaise: 20000, offlineCount: 2 },
  { day: 'Tue', spentPaise: 80000, receivedPaise: 50000, offlineCount: 4 },
  { day: 'Wed', spentPaise: 35000, receivedPaise: 0, offlineCount: 1 },
  { day: 'Thu', spentPaise: 120000, receivedPaise: 30000, offlineCount: 5 },
  { day: 'Fri', spentPaise: 65000, receivedPaise: 85000, offlineCount: 3 },
  { day: 'Sat', spentPaise: 95000, receivedPaise: 40000, offlineCount: 4 },
  { day: 'Sun (Today)', spentPaise: 35000, receivedPaise: 12000, offlineCount: 2 },
];

export const MOCK_ALLOCATION_HISTORY: OfflineAllocationHistory[] = [
  {
    id: 'ALLOC-01',
    amountPaise: 500000,
    allocatedAt: new Date(Date.now() - 3600000 * 48).toISOString(),
    expiresAt: new Date(Date.now() + 3600000 * 120).toISOString(),
    cycleSequence: 14,
    status: 'ACTIVE',
  },
  {
    id: 'ALLOC-02',
    amountPaise: 500000,
    allocatedAt: new Date(Date.now() - 3600000 * 200).toISOString(),
    expiresAt: new Date(Date.now() - 3600000 * 50).toISOString(),
    cycleSequence: 13,
    status: 'RECONCILED',
  },
];
