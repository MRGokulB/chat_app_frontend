  import { configureStore } from '@reduxjs/toolkit';
  import authReducer from './slices/authSlice';
  import chatReducer from './slices/chatSlice';

  export const store = configureStore({
    reducer: {
      auth: authReducer,
      chat: chatReducer,
    },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware({
        serializableCheck: {
          // Ignore these action types for serializable check
          ignoredActions: [
            'chat/setSocket',
            'chat/setOnlineUsers',
            'chat/updateUserOnlineStatus',
            'chat/updateTypingStatus'
          ],
          // Ignore these field paths in all actions
          ignoredActionsPaths: ['payload.socket'],
          // Ignore these paths in the state
          ignoredPaths: ['chat.socket', 'chat.onlineUsers', 'chat.typingUsers'],
        },
      }),
    devTools: process.env.NODE_ENV !== 'production',
  });

  