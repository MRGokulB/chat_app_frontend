Real-Time Chat App Frontend

This is the frontend of a real-time chat application built with React, Redux, and Socket.IO.
It provides authentication, real-time messaging, user search, typing indicators, and online status tracking.

✨ Features

🔐 User Authentication – Register, login, and reset passwords

💬 Real-Time Messaging – Chat in real time with Socket.IO

🔎 User Search – Search users to start conversations

🟢 Online Status – Display user online/offline status and last seen

⌨️ Typing Indicators – Show when a user is typing

📜 Chat History – View chat history with unread message counts

🛠️ Prerequisites

Node.js
 (v14 or higher)

npm (v6 or higher)

A backend server running at http://localhost:5000 (or configure via .env)

🚀 Getting Started

Clone the repository:

git clone https://github.com/yourusername/chat-app-frontend.git
cd chat-app-frontend


Install dependencies:

npm install


Set environment variables:
Create a .env file in the root directory:

REACT_APP_API_BASE_URL=http://localhost:5000


Start the development server:

npm start


The app will be available at http://localhost:3000
.

📂 Directory Structure
chat-app-frontend/
├── public/
│   └── index.html
├── src/
│   ├── App.jsx
│   ├── index.js
│   ├── index.css
│   ├── services/
│   │   └── api.js
│   ├── store/
│   │   ├── index.js
│   │   ├── slices/
│   │   │   ├── authSlice.js
│   │   │   └── chatSlice.js
│   ├── components/
│   │   ├── ChatDashboard.jsx
│   │   ├── Login.jsx
│   │   ├── Register.jsx
│   │   ├── ForgotPassword.jsx
│   │   ├── ResetPassword.jsx
│   │   └── ProtectedRoute.jsx
│   └── hooks/
│       └── redux.js
├── package.json
└── README.md

🧩 Components

App – Root component, sets up Redux provider and routes

ChatDashboard – Main chat interface (search, chat, online users, typing status)

Login – Login form

Register – Registration form

ForgotPassword – Forgot password form

ResetPassword – Reset password form

ProtectedRoute – Protects routes that require authentication

🗄️ Redux Store

Located in store/index.js with two slices:

authSlice – Handles authentication state

chatSlice – Handles chat state (messages, online users, typing indicators)

🌐 Services

api.js – Axios configuration for making HTTP requests to the backend

📌 Usage
🔑 Authentication

/login → Login

/register → Register

/forgot-password → Request a password reset

/reset-password/:token → Reset password

💬 Chat

/chat → Access chat dashboard

Search users and start conversations

Real-time messaging with typing indicators and online status

🤝 Contributing

Fork the repository

Create a feature branch → git checkout -b feature/new-feature

Commit changes → git commit -m "Add new feature"

Push to branch → git push origin feature/new-feature

Submit a Pull Request

📄 License

This project is licensed under the MIT License.

📬 Contact

For any questions or issues, please reach out at: gokulboddawar7337@gmail.com