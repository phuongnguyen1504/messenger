import React from 'react';

const UserItem = ({ user, onClick, isSelected }) => {
  const getFullName = () => {
    return `${user.firstName} ${user.lastName}`;
  };

  const getStatusColor = () => {
    switch (user.status) {
      case 'online':
        return 'bg-green-500';
      case 'away':
        return 'bg-yellow-500';
      default:
        return 'bg-gray-400';
    }
  };

  return (
    <div
      onClick={onClick}
      className={`flex items-center space-x-3 p-3 cursor-pointer transition-colors hover:bg-gray-50 ${
        isSelected ? 'bg-messenger-blue bg-opacity-10 border-r-2 border-messenger-blue' : ''
      }`}
    >
      {/* Avatar */}
      <div className="relative flex-shrink-0">
        <img
          src={user.avatar || `https://ui-avatars.com/api/?name=${getFullName()}&background=0084ff&color=fff`}
          alt={getFullName()}
          className="w-12 h-12 rounded-full object-cover"
        />
        <div className={`absolute -bottom-1 -right-1 w-4 h-4 ${getStatusColor()} border-2 border-white rounded-full`}></div>
        {isSelected && (
          <div className="absolute inset-0 bg-messenger-blue bg-opacity-20 rounded-full flex items-center justify-center">
            <div className="w-6 h-6 bg-messenger-blue rounded-full flex items-center justify-center">
              <span className="text-white text-xs">✓</span>
            </div>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <h3 className="text-sm font-medium text-gray-900 truncate">
          {getFullName()}
        </h3>
        <p className="text-sm text-gray-600 truncate">
          @{user.username}
        </p>
        {user.bio && (
          <p className="text-xs text-gray-500 truncate mt-1">
            {user.bio}
          </p>
        )}
      </div>
    </div>
  );
};

export default UserItem; 