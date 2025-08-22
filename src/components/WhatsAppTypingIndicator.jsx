
import React from 'react';

const WhatsAppTypingIndicator = ({ 
  className = '',
  showText = false,
  text = "typing...",
  dotCount = 3
}) => {
  return (
    <div className={`flex items-center space-x-2 ${className}`}>
      {showText && (
        <span className="text-indigo-600 text-sm italic">{text}</span>
      )}
      <div className="flex space-x-1">
        {Array.from({ length: dotCount }, (_, i) => (
          <div
            key={i}
            className="w-2 h-2 bg-indigo-600 rounded-full animate-bounce"
            style={{ 
              animationDelay: `${i * 0.1}s`,
              animationDuration: '1.4s'
            }}
          />
        ))}
      </div>
    </div>
  );
};

export default WhatsAppTypingIndicator;