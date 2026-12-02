import { apiClient } from './apiClient';

/**
 * Prediction History Service.
 * Prepared for PostgreSQL-backed prediction logs via FastAPI.
 */
export const historyService = {
  async getPredictionHistory(params = {}) {
    const response = await apiClient.get('/api/predictions', { params });
    return response.data;
  },

  async getPredictionById(predictionId) {
    const response = await apiClient.get(`/api/predictions/${predictionId}`);
    return response.data;
  },
};
