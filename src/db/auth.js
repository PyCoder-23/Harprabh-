import api from './api';

export const authService = {
  login: async (username, password) => {
    try {
      const data = await api.loginUser(username, password);
      // Save token to localStorage for persistent session
      localStorage.setItem('hgp_token', data.token);
      return data.user;
    } catch (error) {
      console.error("Login failed:", error);
      throw error;
    }
  },

  getCurrentUser: async () => {
    const token = localStorage.getItem('hgp_token');
    if (!token) return null;

    try {
      // Validate token with backend and get fresh user data
      const user = await api.getCurrentUser();
      return user;
    } catch (error) {
      console.error("Session invalid:", error);
      localStorage.removeItem('hgp_token');
      return null;
    }
  },

  logout: () => {
    localStorage.removeItem('hgp_token');
  }
};
