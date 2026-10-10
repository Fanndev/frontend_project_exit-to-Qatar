export type AccountRole = "admin" | "staff";

export interface AuthStore {
  isLoading: boolean;
  isError: boolean;
  userId: number;
  accessToken: string;
  role: AccountRole | null;
  clearSession: () => void;
  login: (payload: { username: string; password: string }) => Promise<boolean>;
  logout: () => Promise<void>;
  checkCredential: () => Promise<boolean>;
}

export interface Auth {
  name: string;
}
