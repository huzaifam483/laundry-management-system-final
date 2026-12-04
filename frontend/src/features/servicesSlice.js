import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api from "../api";
import { getError } from "../utils/helpers";

export const fetchServices = createAsyncThunk("services/fetch", async (params, { rejectWithValue }) => {
  try {
    const res = await api.get("/services", { params });
    return res.data; // { services, total }
  } catch (error) {
    return rejectWithValue(getError(error));
  }
});

export const saveService = createAsyncThunk("services/save", async ({ id, name, price }, { rejectWithValue }) => {
  try {
    const res = id
      ? await api.put(`/services/${id}`, { name, price })
      : await api.post("/services", { name, price });
    return res.data;
  } catch (error) {
    return rejectWithValue(getError(error));
  }
});

export const deleteService = createAsyncThunk("services/delete", async (id, { rejectWithValue }) => {
  try {
    await api.delete(`/services/${id}`);
    return id;
  } catch (error) {
    return rejectWithValue(getError(error));
  }
});

const servicesSlice = createSlice({
  name: "services",
  initialState: { items: [], total: 0, loading: false, error: null },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchServices.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(fetchServices.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.services;
        state.total = action.payload.total;
      })
      .addCase(fetchServices.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export default servicesSlice.reducer;
