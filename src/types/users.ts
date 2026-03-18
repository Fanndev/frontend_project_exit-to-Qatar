export interface UserStore {
  isLoading: boolean;
  isError: boolean;
  user: User;
  login: () => Promise<void>;
  logout: () => Promise<void>;
}

export interface User {
  name: string;
}
