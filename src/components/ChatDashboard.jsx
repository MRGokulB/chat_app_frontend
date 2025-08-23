import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  Send,
  LogOut,
  User,
  Circle,
  MessageCircle,
  X,
} from 'lucide-react';
import io from 'socket.io-client';
import { useAppDispatch, useAppSelector } from '../hooks/redux';
import { logoutUser } from '../store/slices/authSlice';
import {
  searchUsers,
  loadChatHistory,
  loadMessages,
  sendMessage,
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
} from '../store/slices/chatSlice';

const ChatDashboard = () => {
  const dispatch = useAppDispatch();

  // Auth state
  const { user } = useAppSelector((state) => state.auth);

  // Chat state
  const {
    selectedUser,
    messages,
    chatHistory,
    searchResults,
    searchTerm,
    onlineUsers,
    typingUsers,
    isSearching,
    isLoadingMessages,
    isLoadingChatHistory,
    isSendingMessage,
    showUserSearch,
    socket
  } = useAppSelector((state) => state.chat);

  // Local component state
  const [newMessage, setNewMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  // Initialize socket connection and load chat history
  useEffect(() => {
    if (user) {
      dispatch({ type: 'chat/setCurrentUserId', payload: user.id });
      // Load chat history on component mount
      dispatch(loadChatHistory());

      const newSocket = io('http://localhost:5000');
      dispatch(setSocket(newSocket));

      newSocket.on('connect', () => {
        newSocket.emit('authenticate', localStorage.getItem('token'));
      });

      // Handle online users list
      newSocket.on('onlineUsers', (users) => {
        dispatch(setOnlineUsers(users));
      });

      // Handle user status changes
      newSocket.on('userStatusChange', ({ userId, isOnline }) => {
        dispatch(updateUserOnlineStatus({ userId, isOnline }));
      });

      // Handle new messages
      newSocket.on('newMessage', message => {
        // Ensure new messages have the current user ID
        const messageWithUserId = {
          ...message,
          currentUserId: user.id
        };
        dispatch(addMessage(messageWithUserId));
      });

      // Handle typing status
      newSocket.on('userTyping', ({ senderId, typing }) => {
        dispatch(updateTypingStatus({ senderId, typing }));
      });

      // Handle user disconnection
      newSocket.on('userDisconnected', ({ userId }) => {
        dispatch(updateUserOnlineStatus({ userId, isOnline: false }));
      });

      return () => {
        newSocket.disconnect();
        dispatch(setSocket(null));
      };
    }
  }, [user, dispatch]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      dispatch(resetChat());
    };
  }, [dispatch]);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Search users with debounce
  useEffect(() => {
    const delayedSearch = setTimeout(() => {
      if (searchTerm.trim()) {
        dispatch(searchUsers(searchTerm));
      }
    }, 300);

    return () => clearTimeout(delayedSearch);
  }, [searchTerm, dispatch]);

  // Load messages when user is selected
  useEffect(() => {
    if (selectedUser) {
      dispatch(loadMessages(selectedUser._id));
    }
  }, [selectedUser, dispatch]);

  // Clear typing timeout on unmount
  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, []);

  const handleLogout = () => {
    dispatch(logoutUser());
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedUser || isSendingMessage) return;

    const messageContent = newMessage.trim();
    setNewMessage('');

    // Stop typing immediately
    if (socket && isTyping) {
      socket.emit('typing', { receiverId: selectedUser._id, typing: false });
      setIsTyping(false);
    }

    // Clear typing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    dispatch(sendMessage({
      receiverId: selectedUser._id,
      content: messageContent
    }));
  };

  const handleTyping = (e) => {
    setNewMessage(e.target.value);

    if (socket && selectedUser) {
      if (!isTyping && e.target.value.trim()) {
        setIsTyping(true);
        socket.emit('typing', { receiverId: selectedUser._id, typing: true });
      }

      // Clear previous timeout
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }

      // Stop typing after 1 second of inactivity
      typingTimeoutRef.current = setTimeout(() => {
        if (isTyping) {
          setIsTyping(false);
          socket.emit('typing', { receiverId: selectedUser._id, typing: false });
        }
      }, 1000);
    }
  };

  // Stop typing when input loses focus or is empty
  useEffect(() => {
    if (!newMessage.trim() && isTyping && socket && selectedUser) {
      setIsTyping(false);
      socket.emit('typing', { receiverId: selectedUser._id, typing: false });
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    }
  }, [newMessage, isTyping, socket, selectedUser]);

  const handleSelectUser = (selectedUser) => {
    dispatch(setSelectedUser(selectedUser));
    dispatch(markChatAsRead(user._id)); 
  };

  const handleSearchTermChange = (e) => {
    dispatch(setSearchTerm(e.target.value));
  };

  const handleToggleUserSearch = () => {
    dispatch(setShowUserSearch(!showUserSearch));
    if (!showUserSearch) {
      dispatch(setSearchTerm(''));
    }
  };

  const isUserOnline = (userId) => {
    return onlineUsers.includes(userId);
  };

  const isUserTyping = (userId) => {
    return typingUsers.includes(userId);
  };

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatLastSeen = (lastSeen) => {
    const now = new Date();
    const lastSeenDate = new Date(lastSeen);
    const diffInMinutes = Math.floor((now - lastSeenDate) / 60000);

    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`;
    return lastSeenDate.toLocaleDateString();
  };

  const formatMessageTime = (timestamp) => {
    const now = new Date();
    const messageDate = new Date(timestamp);
    const diffInMinutes = Math.floor((now - messageDate) / 60000);

    if (diffInMinutes < 60) return formatTime(timestamp);
    if (diffInMinutes < 1440) return formatTime(timestamp);
    return messageDate.toLocaleDateString();
  };

  const truncateMessage = (message, maxLength = 40) => {
    if (!message) return '';
    return message.length > maxLength ? message.substring(0, maxLength) + '...' : message;
  };
  const isOwnMessage = (message) => {
    if (!user || !message) return false;
    
    // Check multiple possible formats for sender ID
    let senderId;
    if (typeof message.sender === 'string') {
      senderId = message.sender;
    } else if (message.sender && message.sender._id) {
      senderId = message.sender._id;
    } else if (message.sender && message.sender.id) {
      senderId = message.sender.id;
    }
    
    return senderId === user.id || senderId === user._id;
  };
 

  return (
    <div className="h-screen bg-gray-100 flex">
      {/* Sidebar */}
      <div className="w-80 bg-white border-r border-gray-200 flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-gray-200 bg-indigo-600 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-indigo-500 rounded-full flex items-center justify-center">
                <User className="w-6 h-6" />
              </div>
              <div>
                <h2 className="font-semibold">{user?.username}</h2>
                <p className="text-indigo-200 text-sm">Online</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <button
                onClick={handleToggleUserSearch}
                className="p-2 hover:bg-indigo-500 rounded-lg transition-colors"
                title="Search users"
              >
                <Search className="w-5 h-5" />
              </button>
              <button
                onClick={handleLogout}
                className="p-2 hover:bg-indigo-500 rounded-lg transition-colors"
                title="Logout"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Search Panel */}
        {showUserSearch && (
          <div className="p-4 border-b border-gray-200 bg-gray-50">
            <div className="relative">
              <input
                type="text"
                placeholder="Search users..."
                value={searchTerm}
                onChange={handleSearchTermChange}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <Search className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" />
              <button
                onClick={() => {
                  dispatch(setShowUserSearch(false));
                  dispatch(setSearchTerm(''));
                }}
                className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Search Results */}
            {isSearching && (
              <div className="mt-3 text-center text-gray-500">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-indigo-600 mx-auto"></div>
              </div>
            )}

            {searchResults.length > 0 && !isSearching && (
              <div className="mt-3 max-h-60 overflow-y-auto">
                {searchResults.map((searchUser) => (
                  <div
                    key={searchUser._id}
                    onClick={() => handleSelectUser(searchUser)}
                    className="flex items-center p-2 hover:bg-gray-100 rounded-lg cursor-pointer"
                  >
                    <div className="relative">
                      <div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center">
                        <User className="w-6 h-6 text-gray-600" />
                      </div>
                      <Circle
                        className={`absolute -bottom-1 -right-1 w-4 h-4 ${isUserOnline(searchUser._id) ? 'text-green-500 fill-green-500' : 'text-gray-400 fill-gray-400'
                          }`}
                      />
                    </div>
                    <div className="ml-3 flex-1">
                      <p className="font-medium text-gray-900">{searchUser.username}</p>
                      <p className="text-sm text-gray-500">
                        {isUserOnline(searchUser._id) ? 'Online' : `Last seen ${formatLastSeen(searchUser.lastSeen)}`}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {searchTerm && !isSearching && searchResults.length === 0 && (
              <div className="mt-3 text-center text-gray-500 text-sm">
                No users found
              </div>
            )}
          </div>
        )}

        {/* Chat History */}
        <div className="flex-1 overflow-y-auto">
          {!showUserSearch && (
            <>
              {isLoadingChatHistory ? (
                <div className="p-4 text-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto"></div>
                </div>
              ) : chatHistory.length > 0 ? (
                <div className="divide-y divide-gray-200">
                  {chatHistory.map((chat) => (
            <div
              key={chat.user._id}
              onClick={() => handleSelectUser(chat.user)}
              className={`p-4 hover:bg-gray-50 cursor-pointer transition-colors ${
                selectedUser?._id === chat.user._id
                  ? "bg-indigo-50 border-r-2 border-indigo-500"
                  : ""
              }`}
            >
              <div className="flex items-center space-x-3">
                <div className="relative">
                  <div className="w-12 h-12 bg-gray-300 rounded-full flex items-center justify-center">
                    <User className="w-7 h-7 text-gray-600" />
                  </div>
                  <Circle
                    className={`absolute -bottom-1 -right-1 w-4 h-4 ${
                      isUserOnline(chat.user._id)
                        ? "text-green-500 fill-green-500"
                        : "text-gray-400 fill-gray-400"
                    }`}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-gray-900 truncate">
                      {chat.user.username}
                    </h3>
                    <span className="text-xs text-gray-500">
                      {formatMessageTime(chat.lastMessage?.timestamp)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-gray-600 truncate">
                      {isUserTyping(chat.user._id) ? (
                        <span className="text-indigo-600 italic">typing...</span>
                      ) : (
                        truncateMessage(chat.lastMessage?.content)
                      )}
                    </p>
                    {chat.unreadCount > 0 && (
                      <span className="bg-indigo-600 text-white text-xs rounded-full px-2 py-1 min-w-[20px] text-center">
                        {chat.unreadCount}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
                </div>
              ) : (
                <div className="p-4 text-center text-gray-500">
                  <MessageCircle className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <p>No conversations yet</p>
                  <p className="text-sm mt-1">Click search to find users and start chatting</p>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
              {selectedUser ? (
                <>
                  {/* Chat Header */}
                  <div className="p-4 border-b border-gray-200 bg-white">
                    <div className="flex items-center">
                      <div className="relative">
                        <div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center">
                          <User className="w-6 h-6 text-gray-600" />
                        </div>
                        <Circle
                          className={`absolute -bottom-1 -right-1 w-4 h-4 ${
                            isUserOnline(selectedUser._id) ? 'text-green-500 fill-green-500' : 'text-gray-400 fill-gray-400'
                          }`}
                        />
                      </div>
                      <div className="ml-3">
                        <h3 className="font-semibold text-gray-900">{selectedUser.username}</h3>
                        <p className="text-sm text-gray-500">
                          {isUserOnline(selectedUser._id) ? (
                            'Online'
                          ) : (
                            `Last seen ${formatLastSeen(selectedUser.lastSeen)}`
                          )}
                        </p>
                      </div>
                    </div>
                  </div>
      
                  {/* Messages */}
                  <div className="flex-1 overflow-y-auto p-4 space-y-4">
                    {isLoadingMessages && (
                      <div className="text-center">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto" />
                      </div>
                    )}
      
                    {messages.map(m => {
                      const isOwn = isOwnMessage(m);
                      return (
                        <div key={m._id} className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
                          <div
                            className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                              isOwn ? 'bg-indigo-600 text-white' : 'bg-gray-200 text-gray-900'
                            }`}
                          >
                            <p className="text-sm">{m.content}</p>
                            <p className={`text-xs mt-1 ${isOwn ? 'text-indigo-200' : 'text-gray-500'}`}>
                              {formatTime(m.timestamp)}
                            </p>
                          </div>
                        </div>
                      );
                    })}
      
                    {/* Typing Indicator */}
                    {isUserTyping(selectedUser._id) && (
                      <div className="flex justify-start">
                        <div className="bg-gray-200 text-gray-900 px-4 py-2 rounded-lg max-w-xs">
                          <div className="flex space-x-1">
                            <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" />
                            <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                            <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                          </div>
                        </div>
                      </div>
                    )}
      
                    <div ref={messagesEndRef} />
                  </div>
      
                  {/* Message Input */}
                  <div className="p-4 border-t border-gray-200 bg-white">
                    <form onSubmit={handleSendMessage} className="flex space-x-3">
                      <input
                        type="text"
                        value={newMessage}
                        onChange={handleTyping}
                        placeholder="Type a message..."
                        disabled={isSendingMessage}
                        className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
                      />
                      <button
                        type="submit"
                        disabled={!newMessage.trim() || isSendingMessage}
                        className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
                      >
                        {isSendingMessage ? (
                          <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white" />
                        ) : (
                          <Send className="w-5 h-5" />
                        )}
                      </button>
                    </form>
                  </div>
                </>
              ) : (
                <div className="flex-1 flex items-center justify-center bg-gray-50">
                  <div className="text-center">
                    <MessageCircle className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                    <h3 className="text-xl font-medium text-gray-900 mb-2">Welcome to Chat App</h3>
                    <p className="text-gray-500 mb-4">
                      {chatHistory.length > 0
                        ? 'Select a conversation or search for new users'
                        : 'Search for users to start your first conversation'}
                    </p>
                    <button
                      onClick={() => dispatch(setShowUserSearch(true))}
                      className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
                    >
                      Find Users
                    </button>
                  </div>
                </div>
              )}
            </div>
    </div>
  );
};
export default ChatDashboard;