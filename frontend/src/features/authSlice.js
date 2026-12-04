import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api from "../api";
import { getError, loadJSON } from "../utils/helpers";

export const loginUser = createAsyncThunk("auth/login", async (credentials, { rejectWithValue }) => {
  try {
    const res = await api.post("/auth/login", credentials);
    return res.data; // { token, user }
  } catch (error) {
    return rejectWithValue(getError(error));
  }
});

export const registerUser = createAsyncThunk("auth/register", async (form, { rejectWithValue }) => {
  try {
    const res = await api.post("/auth/register", form);
    return res.data;
  } catch (error) {
    return rejectWithValue(getError(error));
  }
});

const authSlice = createSlice({
  name: "auth",
  initialState: {
    user: loadJSON("user", null),
    token: localStorage.getItem("token"),
  },
  reducers: {
    logout: (state) => {
      state.user = null;
      state.token = null;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(loginUser.fulfilled, (state, action) => {
      state.user = action.payload.user;
      state.token = action.payload.token;
    });
  },
});

export const { logout } = authSlice.actions;
export default authSlice.reducer;
