/**
 * Wallet persistence storage keys
 * All keys are prefixed with 'wallet.' to avoid conflicts
 */

export const WALLET_STORAGE_KEYS = {
  CONNECTED: 'wallet.connected',
  LAST_CONNECTOR_ID: 'wallet.lastConnectorId',
  LAST_ACCOUNTS: 'wallet.lastAccounts',
  LAST_CHAIN_ID: 'wallet.lastChainId',
} as const;

export const FHEVM_STORAGE_KEYS = {
  DECRYPTION_SIGNATURE: (account: string) => `fhevm.decryptionSignature.${account}`,
} as const;

export interface WalletStorage {
  connected: boolean;
  lastConnectorId: string | null;
  lastAccounts: string[];
  lastChainId: number | null;
}

export function getWalletStorage(): WalletStorage {
  if (typeof window === "undefined") {
    return {
      connected: false,
      lastConnectorId: null,
      lastAccounts: [],
      lastChainId: null,
    };
  }

  try {
    const connected = localStorage.getItem(WALLET_STORAGE_KEYS.CONNECTED) === 'true';
    const lastConnectorId = localStorage.getItem(WALLET_STORAGE_KEYS.LAST_CONNECTOR_ID);
    const lastAccountsJson = localStorage.getItem(WALLET_STORAGE_KEYS.LAST_ACCOUNTS);
    const lastChainIdStr = localStorage.getItem(WALLET_STORAGE_KEYS.LAST_CHAIN_ID);

    return {
      connected,
      lastConnectorId: lastConnectorId || null,
      lastAccounts: lastAccountsJson ? JSON.parse(lastAccountsJson) : [],
      lastChainId: lastChainIdStr ? parseInt(lastChainIdStr, 10) : null,
    };
  } catch {
    return {
      connected: false,
      lastConnectorId: null,
      lastAccounts: [],
      lastChainId: null,
    };
  }
}

export function setWalletStorage(storage: Partial<WalletStorage>): void {
  if (typeof window === "undefined") return;

  try {
    if (storage.connected !== undefined) {
      localStorage.setItem(WALLET_STORAGE_KEYS.CONNECTED, String(storage.connected));
    }
    if (storage.lastConnectorId !== undefined) {
      if (storage.lastConnectorId) {
        localStorage.setItem(WALLET_STORAGE_KEYS.LAST_CONNECTOR_ID, storage.lastConnectorId);
      } else {
        localStorage.removeItem(WALLET_STORAGE_KEYS.LAST_CONNECTOR_ID);
      }
    }
    if (storage.lastAccounts !== undefined) {
      if (storage.lastAccounts.length > 0) {
        localStorage.setItem(WALLET_STORAGE_KEYS.LAST_ACCOUNTS, JSON.stringify(storage.lastAccounts));
      } else {
        localStorage.removeItem(WALLET_STORAGE_KEYS.LAST_ACCOUNTS);
      }
    }
    if (storage.lastChainId !== undefined) {
      if (storage.lastChainId !== null) {
        localStorage.setItem(WALLET_STORAGE_KEYS.LAST_CHAIN_ID, String(storage.lastChainId));
      } else {
        localStorage.removeItem(WALLET_STORAGE_KEYS.LAST_CHAIN_ID);
      }
    }
  } catch (error) {
    console.error('Failed to save wallet storage:', error);
  }
}

export function clearWalletStorage(): void {
  if (typeof window === "undefined") return;

  try {
    Object.values(WALLET_STORAGE_KEYS).forEach(key => {
      localStorage.removeItem(key);
    });
  } catch (error) {
    console.error('Failed to clear wallet storage:', error);
  }
}

export function getFhevmDecryptionSignature(account: string): string | null {
  if (typeof window === "undefined") return null;

  try {
    return localStorage.getItem(FHEVM_STORAGE_KEYS.DECRYPTION_SIGNATURE(account));
  } catch {
    return null;
  }
}

export function setFhevmDecryptionSignature(account: string, signature: string): void {
  if (typeof window === "undefined") return;

  try {
    localStorage.setItem(FHEVM_STORAGE_KEYS.DECRYPTION_SIGNATURE(account), signature);
  } catch (error) {
    console.error('Failed to save FHEVM decryption signature:', error);
  }
}

export function clearFhevmDecryptionSignature(account: string): void {
  if (typeof window === "undefined") return;

  try {
    localStorage.removeItem(FHEVM_STORAGE_KEYS.DECRYPTION_SIGNATURE(account));
  } catch (error) {
    console.error('Failed to clear FHEVM decryption signature:', error);
  }
}




