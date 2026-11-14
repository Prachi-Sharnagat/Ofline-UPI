import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

export const apiService = {
  getAccount: async (upiId: string) => {
    const res = await apiClient.get(`/accounts/${upiId}`);
    return res.data;
  },

  registerAccount: async (data: { upiId: string; publicKey: string; onlineBalance?: number }) => {
    const res = await apiClient.post('/accounts/register', data);
    return res.data;
  },

  reconcileBatch: async (batchData: any) => {
    const res = await apiClient.post('/sync/reconcile', batchData);
    return res.data;
  },
};
