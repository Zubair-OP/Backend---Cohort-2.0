import { useDispatch } from 'react-redux';
import { setClientSecret, setPaymentId, setAmount, setLoading, setError, resetPayment } from '../state/payment.slice';
import { CreatePaymentIntent, GetPaymentStatus } from '../service/payment.api.js';

export function usePayment() {
    const dispatch = useDispatch();

    async function handleCreatePaymentIntent() {
        try {
            dispatch(resetPayment());
            dispatch(setLoading(true));
            const response = await CreatePaymentIntent();
            dispatch(setClientSecret(response.clientSecret));
            dispatch(setPaymentId(response.paymentId));
            dispatch(setAmount(response.amount ?? null));
            return response;
        } catch (error) {
            dispatch(setError(error?.message || 'Failed to initiate payment.'));
            throw error;
        } finally {
            dispatch(setLoading(false));
        }
    }

    // Does not touch the checkout state: the success page polls this on its own.
    function handleGetPaymentStatus(paymentId) {
        return GetPaymentStatus(paymentId);
    }

    return { handleCreatePaymentIntent, handleGetPaymentStatus };
}
