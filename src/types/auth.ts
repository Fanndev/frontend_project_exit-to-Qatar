export type AccountRole = "admin" | "staff";

export interface AuthStore {
  isLoading: boolean;
  isError: boolean;
  userId: number;
  accessToken: string;
  role: AccountRole | null;
  clearSession: () => void;
  syncStoredSession: () => boolean;
  syncCurrentAccount: (account: { id: number; role: AccountRole; is_active: boolean }) => boolean;
  login: (payload: { username: string; password: string }) => Promise<boolean>;
  logout: () => Promise<void>;
  checkCredential: () => Promise<boolean>;
}

export interface Auth {
  name: string;
}
