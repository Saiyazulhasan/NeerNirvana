const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const path = require('path');
const { connectToDatabase, getCollection } = require('./config/db');

// Load environment variables from .env file
require('dotenv').config();

// Initialize Express app
const app = express();
const server = http.createServer(app);

// Configure CORS with environment variable
const corsOptions = {
  origin: process.env.CORS_ORIGIN || "*",
  methods: ["GET", "POST"]
};
const io = socketIo(server, {
  cors: corsOptions
});

// Make WebSocket server available to routes
app.locals.wsServer = io;

// Middleware
app.use(cors(corsOptions));
app.use(express.json());

// Serve static files from frontend directory
app.use(express.static(path.join(__dirname, '../frontend')));

// Import API routes
const cameraRoutes = require('./api/camera');
const locationRoutes = require('./api/location');
const activityRoutes = require('./api/activity');
const chatRoutes = require('./api/chat');
const { router: gpsRoutes, initGPSWebSocket } = require('./api/gps');
const { router: alertsRoutes, initAlertsWebSocket } = require('./api/alerts');
const healthRoutes = require('./api/health');

// API Routes
app.use('/api/camera', cameraRoutes);
app.use('/api/location', locationRoutes);
app.use('/api/activity', activityRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/gps', gpsRoutes);
app.use('/api/alerts', alertsRoutes);
app.use('/api/health', healthRoutes);

// Root route handler
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

app.get('/api/status', (req, res) => {
  res.json({ status: 'Server is running', timestamp: new Date() });
});

// Initialize GPS and Alerts WebSocket handlers
initGPSWebSocket(io);
initAlertsWebSocket(io);

// WebSocket connection handling
io.on('connection', (socket) => {
  console.log('New client connected:', socket.id);
  
  // Handle location updates
  socket.on('locationUpdate', (data) => {
    console.log('Location update received:', data);
    // Broadcast to all clients
    socket.broadcast.emit('locationUpdate', data);
  });
  
  // Handle camera feed updates
  socket.on('cameraFeed', (data) => {
    console.log('Camera feed update received');
    socket.broadcast.emit('cameraFeed', data);
  });
  
  // Handle activity logs
  socket.on('activityLog', (data) => {
    console.log('Activity log received:', data);
    socket.broadcast.emit('activityLog', data);
  });
  
  // Handle chat messages
  socket.on('chatMessage', async (data) => {
    console.log('Chat message received:', data);
    
    // Save to database
    try {
      const collection = getCollection('CHAT_MESSAGES');
      await collection.insertOne({
        sender: data.sender,
        content: data.content,
        timestamp: new Date(data.timestamp),
        type: data.type || 'text',
        coordinates: data.coordinates || null
      });
      console.log('Chat message saved to database');
    } catch (error) {
      console.error('Error saving chat message:', error);
    }
    
    io.emit('chatMessage', data); // Broadcast to all clients
  });
  
  // Handle disconnect
  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

// Initialize database with default data
async function initializeDatabase() {
  try {
    const db = await connectToDatabase();
    
    // Initialize collections if they don't exist
    const collections = await db.listCollections().toArray();
    const collectionNames = collections.map(c => c.name);
    
    // Initialize camera feeds collection with default data
    if (!collectionNames.includes('camera_feeds')) {
      const cameraCollection = db.collection('camera_feeds');
      await cameraCollection.insertMany([
        { cameraId: 'webcam', status: 'connected', fps: 30, source: 'Built-in Webcam', lastSwitched: new Date() },
        { cameraId: 'usb', status: 'disconnected', fps: 0, source: 'External USB Camera', lastSwitched: new Date() },
        { cameraId: 'picam', status: 'connected', fps: 25, source: 'PiCam Stream', lastSwitched: new Date() },
        { cameraId: 'rtsp', status: 'disconnected', fps: 0, source: 'RTSP Stream', lastSwitched: new Date() }
      ]);
      console.log('Initialized camera feeds collection with default data');
    }
    
    // Initialize boat locations collection with default data
    if (!collectionNames.includes('boat_locations')) {
      const locationCollection = db.collection('boat_locations');
      await locationCollection.insertMany([
        { boatId: 'scout', latitude: 40.7128, longitude: -74.0060, timestamp: new Date(), pathHistory: [] },
        { boatId: 'collector', latitude: 40.7215, longitude: -74.0120, timestamp: new Date(), pathHistory: [] }
      ]);
      console.log('Initialized boat locations collection with default data');
    }
    
    // Initialize GPS logs collection
    if (!collectionNames.includes('GPS_LOGS')) {
      console.log('Initialized GPS logs collection');
    }
    
    // Initialize alerts collection
    if (!collectionNames.includes('ALERTS')) {
      console.log('Initialized alerts collection');
    }
    
    console.log('Database initialization complete');
  } catch (error) {
    console.error('Error initializing database:', error);
    // Continue running even if database initialization fails
    console.log('Continuing without database initialization...');
  }
}

// Start server with environment variable for port
const PORT = process.env.PORT || 3000;
server.listen(PORT, async () => {
  console.log(`Server running on port ${PORT}`);
  try {
    await initializeDatabase();
  } catch (error) {
    console.error('Failed to initialize database:', error);
  }
});