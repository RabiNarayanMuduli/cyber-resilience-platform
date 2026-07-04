import axios from 'axios'

// In development, Vite proxies /api → http://localhost:8000
const apiClient = axios.create({
  baseURL: '/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
})

/**
 * Fetch the latest audit log entries from the backend.
 * @param {number} limit - Max records to return (default 50)
 * @returns {Promise<Array>} - Array of audit log objects
 */
export const fetchAuditLogs = async (limit = 50) => {
  const response = await apiClient.get(`/threats/audit-logs?limit=${limit}`)
  return response.data
}

/**
 * Send a network flow log to the backend for anomaly detection.
 * @param {Object} logData - NetworkLogInput payload
 * @returns {Promise<Object>} - Detection result with score and actions
 */
export const detectAnomaly = async (logData) => {
  const response = await apiClient.post('/threats/detect', logData)
  return response.data
}

export default apiClient
