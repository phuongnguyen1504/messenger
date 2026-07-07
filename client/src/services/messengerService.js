import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// Create axios instance with default config
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests if available
api.interceptors.request.use(
  (config) => {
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

export const messengerService = {
  // User related API calls
  getUsers: async (search = '', limit = 20) => {
    const response = await api.get(`/users?search=${search}&limit=${limit}`);
    return response.data.users;
  },

  getUser: async (userId) => {
    const response = await api.get(`/users/${userId}`);
    return response.data.user;
  },

  addContact: async (userId) => {
    const response = await api.post(`/users/${userId}/contact`);
    return response.data;
  },

  removeContact: async (userId) => {
    const response = await api.delete(`/users/${userId}/contact`);
    return response.data;
  },

  getContacts: async () => {
    const response = await api.get('/users/contacts/list');
    return response.data.contacts;
  },

  blockUser: async (userId) => {
    const response = await api.post(`/users/${userId}/block`);
    return response.data;
  },

  unblockUser: async (userId) => {
    const response = await api.delete(`/users/${userId}/block`);
    return response.data;
  },

  getBlockedUsers: async () => {
    const response = await api.get('/users/blocked/list');
    return response.data.blockedUsers;
  },

  // Conversation related API calls
  getConversations: async () => {
    const response = await api.get('/conversations');
    return response.data.conversations;
  },

  getConversation: async (conversationId) => {
    const response = await api.get(`/conversations/${conversationId}`);
    return response.data.conversation;
  },

  createConversation: async (conversationData) => {
    const response = await api.post('/conversations', conversationData);
    return response.data.conversation;
  },

  updateConversation: async (conversationId, updateData) => {
    const response = await api.put(`/conversations/${conversationId}`, updateData);
    return response.data.conversation;
  },

  leaveConversation: async (conversationId) => {
    const response = await api.post(`/conversations/${conversationId}/leave`);
    return response.data;
  },

  addParticipant: async (conversationId, userId) => {
    const response = await api.post(`/conversations/${conversationId}/participants`, { userId });
    return response.data;
  },

  removeParticipant: async (conversationId, userId) => {
    const response = await api.delete(`/conversations/${conversationId}/participants/${userId}`);
    return response.data;
  },

  // Message related API calls
  getMessages: async (conversationId, page = 1, limit = 50) => {
    const response = await api.get(`/messages/${conversationId}?page=${page}&limit=${limit}`);
    return response.data;
  },

  sendMessage: async (messageData) => {
    const response = await api.post('/messages', messageData);
    return response.data.messageData;
  },

  editMessage: async (messageId, content) => {
    const response = await api.put(`/messages/${messageId}`, { content });
    return response.data.messageData;
  },

  deleteMessage: async (messageId) => {
    const response = await api.delete(`/messages/${messageId}`);
    return response.data;
  },

  markMessageRead: async (messageId) => {
    const response = await api.put(`/messages/${messageId}/read`);
    return response.data;
  },

  searchMessages: async (conversationId, query, page = 1, limit = 20) => {
    const response = await api.get(`/messages/search/${conversationId}?query=${query}&page=${page}&limit=${limit}`);
    return response.data;
  },
}; 