
import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import type { User } from "@/types/auth/auth.types";

interface AuthState {
  accessToken: string | null;
  user: User | null;
  sessionId: string | null;
  isAuthenticated: boolean;
  initialized: boolean;
}

const initialState: AuthState = {
  accessToken: null,
  user: null,
  sessionId: null,
  isAuthenticated: false,
  initialized: false,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setCredentials: (
      state,
      action: PayloadAction<{
        accessToken: string;
        user: User;
        sessionId: string;
      }>
    ) => {
      state.accessToken = action.payload.accessToken;
      state.user = action.payload.user;
      state.sessionId = action.payload.sessionId;
      state.isAuthenticated = true;
      state.initialized = true;
    },

    setAccessToken: (
      state,
      action: PayloadAction<string>
    ) => {
      state.accessToken = action.payload;
      state.isAuthenticated = true;
    },

    setUser: (state, action: PayloadAction<User>) => {
      state.user = action.payload;
    },

    clearCredentials: (state) => {
      state.accessToken = null;
      state.user = null;
      state.sessionId = null;
      state.isAuthenticated = false;
      state.initialized = true;
    },

    setInitialized: (state) => {
      state.initialized = true;
    },
  },
});

export const {
  setCredentials,
  setAccessToken,
  setUser,
  clearCredentials,
  setInitialized,
} = authSlice.actions;

export default authSlice.reducer;
