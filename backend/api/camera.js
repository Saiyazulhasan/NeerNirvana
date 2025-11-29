// Camera API routes
const express = require('express');
const router = express.Router();
const { getCollection, collections } = require('../config/db');
const CameraController = require('./cameraController');

// Initialize camera controller
const cameraController = new CameraController();

cameraController.initialize();

// Get all camera feeds status
router.get('/feeds', async (req, res) => {
    try {
        const collection = getCollection('CAMERA_FEEDS');
        const feeds = await collection.find({}).toArray();
        res.json(feeds);
    } catch (error) {
        console.error('Error fetching camera feeds:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get specific camera feed
router.get('/feed/:cameraId', async (req, res) => {
    try {
        const cameraId = req.params.cameraId;
        const collection = getCollection('CAMERA_FEEDS');
        
        const feed = await collection.findOne({ cameraId: cameraId });
        if (feed) {
            res.json(feed);
        } else {
            res.status(404).json({ error: 'Camera feed not found' });
        }
    } catch (error) {
        console.error('Error fetching camera feed:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Switch camera feed
router.post('/switch/:cameraId', async (req, res) => {
    try {
        const cameraId = req.params.cameraId;
        const collection = getCollection('CAMERA_FEEDS');
        
        // Update camera feed status
        const result = await collection.updateOne(
            { cameraId: cameraId },
            { $set: { status: 'active', lastSwitched: new Date() } },
            { upsert: true }
        );
        
        // Switch camera in controller
        await cameraController.switchCamera(cameraId);
        
        const feed = await collection.findOne({ cameraId: cameraId });
        
        res.json({
            message: `Switched to ${cameraId}`,
            feed: feed
        });
    } catch (error) {
        console.error('Error switching camera feed:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get AI detection data (mock)
router.get('/detections', async (req, res) => {
    try {
        // Simulate AI detection results
        const detections = [];
        
        // Generate random garbage detections
        const garbageCount = Math.floor(Math.random() * 5);
        for (let i = 0; i < garbageCount; i++) {
            detections.push({
                type: 'garbage',
                confidence: Math.random(),
                bbox: {
                    x: Math.random() * 100,
                    y: Math.random() * 100,
                    width: Math.random() * 30,
                    height: Math.random() * 20
                },
                timestamp: new Date()
            });
        }
        
        // Generate random wildlife detections
        const wildlifeCount = Math.floor(Math.random() * 3);
        for (let i = 0; i < wildlifeCount; i++) {
            detections.push({
                type: 'wildlife',
                confidence: Math.random(),
                heatSignature: true,
                bbox: {
                    x: Math.random() * 100,
                    y: Math.random() * 100,
                    width: Math.random() * 40,
                    height: Math.random() * 30
                },
                timestamp: new Date()
            });
        }
        
        res.json(detections);
    } catch (error) {
        console.error('Error fetching AI detections:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get camera status
router.get('/status', (req, res) => {
    try {
        const status = cameraController.getCameraStatus();
        res.json(status);
    } catch (error) {
        console.error('Error fetching camera status:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Receive frame from Python service and broadcast via WebSocket
router.post('/frame', (req, res) => {
    try {
        // This endpoint receives processed frames from the Python service
        // and broadcasts them to all connected WebSocket clients
        
        // Log incoming request for debugging
        console.log('Received camera frame request:', {
            hasBody: !!req.body,
            bodyKeys: req.body ? Object.keys(req.body) : [],
            hasWsServer: !!req.app.locals.wsServer
        });
        
        // Access the WebSocket server from app locals
        const wsServer = req.app.locals.wsServer;
        
        if (wsServer && req.body) {
            // Emit to all clients using Socket.IO (proper way for Socket.IO)
            wsServer.emit('message', req.body);
            
            console.log('Successfully broadcasted camera frame');
            res.json({ message: 'Frame broadcasted successfully' });
        } else {
            const errorMsg = 'WebSocket server not available or no data received';
            console.error('Frame broadcast error:', errorMsg, {
                wsServerExists: !!wsServer,
                hasBody: !!req.body
            });
            res.status(500).json({ error: errorMsg });
        }
    } catch (error) {
        console.error('Error broadcasting frame:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Take screenshot
router.post('/screenshot', (req, res) => {
    try {
        const filepath = cameraController.takeScreenshot();
        if (filepath) {
            res.json({ message: 'Screenshot taken', filepath: filepath });
        } else {
            res.status(500).json({ error: 'Failed to take screenshot' });
        }
    } catch (error) {
        console.error('Error taking screenshot:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Start recording
router.post('/record/start', (req, res) => {
    try {
        const result = cameraController.startRecording();
        if (result) {
            res.json({ message: 'Recording started' });
        } else {
            res.status(500).json({ error: 'Failed to start recording' });
        }
    } catch (error) {
        console.error('Error starting recording:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Stop recording
router.post('/record/stop', (req, res) => {
    try {
        const result = cameraController.stopRecording();
        if (result) {
            res.json({ message: 'Recording stopped' });
        } else {
            res.status(500).json({ error: 'Failed to stop recording' });
        }
    } catch (error) {
        console.error('Error stopping recording:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

module.exports = router;