import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  Search, 
  Send, 
  LogOut, 
  User, 
  Circle,
  MessageCircle,
  X,
  Settings
} from 'lucide-react';
import io from 'socket.io-client';
import api from '../services/api';

const ChatDashboard = () => {
  const { user, logout } = useAuth();
  const [socket, setSocket] = useState(null);
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState(new Set());
  const [typingUsers, setTypingUsers] = useState(new Set());
  const [isTyping, setIsTyping] = useState(false);
  const [showUserSearch, setShowUserSearch] = useState(false);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  // Initialize socket connection
  useEffect(() => {
    if (user) {
      const newSocket = io('http://localhost:5000');
      setSocket(newSocket);

      newSocket.on('connect', () => {
        newSocket.emit('authenticate', localStorage.getItem('token'));
      });

      newSocket.on('newMessage', (message) => {
        if (selectedUser && (message.sender._id === selectedUser._id || message.receiver._id === selectedUser._id)) {
          setMessages(prev => [...prev, message]);
        }
      });

      newSocket.on('userStatusChange', ({ userId, isOnline }) => {
        setOnlineUsers(prev => {
          const newSet = new Set(prev);
          if (isOnline) {
            newSet.add(userId);
          } else {
            newSet.delete(userId);
          }
          return newSet;
        });
      });

      newSocket.on('userTyping', ({ senderId, typing }) => {
        setTypingUsers(prev => {
          const newSet = new Set(prev);
          if (typing) {
            newSet.add(senderId);
          } else {
            newSet.delete(senderId);
          }
          return newSet;
        });
      });

      return () => {
        newSocket.disconnect();
      };
    }
  }, [user, selectedUser]);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Search users
  useEffect(() => {
    const searchUsers = async () => {
      if (searchTerm.trim()) {
        setIsSearching(true);
        try {
          const response = await api.get(`/api/users?search=${searchTerm}`);
          setSearchResults(response.data);
        } catch (error) {
          console.error('Search error:', error);
        } finally {
          setIsSearching(false);
        }
      } else {
        setSearchResults([]);
      }
    };

    const delayedSearch = setTimeout(searchUsers, 300);
    return () => clearTimeout(delayedSearch);
  }, [searchTerm]);

  // Load messages when user is selected
  useEffect(() => {
    const loadMessages = async () => {
      if (selectedUser) {
        try {
          const response = await api.get(`/api/messages/${selectedUser._id}`);
          setMessages(response.data);
        } catch (error) {
          console.error('Error loading messages:', error);
        }
      }
    };

    loadMessages();
  }, [selectedUser]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedUser) return;

    const messageData = {
      receiverId: selectedUser._id,
      content: newMessage.trim()
    };

    try {
      const response = await api.post('/api/messages', messageData);
      setMessages(prev => [...prev, response.data]);
      setNewMessage('');
      
      // Stop typing
      if (socket && isTyping) {
        socket.emit('typing', { receiverId: selectedUser._id, typing: false });
        setIsTyping(false);
      }
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  const handleTyping = (e) => {
    setNewMessage(e.target.value);
    
    if (socket && selectedUser) {
      if (!isTyping) {
        setIsTyping(true);
        socket.emit('typing', { receiverId: selectedUser._id, typing: true });
      }

      // Clear previous timeout
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }

      // Stop typing after 1 second of inactivity
      typingTimeoutRef.current = setTimeout(() => {
        setIsTyping(false);
        socket.emit('typing', { receiverId: selectedUser._id, typing: false });
      }, 1000);
    }
  };

  const selectUser = (selectedUser) => {
    setSelectedUser(selectedUser);
    setShowUserSearch(false);
    setSearchTerm('');
    setSearchResults([]);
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
                onClick={() => setShowUserSearch(!showUserSearch)}
                className="p-2 hover:bg-indigo-500 rounded-lg transition-colors"
                title="Search users"
              >
                <Search className="w-5 h-5" />
              </button>
              <button
                onClick={logout}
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
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <Search className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" />
              <button
                onClick={() => {
                  setShowUserSearch(false);
                  setSearchTerm('');
                  setSearchResults([]);
                }}
                className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            
            {/* Search Results */}
            {searchResults.length > 0 && (
              <div className="mt-3 max-h-60 overflow-y-auto">
                {searchResults.map((searchUser) => (
                  <div
                    key={searchUser._id}
                    onClick={() => selectUser(searchUser)}
                    className="flex items-center p-2 hover:bg-gray-100 rounded-lg cursor-pointer"
                  >
                    <div className="relative">
                      <div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center">
                        <User className="w-6 h-6 text-gray-600" />
                      </div>
                      <Circle 
                        className={`absolute -bottom-1 -right-1 w-4 h-4 ${
                          onlineUsers.has(searchUser._id) ? 'text-green-500 fill-green-500' : 'text-gray-400 fill-gray-400'
                        }`} 
                      />
                    </div>
                    <div className="ml-3 flex-1">
                      <p className="font-medium text-gray-900">{searchUser.username}</p>
                      <p className="text-sm text-gray-500">
                        {onlineUsers.has(searchUser._id) ? 'Online' : `Last seen ${formatLastSeen(searchUser.lastSeen)}`}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Chat List - Placeholder */}
        <div className="flex-1 overflow-y-auto">
          {!showUserSearch && !selectedUser && (
            <div className="p-4 text-center text-gray-500">
              <MessageCircle className="w-12 h-12 mx-auto mb-3 text-gray-300" />
              <p>Click search to find users and start chatting</p>
            </div>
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
                      onlineUsers.has(selectedUser._id) ? 'text-green-500 fill-green-500' : 'text-gray-400 fill-gray-400'
                    }`} 
                  />
                </div>
                <div className="ml-3">
                  <h3 className="font-semibold text-gray-900">{selectedUser.username}</h3>
                  <p className="text-sm text-gray-500">
                    {onlineUsers.has(selectedUser._id) ? 'Online' : `Last seen ${formatLastSeen(selectedUser.lastSeen)}`}
                    {typingUsers.has(selectedUser._id) && (
                      <span className="text-indigo-600 ml-2">typing...</span>
                    )}
                  </p>
                </div>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.map((message) => (
                <div
                  key={message._id}
                  className={`flex ${message.sender._id === user.id ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                      message.sender._id === user.id
                        ? 'bg-indigo-600 text-white'
                        : 'bg-gray-200 text-gray-900'
                    }`}
                  >
                    <p className="text-sm">{message.content}</p>
                    <p className={`text-xs mt-1 ${
                      message.sender._id === user.id ? 'text-indigo-200' : 'text-gray-500'
                    }`}>
                      {formatTime(message.timestamp)}
                    </p>
                  </div>
                </div>
              ))}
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
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="submit"
                  disabled={!newMessage.trim()}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Send className="w-5 h-5" />
                </button>
              </form>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center bg-gray-50">
            <div className="text-center">
              <MessageCircle className="w-16 h-16 mx-auto mb-4 text-gray-300" />
              <h3 className="text-xl font-medium text-gray-900 mb-2">Welcome to Chat App</h3>
              <p className="text-gray-500 mb-4">Select a user to start messaging</p>
              <button
                onClick={() => setShowUserSearch(true)}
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