import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api from "../api";
import { getError } from "../utils/helpers";

export const fetchOrders = createAsyncThunk("orders/fetch", async (params, { rejectWithValue }) => {
  try {
    const res = await api.get("/orders", { params });
    return res.data; // { orders, total }
  } catch (error) {
    return rejectWithValue(getError(error));
  }
});

export const createOrder = createAsyncThunk("orders/create", async (order, { rejectWithValue }) => {
  try {
    const res = await api.post("/orders", order);
    return res.data;
  } catch (error) {
    return rejectWithValue(getError(error));
  }
});

export const checkoutOrder = createAsyncThunk("orders/checkout", async (payload, { rejectWithValue }) => {
  try {
    const res = await api.post("/orders/checkout", payload);
    return res.data;
  } catch (error) {
    return rejectWithValue(getError(error));
  }
});

export const updateOrderStatus = createAsyncThunk("orders/status", async ({ id, status }, { rejectWithValue }) => {
  try {
    const res = await api.put(`/orders/${id}/status`, { status });
    return res.data;
  } catch (error) {
    return rejectWithValue(getError(error));
  }
});

export const updatePaymentStatus = createAsyncThunk("orders/payment", async ({ id, payment_status }, { rejectWithValue }) => {
  try {
    await api.put(`/orders/${id}/payment`, { payment_status });
    return { id, payment_status };
  } catch (error) {
    return rejectWithValue(getError(error));
  }
});

export const deleteOrder = createAsyncThunk("orders/delete", async (id, { rejectWithValue }) => {
  try {
    await api.delete(`/orders/${id}`);
    return id;
  } catch (error) {
    return rejectWithValue(getError(error));
  }
});

const ordersSlice = createSlice({
  name: "orders",
  initialState: { items: [], total: 0, loading: false, error: null },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchOrders.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(fetchOrders.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.orders;
        state.total = action.payload.total;
      })
      .addCase(fetchOrders.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Keep the table in sync without refetching everything
      .addCase(updateOrderStatus.fulfilled, (state, action) => {
        const order = state.items.find((o) => o.id === action.payload.id);
        if (order) order.status = action.payload.status;
      })
      .addCase(updatePaymentStatus.fulfilled, (state, action) => {
        const order = state.items.find((o) => o.id === action.payload.id);
        if (order) order.payment_status = action.payload.payment_status;
      });
  },
});

export default ordersSlice.reducer;
