import axios from 'axios';
import { API_BASE_URL } from '../../../config/apiBaseUrl.js';

// A free Render instance can take up to a minute to wake up, so requests get time to finish.
const API = axios.create({
    baseURL: `${API_BASE_URL}/api/payments`,
    withCredentials: true,
    timeout: 60000,
});

function toError(error) {
    if (error.response?.data?.message) return { message: error.response.data.message, status: error.response.status };
    if (error.code === 'ECONNABORTED') return { message: 'The server took too long to respond. Please try again.' };
    return { message: 'Could not reach the server. Check your connection and try again.' };
}

export async function CreatePaymentIntent() {
    try {
        const response = await API.post('/create-intent');
        return response.data;
    } catch (error) {
        throw toError(error);
    }
}

export async function GetPaymentStatus(paymentId) {
    try {
        const response = await API.get(`/${encodeURIComponent(paymentId)}`);
        return response.data;
    } catch (error) {
        throw toError(error);
    }
}
