// backend/api/gps.js - GPS API routes

const express = require('express');
const router = express.Router();
const { getCollection } = require('../config/db');

// GPS WebSocket channel
let gpsClients = [];

// Initialize GPS WebSocket handling
function initGPSWebSocket(io) {
    io.on('connection', (socket) => {
        // Add client to GPS clients list
        gpsClients.push(socket);
        
        // Handle GPS updates from clients
        socket.on('gpsUpdate', (data) => {
            // Broadcast to all other GPS clients
            broadcastGPSUpdate(data);
            
            // Store in database
            storeGPSLog(data);
        });
        
        // Handle client disconnect
        socket.on('disconnect', () => {
            gpsClients = gpsClients.filter(client => client !== socket);
        });
    });
}

// Broadcast GPS update to all clients
function broadcastGPSUpdate(data) {
    gpsClients.forEach(client => {
        if (client.readyState === 1) { // WebSocket.OPEN
            client.emit('gpsUpdate', data);
        }
    });
}

// Store GPS log in database
async function storeGPSLog(data) {
    try {
        const collection = getCollection('GPS_LOGS');
        await collection.insertOne({
            latitude: data.lat,
            longitude: data.lon,
            timestamp: new Date(data.timestamp),
            accuracy: data.accuracy,
            createdAt: new Date()
        });
    } catch (error) {
        console.error('Error storing GPS log:', error);
    }
}

// GET /api/gps/status - Get GPS system status
router.get('/status', async (req, res) => {
    try {
        // In a real implementation, this would check actual GPS hardware status
        res.json({
            status: 'active',
            lastUpdate: new Date(),
            satellites: 8,
            accuracy: '3.5 meters'
        });
    } catch (error) {
        console.error('Error getting GPS status:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST /api/gps/update - Receive GPS coordinates from frontend
router.post('/update', async (req, res) => {
    try {
        const { lat, lon, timestamp, accuracy } = req.body;
        
        // Validate input
        if (typeof lat !== 'number' || typeof lon !== 'number') {
            return res.status(400).json({ error: 'Invalid latitude or longitude' });
        }
        
        // Create GPS data object
        const gpsData = {
            lat,
            lon,
            timestamp: timestamp ? new Date(timestamp) : new Date(),
            accuracy: accuracy || null
        };
        
        // Broadcast to all GPS clients
        broadcastGPSUpdate(gpsData);
        
        // Store in database
        await storeGPSLog(gpsData);
        
        // Update boat location
        const locationCollection = getCollection('BOAT_LOCATIONS');
        await locationCollection.updateOne(
            { boatId: 'scout' },
            { 
                $set: { 
                    latitude: lat,
                    longitude: lon,
                    timestamp: gpsData.timestamp
                }
            },
            { upsert: true }
        );
        
        res.json({ message: 'GPS update received and processed' });
    } catch (error) {
        console.error('Error processing GPS update:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/gps/history - Get GPS history
router.get('/history', async (req, res) => {
    try {
        const { limit = 100, hours = 24 } = req.query;
        
        const collection = getCollection('GPS_LOGS');
        
        // Calculate time threshold
        const timeThreshold = new Date(Date.now() - (hours * 60 * 60 * 1000));
        
        // Fetch GPS logs
        const logs = await collection.find({
            timestamp: { $gte: timeThreshold }
        })
        .sort({ timestamp: -1 })
        .limit(parseInt(limit))
        .toArray();
        
        res.json(logs);
    } catch (error) {
        console.error('Error fetching GPS history:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/gps/current - Get current boat location
router.get('/current', async (req, res) => {
    try {
        const collection = getCollection('BOAT_LOCATIONS');
        const location = await collection.findOne({ boatId: 'scout' });
        
        if (location) {
            res.json({
                latitude: location.latitude,
                longitude: location.longitude,
                timestamp: location.timestamp
            });
        } else {
            // Return default location if none found
            res.json({
                latitude: 40.7128,
                longitude: -74.0060,
                timestamp: new Date()
            });
        }
    } catch (error) {
        console.error('Error fetching current location:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

module.exports = { router, initGPSWebSocket };