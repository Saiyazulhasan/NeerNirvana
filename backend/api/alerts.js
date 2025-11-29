// backend/api/alerts.js - Alerts API routes

const express = require('express');
const router = express.Router();
const { getCollection } = require('../config/db');

// Alert WebSocket channel
let alertClients = [];

// Initialize Alerts WebSocket handling
function initAlertsWebSocket(io) {
    io.on('connection', (socket) => {
        // Add client to alert clients list
        alertClients.push(socket);
        
        // Handle alert messages from clients
        socket.on('alert', (data) => {
            // Broadcast to all other alert clients
            broadcastAlert(data);
            
            // Store in database
            storeAlert(data);
        });
        
        // Handle client disconnect
        socket.on('disconnect', () => {
            alertClients = alertClients.filter(client => client !== socket);
        });
    });
}

// Broadcast alert to all clients
function broadcastAlert(data) {
    alertClients.forEach(client => {
        if (client.readyState === 1) { // WebSocket.OPEN
            client.emit('alert', data);
        }
    });
}

// Store alert in database
async function storeAlert(data) {
    try {
        const collection = getCollection('ALERTS');
        await collection.insertOne({
            type: data.type,
            message: data.message,
            timestamp: new Date(data.timestamp),
            sender: data.sender,
            alertType: data.alertType,
            position: data.position || null,
            severity: data.severity || 'medium',
            createdAt: new Date()
        });
    } catch (error) {
        console.error('Error storing alert:', error);
    }
}

// POST /api/alerts/send - Send alert from frontend
router.post('/send', async (req, res) => {
    try {
        const { sender, content, timestamp, type, alertType } = req.body;
        
        // Create alert data object
        const alertData = {
            sender: sender || 'Unknown',
            message: content,
            timestamp: timestamp ? new Date(timestamp) : new Date(),
            type: type || 'alert',
            alertType: alertType || 'general'
        };
        
        // Broadcast to all alert clients
        broadcastAlert(alertData);
        
        // Store in database
        await storeAlert(alertData);
        
        res.json({ message: 'Alert sent and processed' });
    } catch (error) {
        console.error('Error processing alert:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/alerts/recent - Get recent alerts
router.get('/recent', async (req, res) => {
    try {
        const { limit = 50, type } = req.query;
        
        const collection = getCollection('ALERTS');
        
        // Build query
        const query = {};
        if (type) {
            query.alertType = type;
        }
        
        // Fetch alerts
        const alerts = await collection.find(query)
        .sort({ timestamp: -1 })
        .limit(parseInt(limit))
        .toArray();
        
        res.json(alerts);
    } catch (error) {
        console.error('Error fetching alerts:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/alerts/stats - Get alert statistics
router.get('/stats', async (req, res) => {
    try {
        const collection = getCollection('ALERTS');
        
        // Get total counts
        const totalAlerts = await collection.countDocuments();
        
        // Get counts by type
        const wildlifeAlerts = await collection.countDocuments({ alertType: 'wildlife' });
        const garbageAlerts = await collection.countDocuments({ alertType: 'garbage' });
        
        // Get recent alerts (last 24 hours)
        const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
        const recentAlerts = await collection.countDocuments({
            timestamp: { $gte: dayAgo }
        });
        
        res.json({
            total: totalAlerts,
            wildlife: wildlifeAlerts,
            garbage: garbageAlerts,
            recent: recentAlerts,
            last24Hours: {
                wildlife: await collection.countDocuments({ 
                    alertType: 'wildlife',
                    timestamp: { $gte: dayAgo }
                }),
                garbage: await collection.countDocuments({ 
                    alertType: 'garbage',
                    timestamp: { $gte: dayAgo }
                })
            }
        });
    } catch (error) {
        console.error('Error fetching alert stats:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// DELETE /api/alerts/clear - Clear all alerts
router.delete('/clear', async (req, res) => {
    try {
        const collection = getCollection('ALERTS');
        await collection.deleteMany({});
        
        res.json({ message: 'All alerts cleared' });
    } catch (error) {
        console.error('Error clearing alerts:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

module.exports = { router, initAlertsWebSocket };