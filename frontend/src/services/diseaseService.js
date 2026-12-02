import { apiClient } from './apiClient';

/**
 * Shrimp Disease Screening Service.
 * Prepared for future MobileNetV2 image classification integration in FastAPI.
 */
export const diseaseService = {
  async detectDisease({ imageFile, pondName }) {
    const formData = new FormData();
    formData.append('file', imageFile);
    if (pondName && pondName.trim()) {
      formData.append('pond_name', pondName.trim());
    }
    const response = await apiClient.post('/api/disease/detect', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },
};
