# CONNECT — Your World. Your People. Your Connect.

**CONNECT** is a full-stack social networking web application that allows users to connect, communicate, and share content with others.

Users can create accounts, manage their profiles, find people, send and accept friend requests, share posts, interact through likes and comments, follow other users, publish stories, and chat in real time.

## ✨ Features

### Authentication & Profile Management
- User registration and login.
- Secure password hashing using bcrypt.
- JWT-based authentication using HTTP-only cookies.
- Edit and manage personal profiles.
- Search and discover other users.

### Friends & Connections
- Send, accept, reject, and cancel friend requests.
- View and manage friends.
- Remove existing friends.
- View mutual friends.
- Automatic handling of mutual friend requests.

### Social Media
- Create text-based posts with image links.
- Like and comment on posts.
- Public and private accounts.
- Follow and unfollow users.
- Send follow requests to private accounts.
- View followers and following lists.
- Share 24-hour stories.
- Following and Explore feed sections.

### Real-Time Messaging
- Chat with friends in real time.
- Instant message delivery using Socket.IO.
- Persistent message history.
- Connection and reconnection status.
- Server-side friendship verification before sending messages.

## 🛠️ Tech Stack

| Component | Technologies |
|---|---|
| Frontend | React.js, React Router, Axios, Lucide |
| Backend | Node.js, Express.js |
| Real-time Communication | Socket.IO |
| Database | MySQL 8 |
| Authentication | JWT, bcrypt |
| Database Connectivity | mysql2 |

## 📁 Project Structure

```text
CONNECT/
│
├── client/
│   ├── public/
│   └── src/
│       ├── components/
│       ├── context/
│       ├── hooks/
│       ├── pages/
│       ├── services/
│       └── styles/
│
├── server/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── sockets/
│   ├── utils/
│   ├── tests/
│   ├── .env.example
│   └── server.js
│
├── database/
│   ├── schema.sql
│   └── upgrade_v2.sql
│
├── .gitignore
└── README.md
```

## ⚙️ Installation and Setup

### Prerequisites

Make sure you have installed:

- Node.js 18 or later.
- MySQL 8.
- Git.
- A code editor such as Visual Studio Code.

### 1. Clone the repository

```bash
git clone https://github.com/akanksh-03/CONNECT.git
cd CONNECT
```

### 2. Set up the database

Create the database and tables using the SQL file:

```text
database/schema.sql
```

You can open this file in MySQL Workbench and execute the SQL script.

The database name used by the application is:

```text
connect_db
```

### 3. Configure the backend

Open a terminal in the project folder:

```bash
cd server
```

Install dependencies:

```bash
npm install
```

Create the environment configuration file:

**Windows PowerShell:**

```powershell
copy .env.example .env
```

Open the `.env` file and configure your MySQL credentials and JWT secret.

Do not upload your `.env` file to GitHub.

### 4. Seed demo data (optional)

```bash
npm run seed
```

This creates sample users for testing.

**Demo accounts:**

| Email | Password |
|---|---|
| alice@demo.dev | Password@123 |
| bob@demo.dev | Password@123 |
| carol@demo.dev | Password@123 |
| dave@demo.dev | Password@123 |

### 5. Start the backend

```bash
npm run dev
```

Backend runs at:

`http://localhost:5000`

### 6. Start the frontend

Open a second terminal:

```bash
cd client
npm install
npm run dev
```

Frontend runs at:

`http://localhost:5173`

Open `http://localhost:5173` in your browser.

## 🗄️ Database Design

The application uses MySQL to store user information, connections, messages, and social media content.

The main database tables include:

| Table | Purpose |
|---|---|
| `users` | Stores user accounts and profile information. |
| `friend_requests` | Manages friend requests and their statuses. |
| `friendships` | Stores accepted friendships. |
| `messages` | Stores chat messages. |
| `posts` | Stores user posts. |
| `post_likes` | Stores post likes. |
| `comments` | Stores comments on posts. |
| `follows` | Manages follower relationships and follow requests. |
| `stories` | Stores user stories. |

Foreign keys and database constraints help maintain data integrity.

## 🔄 Application Architecture

CONNECT follows a structured client-server architecture.

```text
             USER
               |
               v
        REACT FRONTEND
               |
               v
         AXIOS / SOCKET.IO
               |
               v
        EXPRESS BACKEND
               |
       +-------+-------+
       |       |       |
       v       v       v
     ROUTES CONTROLLERS MIDDLEWARE
               |
               v
          DATA MODELS
               |
               v
            MYSQL
```

### Authentication and Security

- Passwords are hashed using bcrypt.
- JWT is stored in an HTTP-only cookie.
- Authentication middleware verifies user sessions.
- Protected routes require valid authentication.
- Parameterized SQL queries help prevent SQL injection.
- Users cannot modify another user's profile through the profile update endpoint.
- Friendship permissions are checked before accessing chat functionality.

### Real-Time Chat

Socket.IO provides real-time communication between users.

When a message is sent:
1. The server authenticates the connected user.
2. It verifies that the users are friends.
3. The message is saved in MySQL.
4. The message is delivered to both users through Socket.IO.

## 🧪 Testing

To run the automated backend tests:

```bash
cd server
npm test
```

The test suite covers important application functionality, including:

- User registration and login.
- Authentication and protected routes.
- Profile management.
- User search.
- Friend request operations.
- Friendship management.
- Real-time message delivery.
- Message history.
- Access restrictions for non-friends.

Manual testing can also be performed through the frontend by registering users, creating connections, sharing posts, and chatting between two accounts.

## 🚀 Future Improvements

Potential improvements include:

- Profile picture uploads.
- Email verification.
- Notification system.
- Groups and communities.
- Voice and video calling.
- Improved account security and rate limiting.

## 👨‍💻 Author

**Akanksh Punnuri**

GitHub: [@akanksh-03](https://github.com/akanksh-03)

---

*CONNECT — Bringing people closer through technology.*