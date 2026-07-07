import React from 'react';
import { format } from 'date-fns';
import { Check, CheckCheck } from 'lucide-react';

const Message = ({ message, isOwn }) => {
  const getMessageTime = () => {
    return format(new Date(message.createdAt), 'HH:mm');
  };

  const getReadStatus = () => {
    if (!isOwn) return null;
    
    if (message.readBy && message.readBy.length > 0) {
      return <CheckCheck className="w-4 h-4 text-blue-500" />;
    }
    
    return <Check className="w-4 h-4 text-gray-400" />;
  };

  const renderMessageContent = () => {
    switch (message.messageType) {
      case 'image':
        return (
          <div className="space-y-2">
            {message.attachments && message.attachments.length > 0 ? (
              <>
                <img 
                  src={message.attachments[0].url} 
                  alt="Message attachment" 
                  className="max-w-xs rounded-lg"
                />
                <div className="text-sm text-gray-500">
                  {message.attachments[0].filename}
                </div>
              </>
            ) : (
              <img 
                src={message.content} 
                alt="Message attachment" 
                className="max-w-xs rounded-lg"
              />
            )}
          </div>
        );
      
      case 'file':
        return (
          <div className="flex items-center space-x-2 p-2 bg-gray-100 rounded-lg">
            <div className="w-8 h-8 bg-messenger-blue rounded flex items-center justify-center">
              <span className="text-white text-xs">📎</span>
            </div>
            <div>
              <div className="text-sm font-medium">{message.attachments[0]?.filename}</div>
              <div className="text-xs text-gray-500">
                {Math.round((message.attachments[0]?.size || 0) / 1024)} KB
              </div>
            </div>
          </div>
        );
      
      default:
        return (
          <div className="text-sm">
            {message.content}
            {message.edited && (
              <span className="text-xs text-gray-500 ml-2">(edited)</span>
            )}
          </div>
        );
    }
  };

  return (
    <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-xs lg:max-w-md ${isOwn ? 'order-2' : 'order-1'}`}>
        {!isOwn && (
          <div className="flex items-center space-x-2 mb-1">
            <img
              src={message.sender.avatar || `https://ui-avatars.com/api/?name=${message.sender.firstName} ${message.sender.lastName}&background=0084ff&color=fff`}
              alt={message.sender.firstName}
              className="w-6 h-6 rounded-full"
            />
            <span className="text-xs font-medium text-gray-700">
              {message.sender.firstName} {message.sender.lastName}
            </span>
          </div>
        )}
        
        <div
          className={`rounded-lg px-3 py-2 ${
            isOwn
              ? 'bg-messenger-blue text-white'
              : 'bg-gray-200 text-gray-900'
          } ${message.pending ? 'opacity-70' : ''}`}
        >
          {renderMessageContent()}
        </div>
        
        <div className={`flex items-center space-x-1 mt-1 ${isOwn ? 'justify-end' : 'justify-start'}`}>
          <span className="text-xs text-gray-500">
            {getMessageTime()}
          </span>
          {getReadStatus()}
        </div>
      </div>
    </div>
  );
};

export default Message; 