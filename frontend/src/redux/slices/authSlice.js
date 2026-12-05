
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";

import {
  loginUser,
  registerUser,
  verifyEmailOTP,
  resendEmailOTP,
  getRoles
} from "../../services/api";

const getStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem("user")) || null;
  } catch {
    return null;
  }
};

const initialState = {
  user: getStoredUser(),
  token: localStorage.getItem("token") || null,

  roles: [],

  loading: false,
  error: null
};

/* LOGIN */

export const login = createAsyncThunk(
  "auth/login",
  async (data, thunkAPI) => {
    try {
      const res = await loginUser(data);

      localStorage.setItem("token", res.token);
      localStorage.setItem(
        "user",
        JSON.stringify(res.user)
      );

      return res;
    } catch (err) {
      return thunkAPI.rejectWithValue(
        err.response?.data?.message || "Login failed"
      );
    }
  }
);

/* REGISTER */

export const registerUserThunk = createAsyncThunk(
  "auth/register",
  async (data, thunkAPI) => {
    try {
      // Registration sends OTP but does not create a login session.
      const res = await registerUser(data);

      return res;
    } catch (err) {
      return thunkAPI.rejectWithValue(
        err.response?.data?.message || "Registration failed"
      );
    }
  }
);

/* VERIFY EMAIL */

export const verifyEmailThunk = createAsyncThunk(
  "auth/verifyEmail",
  async (data, thunkAPI) => {
    try {
      const res = await verifyEmailOTP(data);

      // Store session only after successful OTP verification.
      localStorage.setItem("token", res.token);
      localStorage.setItem(
        "user",
        JSON.stringify(res.user)
      );

      return res;
    } catch (err) {
      return thunkAPI.rejectWithValue(
        err.response?.data?.message || "OTP verification failed"
      );
    }
  }
);

/* RESEND OTP */

export const resendOTPThunk = createAsyncThunk(
  "auth/resendOTP",
  async (data, thunkAPI) => {
    try {
      return await resendEmailOTP(data);
    } catch (err) {
      return thunkAPI.rejectWithValue(
        err.response?.data?.message || "Unable to resend OTP"
      );
    }
  }
);

/* FETCH ROLES */

export const fetchRoles = createAsyncThunk(
  "auth/fetchRoles",
  async (_, thunkAPI) => {
    try {
      return await getRoles();
    } catch (err) {
      return thunkAPI.rejectWithValue(
        err.response?.data?.message || "Failed to fetch roles"
      );
    }
  }
);

const authSlice = createSlice({
  name: "auth",
  initialState,

  reducers: {
    logout: (state) => {
      state.user = null;
      state.token = null;

      localStorage.removeItem("token");
      localStorage.removeItem("user");
    },

    clearAuthError: (state) => {
      state.error = null;
    }
  },

  extraReducers: (builder) => {
    builder

      /* LOGIN */

      .addCase(login.pending, (state) => {
        state.loading = true;
        state.error = null;
      })

      .addCase(login.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
      })

      .addCase(login.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      /* REGISTER */

      .addCase(registerUserThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })

      .addCase(registerUserThunk.fulfilled, (state) => {
        state.loading = false;
        // Do not set user or token here.
      })

      .addCase(registerUserThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      /* VERIFY EMAIL */

      .addCase(verifyEmailThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })

      .addCase(verifyEmailThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
      })

      .addCase(verifyEmailThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      /* RESEND OTP */

      .addCase(resendOTPThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })

      .addCase(resendOTPThunk.fulfilled, (state) => {
        state.loading = false;
      })

      .addCase(resendOTPThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      /* ROLES */

      .addCase(fetchRoles.pending, (state) => {
        state.loading = true;
      })

      .addCase(fetchRoles.fulfilled, (state, action) => {
        state.loading = false;
        state.roles = action.payload;
      })

      .addCase(fetchRoles.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  }
});

export const { logout, clearAuthError } = authSlice.actions;

export default authSlice.reducer;
