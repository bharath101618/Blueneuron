
import { apiClient } from './apiClient';

// ==========================================
// BACKEND HEALTH
// ==========================================

export async function checkBackendHealth() {
  try {
    const response = await apiClient.get('/api/health', {
      timeout: 3000,
    });

    return response.status === 200;
  } catch (error) {
    console.error('Backend health check failed:', error);
    return false;
  }
}


// ==========================================
// DASHBOARD
// ==========================================

export async function fetchDashboardData() {
  const response = await apiClient.get('/api/dashboard');
  return response.data;
}


// ==========================================
// POND MANAGEMENT
// ==========================================

export async function fetchPonds() {
  const response = await apiClient.get('/api/ponds');

  const data = response.data;

  return Array.isArray(data)
    ? { ponds: data }
    : data;
}


export async function createPond(payload) {
  const response = await apiClient.post('/api/ponds', payload);
  return response.data;
}


// ==========================================
// WATER QUALITY ANALYSIS
// ==========================================

export async function analyzeWaterQuality(payload) {
  const response = await apiClient.post(
    '/api/analyze-pond',
    payload
  );

  return response.data;
}


// ==========================================
// SHRIMP DISEASE DETECTION
// ==========================================

export async function detectShrimpDisease(formData) {
  const response = await apiClient.post(
    '/api/detect-disease',
    formData
  );

  return response.data;
}


// ==========================================
// ANALYSIS HISTORY
// ==========================================

export async function fetchAnalysisHistory() {
  const response = await apiClient.get(
    '/api/analysis-history?limit=100'
  );

  return response.data;
}


// ==========================================
// GET HISTORY DETAIL
// ==========================================

export async function fetchAnalysisDetail(
  analysisType,
  analysisId
) {
  const response = await apiClient.get(
    `/api/analysis-history/${encodeURIComponent(analysisType)}/${analysisId}`
  );

  return response.data;
}


// ==========================================
// DELETE HISTORY RECORD
// ==========================================

export async function deleteAnalysis(
  analysisType,
  analysisId
) {
  const response = await apiClient.delete(
    `/api/analysis-history/${encodeURIComponent(analysisType)}/${analysisId}`
  );

  return response.data;
}


// ==========================================
// USER PROFILE
// ==========================================

export async function fetchUserProfile() {
  const response = await apiClient.get('/api/auth/profile');
  return response.data;
}


export async function updateUserProfile(payload) {
  const response = await apiClient.put(
    '/api/auth/profile',
    payload
  );

  return response.data;
}
