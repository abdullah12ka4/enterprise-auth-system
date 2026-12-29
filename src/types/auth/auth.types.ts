export interface User {
  id: string;
  firstName: string;
  lastName: string | null;
  // REPLACED: avatar type and ADDED profile fields.
  // WHY: Matches what the backend returns, so TypeScript accepts it.
  avatar?: string | null;
  phoneNumber?: string | null;
  gender?: "Male" | "Female" | "Other" | null;
  address?: string | null;
  city?: string | null;
  country?: string | null;
  zipCode?: string | null;
  email: string;
  createdAt: string;
  updatedAt: string;

  roles: string[];
  permissions: string[];
}

export interface RegisterRequest {
  firstName: string;
  lastName?: string;
  email: string;
  password: string;
}

export interface RegisterResponse {
  statusCode: number;
  message: string;
  data: User;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  statusCode: number;
  message: string;
  tokenType: "Bearer";
  expiresIn: number;
  accessToken: string;
  session: {
    id: string;
    expiresAt: string;
  };
  user: User;
}

export interface RefreshResponse {
  statusCode: number;
  message: string;
  tokenType: "Bearer";
  expiresIn: number;
  accessToken: string;
  session: {
    id: string;
    refreshTokenExpiresAt: string;
  };
}

export interface ProfileResponse {
  message: string;
  user: User & {
    sessionId: string;
  };
}

export interface Session {
  id: string;
  userAgent: string | null;
  ipAddress: string | null;
  createdAt: string;
  lastUsedAt: string | null;
  expiresAt: string;
  isCurrentSession: boolean;
}

export interface SessionsResponse {
  statusCode: number;
  message: string;
  data: Session[];
}

export interface LogoutResponse {
  statusCode: number;
  message: string;
}

export interface LogoutAllResponse extends LogoutResponse {
  revokedSessions: number;
}
