export interface AuthStore {
  isLoading: boolean;
  isError: boolean;
  userId: number;
  accessToken: string;
  login: (payload: { username: string; password: string }) => Promise<boolean>;
  logout: () => Promise<void>;
  refreshToken: () => Promise<void>;
  checkCredential: () => Promise<void>;
}

export interface Auth {
  name: string;
}
