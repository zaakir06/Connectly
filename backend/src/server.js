
import 'dotenv/config';
import http from 'http';
import express from 'express';
import cors from 'cors';
import { rateLimit } from 'express-rate-limit';
import { Server } from 'socket.io';

import apiRoutes from './routes/index.js';
import { syncModels } from './models/index.js';
import { connectDatabase } from './config/database.js';
import { configureChatSocket } from './sockets/chatSocket.js';
const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173'
  }
});

app.set('io', io);

app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173'
}));

app.use(express.json());

app.use('/api', rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300
}));

app.use('/api', apiRoutes);

app.use((err, _req, res, _next) => {
  console.error(err);

  if (err.name === 'SequelizeUniqueConstraintError') {
    return res.status(409).json({
      message: 'A record with these details already exists.'
    });
  }

  res.status(err.status || 500).json({
    message: err.message || 'Internal server error.'
  });
});

configureChatSocket(io);

const PORT = process.env.PORT || 5000;

try {
  await connectDatabase();
await syncModels();
  console.log('Database models synchronized successfully.');


  server.listen(PORT, () => {
    console.log(`Chat API and Socket.IO listening on port ${PORT}`);
  });

} catch (error) {
  console.error('Unable to start server:', error);
  process.exit(1);
}
