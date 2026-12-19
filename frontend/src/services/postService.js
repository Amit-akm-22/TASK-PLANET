import api from './api';

export const postService = {
  async getPosts({ page = 1, limit = 10, search = '', tab = 'all' } = {}) {
    const res = await api.get('/posts', {
      params: { page, limit, search, tab },
    });
    return res.data;
  },

  async getPostById(id) {
    const res = await api.get(`/posts/${id}`);
    return res.data;
  },

  async createPost(formData) {
    const res = await api.post('/posts', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },

  async deletePost(id) {
    const res = await api.delete(`/posts/${id}`);
    return res.data;
  },

  async toggleLike(id) {
    const res = await api.post(`/posts/${id}/like`);
    return res.data;
  },

  async getPostLikes(id) {
    const res = await api.get(`/posts/${id}/likes`);
    return res.data;
  },

  async addComment(id, text) {
    const res = await api.post(`/posts/${id}/comments`, { text });
    return res.data;
  },

  async getComments(id) {
    const res = await api.get(`/posts/${id}/comments`);
    return res.data;
  },
};
