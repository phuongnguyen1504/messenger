import React from 'react';
import Message from './Message';

const MessageList = ({ messages, currentUser, onLoadMore, hasMore, loading }) => {
  const handleScroll = (e) => {
    const { scrollTop } = e.target;
    if (scrollTop === 0 && hasMore && !loading) {
      onLoadMore();
    }
  };

  return (
    <div 
      className="flex-1 overflow-y-auto p-4 space-y-4"
      onScroll={handleScroll}
    >
      {loading && hasMore && (
        <div className="flex justify-center py-4">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-messenger-blue"></div>
        </div>
      )}
      
      {messages.map((message) => (
        <Message
          key={message._id}
          message={message}
          isOwn={message.sender._id === currentUser._id}
        />
      ))}
      
      {messages.length === 0 && !loading && (
        <div className="flex items-center justify-center h-full">
          <div className="text-center text-gray-500">
            <p>No messages yet</p>
            <p className="text-sm">Start the conversation!</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default MessageList; 