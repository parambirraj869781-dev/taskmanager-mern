// Express app setup: configures middleware, routes, and error handling
// Kept separate from server.js so automated tests can import the app without starting a port
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const authRoutes = require('./routes/authRoutes');
const taskRoutes = require('./routes/taskRoutes');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

const app = express();

// 1. Security HTTP headers (protects against common web vulnerabilities)
app.use(helmet());

// 2. Allow requests from the React frontend (comma-separated origins supported for deployment)
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      // Allow requests with no Origin header (e.g. curl, Postman, or Supertest)
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Blocked by CORS policy'));
    },
  })
);

// 3. Parse incoming JSON request bodies (limit size to prevent abuse)
app.use(express.json({ limit: '100kb' }));

// 4. Simple health check route for Render / uptime monitors
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

// 5. Mount API routes
app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);

// 6. Handle unknown routes and centralize all errors (must come last)
app.use(notFound);
app.use(errorHandler);

module.exports = app;
