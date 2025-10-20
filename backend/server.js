const express = require("express");
const connectDB = require("./mongodb-config");
const createRouter = require("./routes");
const cors = require("cors");
const path = require('path');
require('dotenv').config();

const app = express();

async function startServer() {
  try {
    const db = await connectDB();
    
    app.use(express.json());
    app.use(cors({
      origin: ['http://localhost:8148', 'https://3.229.96.122', 'http://localhost:3000', 'https://meet.msuit.ca', 'http://localhost:8080'],
      methods: ['GET', 'POST', 'PUT', 'DELETE'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      credentials: true
    }));

    // Request logging
    app.use((req, res, next) => {
      console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
      next();
    });

    // API routes
    app.use("/api/events", createRouter(db));

    // Static files
    app.use(express.static(path.join(__dirname, 'public')));

    // SPA routing
    app.get('*', (req, res) => {
      if (!req.path.startsWith('/api/')) {
        res.sendFile(path.join(__dirname, 'public', 'index.html'));
      }
    });

    const port = process.env.PORT || 3000;
    app.listen(port, () => {
      console.log(`Server running on port ${port}`);
      console.log(`Static files served from: ${path.join(__dirname, 'public')}`);
      console.log(`API endpoint: ${process.env.NODE_ENV === 'production' ? 'https://meet.msuit.ca/api/events' : `http://localhost:${port}/api/events`}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

startServer();