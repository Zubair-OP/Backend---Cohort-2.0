import { createSlice } from '@reduxjs/toolkit';

const initialState = {
    clientSecret: null,
    paymentId: null,
    amount: null,
    loading: false,
    error: null,
};

const paymentSlice = createSlice({
    name: 'payment',
    initialState,
    reducers: {
        setClientSecret: (state, action) => {
            state.clientSecret = action.payload;
        },
        setPaymentId: (state, action) => {
            state.paymentId = action.payload;
        },
        setAmount: (state, action) => {
            state.amount = action.payload;
        },
        setLoading: (state, action) => {
            state.loading = action.payload;
        },
        setError: (state, action) => {
            state.error = action.payload;
        },
        resetPayment: () => initialState,
    },
});

export const { setClientSecret, setPaymentId, setAmount, setLoading, setError, resetPayment } = paymentSlice.actions;
export default paymentSlice.reducer;
