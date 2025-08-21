import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';

// Async thunks for chat operations
export const searchUsers = createAsyncThunk(
  'chat/searchUsers',
  async (searchTerm, { rejectWithValue }) => {
    try {
      const response = await api.get(`/api/users?search=${searchTerm}`);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Search failed');
    }
  }
);

export const loadChatHistory = createAsyncThunk(
  'chat/loadChatHistory',
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get('/api/chats');
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to load chat history');
    }
  }
);

export const loadMessages = createAsyncThunk(
  'chat/loadMessages',
  async (userId, { rejectWithValue }) => {
    try {
      const response = await api.get(`/api/messages/${userId}`);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to load messages');
    }
  }
);

export const sendMessage = createAsyncThunk(
  'chat/sendMessage',
  async ({ receiverId, content }, { rejectWithValue }) => {
    try {
      const response = await api.post('/api/messages', { receiverId, content });
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to send message');
    }
  }
);

const initialState = {
  selectedUser: null,
  messages: [],
  chatHistory: [],
  searchResults: [],
  searchTerm: '',
  onlineUsers: [],
  typingUsers: [],
  isSearching: false,
  isLoadingMessages: false,
  isLoadingChatHistory: false,
  isSendingMessage: false,
  error: null,
  socket: null,
  showUserSearch: false
};

const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    setSelectedUser: (state, action) => {
      state.selectedUser = action.payload;
      state.messages = [];
      state.showUserSearch = false;
      state.searchTerm = '';
      state.searchResults = [];
    },
    
    setSocket: (state, action) => {
      state.socket = action.payload;
    },
    
    setSearchTerm: (state, action) => {
      state.searchTerm = action.payload;
    },
    
    setShowUserSearch: (state, action) => {
      state.showUserSearch = action.payload;
    },
    
    addMessage: (state, action) => {
      state.messages.push(action.payload);
      
      // Update chat history with latest message
      const existingChatIndex = state.chatHistory.findIndex(
        chat => chat.user._id === (action.payload.sender._id === action.payload.currentUserId ? 
                                   action.payload.receiver._id : action.payload.sender._id)
      );
      
      if (existingChatIndex >= 0) {
        state.chatHistory[existingChatIndex].lastMessage = action.payload;
        state.chatHistory[existingChatIndex].updatedAt = action.payload.timestamp;
        // Move to top
        const updatedChat = state.chatHistory.splice(existingChatIndex, 1)[0];
        state.chatHistory.unshift(updatedChat);
      }
    },
    
    setOnlineUsers: (state, action) => {
      state.onlineUsers = action.payload;
    },
    
    updateUserOnlineStatus: (state, action) => {
      const { userId, isOnline } = action.payload;
      if (isOnline) {
        if (!state.onlineUsers.includes(userId)) {
          state.onlineUsers.push(userId);
        }
      } else {
        state.onlineUsers = state.onlineUsers.filter(id => id !== userId);
      }
      
      // Update chat history online status
      const chatIndex = state.chatHistory.findIndex(chat => chat.user._id === userId);
      if (chatIndex >= 0) {
        state.chatHistory[chatIndex].user.isOnline = isOnline;
      }
    },
    
    setTypingUsers: (state, action) => {
      state.typingUsers = action.payload;
    },
    
    updateTypingStatus: (state, action) => {
      const { senderId, typing } = action.payload;
      if (typing) {
        if (!state.typingUsers.includes(senderId)) {
          state.typingUsers.push(senderId);
        }
      } else {
        state.typingUsers = state.typingUsers.filter(id => id !== senderId);
      }
    },
    
    clearError: (state) => {
      state.error = null;
    },
    
    resetChat: () => initialState
  },
  
  extraReducers: (builder) => {
    builder
      // Search users cases
      .addCase(searchUsers.pending, (state) => {
        state.isSearching = true;
        state.error = null;
      })
      .addCase(searchUsers.fulfilled, (state, action) => {
        state.isSearching = false;
        state.searchResults = action.payload;
      })
      .addCase(searchUsers.rejected, (state, action) => {
        state.isSearching = false;
        state.error = action.payload;
        state.searchResults = [];
      })
      
      // Load chat history cases
      .addCase(loadChatHistory.pending, (state) => {
        state.isLoadingChatHistory = true;
        state.error = null;
      })
      .addCase(loadChatHistory.fulfilled, (state, action) => {
        state.isLoadingChatHistory = false;
        state.chatHistory = action.payload;
      })
      .addCase(loadChatHistory.rejected, (state, action) => {
        state.isLoadingChatHistory = false;
        state.error = action.payload;
      })
      
      // Load messages cases
      .addCase(loadMessages.pending, (state) => {
        state.isLoadingMessages = true;
        state.error = null;
      })
      .addCase(loadMessages.fulfilled, (state, action) => {
        state.isLoadingMessages = false;
        state.messages = action.payload;
      })
      .addCase(loadMessages.rejected, (state, action) => {
        state.isLoadingMessages = false;
        state.error = action.payload;
      })
      
      // Send message cases
      .addCase(sendMessage.pending, (state) => {
        state.isSendingMessage = true;
        state.error = null;
      })
      .addCase(sendMessage.fulfilled, (state, action) => {
        state.isSendingMessage = false;
        state.messages.push(action.payload);
      })
      .addCase(sendMessage.rejected, (state, action) => {
        state.isSendingMessage = false;
        state.error = action.payload;
      });
  }
});

export const {
  setSelectedUser,
  setSocket,
  setSearchTerm,
  setShowUserSearch,
  addMessage,
  setOnlineUsers,
  updateUserOnlineStatus,
  setTypingUsers,
  updateTypingStatus,
  clearError,
  resetChat
} = chatSlice.actions;

export default chatSlice.reducer;