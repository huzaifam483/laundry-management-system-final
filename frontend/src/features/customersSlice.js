import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api from "../api";
import { getError } from "../utils/helpers";

export const fetchCustomers = createAsyncThunk("customers/fetch", async (params, { rejectWithValue }) => {
  try {
    const res = await api.get("/customers", { params });
    return res.data; // { customers, total }
  } catch (error) {
    return rejectWithValue(getError(error));
  }
});

export const saveCustomer = createAsyncThunk("customers/save", async ({ id, ...data }, { rejectWithValue }) => {
  try {
    const res = id ? await api.put(`/customers/${id}`, data) : await api.post("/customers", data);
    return res.data;
  } catch (error) {
    return rejectWithValue(getError(error));
  }
});

export const deleteCustomer = createAsyncThunk("customers/delete", async (id, { rejectWithValue }) => {
  try {
    await api.delete(`/customers/${id}`);
    return id;
  } catch (error) {
    return rejectWithValue(getError(error));
  }
});

const customersSlice = createSlice({
  name: "customers",
  initialState: { items: [], total: 0, loading: false, error: null },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchCustomers.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(fetchCustomers.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.customers;
        state.total = action.payload.total;
      })
      .addCase(fetchCustomers.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export default customersSlice.reducer;
