# Facebook Messenger Clone

A real-time messaging application built with React, Node.js, Socket.io, MongoDB, Redis, and MySQL.

## 🚀 Features

- **Real-time Messaging**: Instant message delivery using Socket.io
- **User Authentication**: JWT-based authentication system
- **File Attachments**: Support for image and file uploads
- **Contact Management**: Add and manage contacts
- **Responsive Design**: Modern UI with Tailwind CSS
- **Docker Support**: Containerized development and production environments

## 📋 Prerequisites

- Docker and Docker Compose
- Node.js 18+ (for local development)

## 🏗️ Project Structure

```
messenger/
├── client/                 # React frontend
│   ├── env.sample.dev     # Frontend development environment template
│   └── env.sample.production # Frontend production environment template
├── server/                 # Node.js backend
│   ├── env.sample.dev     # Backend development environment template
│   └── env.sample.production # Backend production environment template
├── docker/                 # Docker configurations
├── scripts/                # Run scripts
├── docker-compose.dev.yml # Development Docker Compose
├── docker-compose.yml     # Production Docker Compose
└── README.md              # This file
```

## 🚀 Quick Start

### Development Environment

**Prerequisites:**
1. Copy environment files:
   ```bash
   copy client\env.sample.dev client\.env
   copy server\env.sample.dev server\.env
   ```

2. Start development:
   ```bash
   npm run dev
   ```

3. Access the application:
   - **Frontend**: http://localhost:3000
   - **Backend**: http://localhost:5000

### Production Environment

**Prerequisites:**
1. Copy environment files:
   ```bash
   copy client\env.sample.production client\.env
   copy server\env.sample.production server\.env
   ```

2. Start production:
   ```bash
   npm run prod
   ```

3. Access the application:
   - **Application**: http://localhost
   - **Backend API**: http://localhost/api

## 📁 Environment Configuration

### Development Environment

**Frontend (`client/env.sample.dev`):**
- `REACT_APP_API_URL=http://localhost:5000/api`
- `REACT_APP_SOCKET_URL=http://localhost:5000`
- Debug mode enabled

**Backend (`server/env.sample.dev`):**
- `MONGODB_URI=mongodb://mongodb:27017/messenger`
- `REDIS_URL=redis://redis:6379`
- Development logging

### Production Environment

**Frontend (`client/env.sample.production`):**
- `REACT_APP_API_URL=http://localhost/api`
- `REACT_APP_SOCKET_URL=http://localhost`
- Production optimizations

**Backend (`server/env.sample.production`):**
- `MONGODB_URI=mongodb://messenger_user:messenger_pass@mongodb:27017/messenger?authSource=admin`
- `REDIS_URL=redis://redis:6379`
- Production logging

## 📊 Services

### Development Services
- **Frontend**: React dev server with hot reload
- **Backend**: Node.js with auto-restart
- **MongoDB**: No authentication required
- **Redis**: In-memory cache
- **MySQL**: Database for additional features

### Production Services
- **Frontend**: Built React app served by Nginx
- **Backend**: Optimized Node.js server
- **MongoDB**: With authentication
- **Redis**: Persistent cache
- **MySQL**: Production database
- **Nginx**: Reverse proxy and SSL termination

## 🔍 Troubleshooting

### Common Issues

1. **Port conflicts**: Ensure ports 3000, 5000, 27017, 6379, 3306 are available
2. **Container startup failures**: Check logs with `docker-compose logs [service]`
3. **Environment issues**: Verify `.env` files exist in `client/` and `server/` folders

### Development Issues

```bash
# View development logs
docker-compose -f docker-compose.dev.yml logs -f

# Restart development environment
docker-compose -f docker-compose.dev.yml down
npm run dev
```

### Production Issues

```bash
# View production logs
docker-compose logs -f

# Restart production environment
docker-compose down
npm run prod
```

## 🛡️ Security

- JWT tokens for authentication
- Password hashing with bcrypt
- CORS configuration
- Rate limiting
- Environment-specific secrets

## 📝 API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user

### Messages
- `GET /api/messages/:conversationId` - Get messages
- `POST /api/messages` - Send message
- `DELETE /api/messages/:id` - Delete message

### Conversations
- `GET /api/conversations` - Get user conversations
- `POST /api/conversations` - Create conversation
- `PUT /api/conversations/:id` - Update conversation

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test in both development and production
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For issues and questions:
1. Check the troubleshooting section
2. Review Docker logs
3. Verify environment configuration
4. Create an issue with detailed error information 