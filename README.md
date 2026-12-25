# BlogSpace – Blogging Platform

BlogSpace is a full-stack blogging website where users can create, share, explore, and interact with blog posts. It provides a user-friendly platform for writers and readers to connect and share ideas.

## Features

- User Registration and Login
- Create and Publish Blog Posts
- Like and Comment System
- User Profile Management
- Bookmark Favourite Blogs
- Trending Blogs
- Admin Dashboard
- Dark Mode
- Responsive Website Design

## Technologies Used

### Frontend
- HTML5
- CSS3
- JavaScript

### Backend
- Node.js
- Express.js

### Database
- MongoDB
- Mongoose

### Authentication
- JSON Web Token (JWT)
- bcryptjs

## Project Structure

```text
BlogSpace/
│
├── backend/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   └── server.js
│
├── frontend/
│   ├── index.html
│   ├── login.html
│   ├── create-post.html
│   ├── post.html
│   ├── profile.html
│   ├── bookmarks.html
│   ├── trending.html
│   ├── admin.html
│   ├── style.css
│   ├── features.css
│   ├── script.js
│   └── features.js
│
├── package.json
└── README.md
```

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/kaharnisha593-cpu/BlogSpace-.git   
```

### 2. Open the Project

```bash
cd BlogSpace
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env` file in the project root and configure the required environment variables:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
```

Use the variable names required by your backend code. Keep `.env` private and never upload it to GitHub.

### 5. Start the Backend Server

```bash
npm run dev
```

The backend server runs at:

`http://localhost:5000`

Open the frontend using VS Code Live Server or your configured frontend server.

## Project Objective

The main objective of BlogSpace is to provide an interactive blogging platform where users can express their ideas, publish articles, discover trending content, and engage with other users.

## Future Scope

- Search and Filter Blogs
- Social Media Sharing
- Email Notifications
- Improved Admin Controls
- Enhanced User Experience

## Author

Developed as a Full-Stack Web Development Project.

---

**BlogSpace – Stories Worth Sharing.**
