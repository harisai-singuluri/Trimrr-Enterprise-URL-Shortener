export interface User {
  id: number;
  email: string;
  name: string;
  profilePic: string | null;
  role: string;
  createdAt?: string;
}

export interface AuthResponse {
  token: string;
  tokenType?: string;
  user: User;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  profilePic?: File | null;
}
