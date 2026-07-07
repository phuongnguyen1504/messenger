// MongoDB initialization script
db = db.getSiblingDB('messenger');

// Create collections
db.createCollection('users');
db.createCollection('conversations');
db.createCollection('messages');

// Create indexes for better performance
db.users.createIndex({ "email": 1 }, { unique: true });
db.users.createIndex({ "username": 1 }, { unique: true });
db.users.createIndex({ "status": 1 });
db.users.createIndex({ "lastSeen": 1 });

db.conversations.createIndex({ "participants": 1 });
db.conversations.createIndex({ "lastMessageAt": -1 });
db.conversations.createIndex({ "type": 1 });

db.messages.createIndex({ "conversationId": 1, "createdAt": -1 });
db.messages.createIndex({ "sender": 1 });
db.messages.createIndex({ "content": "text" });

// Create a test user for development
db.users.insertOne({
  username: "testuser",
  email: "test@example.com",
  password: "$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi", // "password"
  firstName: "Test",
  lastName: "User",
  avatar: null,
  status: "online",
  lastSeen: new Date(),
  bio: "Test user for development",
  contacts: [],
  blockedUsers: [],
  createdAt: new Date(),
  updatedAt: new Date()
});

print("MongoDB initialization completed successfully!"); 