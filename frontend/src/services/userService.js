import api from './api';

export const userService = {
  async searchUsers(q) {
    const res = await api.get('/users/search', { params: { q } });
    return res.data;
  },

  async getUserById(id) {
    const res = await api.get(`/users/${id}`);
    return res.data;
  },

  async updateProfile(formData) {
    const res = await api.put('/users/profile', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },

  async getUserPosts(id, { page = 1, limit = 10, filter = 'posts' } = {}) {
    const res = await api.get(`/users/${id}/posts`, {
      params: { page, limit, filter },
    });
    return res.data;
  },

  async getSuggestions(limit = 12) {
    const res = await api.get('/users/suggestions', { params: { limit } });
    return res.data;
  },

  async toggleFollow(id) {
    const res = await api.post(`/users/${id}/follow`);
    return res.data;
  },
};
