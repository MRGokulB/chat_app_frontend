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
  async (userId, { rejectWithValue, getState }) => {
    try {
      const currentUser = getState().auth.user;

      const response = await api.get(`/api/messages/${userId}`);

      const messages = response.data;

      // Ensure each message has the current user ID for proper alignment
      return messages.map(msg => ({
        ...msg,
        currentUserId: currentUser.id
      }));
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
  currentUserId: null,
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

      // 👇 Reset unread count here
  const chat = state.chatHistory.find(
    (c) => c.user._id === action.payload._id
  );
  if (chat) chat.unreadCount = 0;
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
  const message = action.payload;
  const messageWithUserId = {
    ...message,
    currentUserId: message.currentUserId || state.currentUserId
  };

  // Identify other user in the conversation
  const otherUserId =
    message.sender._id === messageWithUserId.currentUserId
      ? message.receiver._id
      : message.sender._id;

  // ✅ Add message to current chat only if open
  if (state.selectedUser && state.selectedUser._id === otherUserId) {
    state.messages.push(messageWithUserId);
  }

  // ✅ Update chat history
  const existingChatIndex = state.chatHistory.findIndex(
    (chat) => chat.user._id === otherUserId
  );

  if (existingChatIndex >= 0) {
    const isCurrentChat =
      state.selectedUser && state.selectedUser._id === otherUserId;

    // Update last message + unreadCount
    state.chatHistory[existingChatIndex].lastMessage = messageWithUserId;
    state.chatHistory[existingChatIndex].updatedAt =
      messageWithUserId.timestamp;
    state.chatHistory[existingChatIndex].unreadCount = isCurrentChat
      ? 0
      : (state.chatHistory[existingChatIndex].unreadCount || 0) + 1;

    // Move chat to top
    const updatedChat = state.chatHistory.splice(existingChatIndex, 1)[0];
    state.chatHistory.unshift(updatedChat);
  } else {
    // New conversation
    state.chatHistory.unshift({
      user:
        message.sender._id === state.currentUserId
          ? message.receiver
          : message.sender,
      lastMessage: messageWithUserId,
      updatedAt: messageWithUserId.timestamp,
      unreadCount: 1
    });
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

    setCurrentUserId: (state, action) => {
      state.currentUserId = action.payload;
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