import axios from 'axios';

// Create axios instance
const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:8000/api',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    // Add auth token if available
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    // Handle auth errors
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// API Service class
class ApiService {
  // Auth endpoints
  async login(username: string, password: string) {
    return api.post('/auth/login', { username, password });
  }

  async register(username: string, email: string, password: string) {
    return api.post('/auth/register', { username, email, password });
  }

  async refreshToken(token: string) {
    return api.post('/auth/refresh', {}, {
      headers: { Authorization: `Bearer ${token}` }
    });
  }

  async getCurrentUser() {
    return api.get('/auth/me');
  }

  // Terminal endpoints
  async executeCommand(command: string, sessionId: string) {
    return api.post('/terminal/execute', {
      command,
      session_id: sessionId
    });
  }

  async getSessionInfo(sessionId: string) {
    return api.get(`/terminal/sessions/${sessionId}`);
  }

  // File operations
  async listFiles(path: string = '') {
    return api.get(`/files/list/${path}`);
  }

  async fileOperation(operation: string, path: string, content?: string, destination?: string) {
    return api.post('/files/operation', {
      operation,
      path,
      content,
      destination
    });
  }

  // AI endpoints
  async processAICommand(command: string, sessionId: string) {
    return api.post('/ai/process', {
      command,
      session_id: sessionId
    });
  }

  async getCommandSuggestions(command: string, sessionId: string) {
    return api.post('/ai/suggest', {
      command,
      session_id: sessionId
    });
  }

  // System monitoring
  async getSystemInfo() {
    return api.get('/system/info');
  }

  async getSystemMonitor() {
    return api.get('/system/monitor');
  }

  // Collaboration
  async inviteUser(sessionId: string, userId: string) {
    return api.post('/collaboration/invite', {
      session_id: sessionId,
      user_id: userId
    });
  }

  async getUserSessions(userId: string) {
    return api.get(`/collaboration/sessions/${userId}`);
  }

  // Health check
  async healthCheck() {
    return api.get('/health');
  }

  // Generic methods
  async get(url: string, config?: any) {
    return api.get(url, config);
  }

  async post(url: string, data?: any, config?: any) {
    return api.post(url, data, config);
  }

  async put(url: string, data?: any, config?: any) {
    return api.put(url, data, config);
  }

  async delete(url: string, config?: any) {
    return api.delete(url, config);
  }
}

export const apiService = new ApiService();
export default api;
