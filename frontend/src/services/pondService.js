import { apiClient } from './apiClient';

/**
 * Pond Water-Quality Monitoring & Analytics Service.
 * Prepares clean contracts for future FastAPI + MLP model integration.
 */
export const pondService = {
  async getDashboardSummary() {
    const response = await apiClient.get('/api/dashboard/summary');
    return response.data;
  },

  async analyzePondWater(measurements) {
    const payload = {
      pond_name: measurements.pond_name?.trim() || null,
      ph: Number(measurements.ph),
      temperature: Number(measurements.temperature),
      dissolved_oxygen: Number(measurements.dissolved_oxygen),
      tan: Number(measurements.tan),
      nitrite: Number(measurements.nitrite),
      salinity: Number(measurements.salinity),
      alkalinity: Number(measurements.alkalinity),
    };
    const response = await apiClient.post('/api/ponds/analyze', payload);
    return response.data;
  },

  async getAnalytics(filters = {}) {
    const response = await apiClient.get('/api/analytics', { params: filters });
    return response.data;
  },
};
