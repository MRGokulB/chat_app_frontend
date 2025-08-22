
import React from 'react';

const EnhancedTypingIndicator = ({ 
  username, 
  showUsername = false,
  variant = 'bubble', // 'bubble', 'inline', 'minimal'
  size = 'sm',
  className = ''
}) => {
  const dotSizes = {
    xs: 'w-1 h-1',
    sm: 'w-2 h-2',
    md: 'w-3 h-3'
  };

  const containerSizes = {
    xs: 'px-2 py-1 text-xs',
    sm: 'px-3 py-2 text-sm', 
    md: 'px-4 py-3 text-base'
  };

  // Bubble variant (like WhatsApp)
  if (variant === 'bubble') {
    return (
      <div className={`flex justify-start ${className}`}>
        <div className={`bg-gray-200 text-gray-900 rounded-lg ${containerSizes[size]} max-w-xs`}>
          {showUsername && (
            <div className="text-xs text-gray-500 mb-1">{username}</div>
          )}
          <div className="flex items-center space-x-1">
            <div className={`${dotSizes[size]} bg-gray-500 rounded-full animate-bounce`} />
            <div 
              className={`${dotSizes[size]} bg-gray-500 rounded-full animate-bounce`}
              style={{ animationDelay: '0.1s' }}
            />
            <div 
              className={`${dotSizes[size]} bg-gray-500 rounded-full animate-bounce`}
              style={{ animationDelay: '0.2s' }}
            />
          </div>
        </div>
      </div>
    );
  }

  // Inline variant (for status text)
  if (variant === 'inline') {
    return (
      <div className={`flex items-center space-x-2 ${className}`}>
        <span className="text-indigo-600 text-sm">typing</span>
        <div className="flex items-center space-x-1">
          <div className={`${dotSizes[size]} bg-indigo-600 rounded-full animate-bounce`} />
          <div 
            className={`${dotSizes[size]} bg-indigo-600 rounded-full animate-bounce`}
            style={{ animationDelay: '0.1s' }}
          />
          <div 
            className={`${dotSizes[size]} bg-indigo-600 rounded-full animate-bounce`}
            style={{ animationDelay: '0.2s' }}
          />
        </div>
      </div>
    );
  }

  // Minimal variant (just dots)
  return (
    <div className={`flex items-center space-x-1 ${className}`}>
      <div className={`${dotSizes[size]} bg-gray-500 rounded-full animate-bounce`} />
      <div 
        className={`${dotSizes[size]} bg-gray-500 rounded-full animate-bounce`}
        style={{ animationDelay: '0.1s' }}
      />
      <div 
        className={`${dotSizes[size]} bg-gray-500 rounded-full animate-bounce`}
        style={{ animationDelay: '0.2s' }}
      />
    </div>
  );
};

export default EnhancedTypingIndicator;