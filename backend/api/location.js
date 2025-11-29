// Location API routes
const express = require('express');
const router = express.Router();
const { getCollection, collections } = require('../config/db');

// Get all boat locations
router.get('/boats', async (req, res) => {
    try {
        const collection = getCollection('BOAT_LOCATIONS');
        const boats = await collection.find({}).toArray();
        res.json(boats);
    } catch (error) {
        console.error('Error fetching boat locations:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get specific boat location
router.get('/boat/:boatId', async (req, res) => {
    try {
        const boatId = req.params.boatId;
        const collection = getCollection('BOAT_LOCATIONS');
        
        const boat = await collection.findOne({ boatId: boatId });
        if (boat) {
            res.json(boat);
        } else {
            res.status(404).json({ error: 'Boat not found' });
        }
    } catch (error) {
        console.error('Error fetching boat location:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Update boat location
router.post('/boat/:boatId/update', async (req, res) => {
    try {
        const boatId = req.params.boatId;
        const { latitude, longitude } = req.body;
        const collection = getCollection('BOAT_LOCATIONS');
        
        // Update or insert boat location
        const result = await collection.updateOne(
            { boatId: boatId },
            {
                $set: {
                    latitude: latitude,
                    longitude: longitude,
                    timestamp: new Date()
                },
                $push: {
                    pathHistory: {
                        latitude: latitude,
                        longitude: longitude,
                        timestamp: new Date()
                    }
                }
            },
            { upsert: true }
        );
        
        // Limit path history to last 100 positions
        const boat = await collection.findOne({ boatId: boatId });
        if (boat && boat.pathHistory && boat.pathHistory.length > 100) {
            await collection.updateOne(
                { boatId: boatId },
                { $pop: { pathHistory: -1 } } // Remove oldest entry
            );
        }
        
        res.json({
            message: `Location updated for ${boatId}`,
            boatId: boatId,
            latitude: latitude,
            longitude: longitude
        });
    } catch (error) {
        console.error('Error updating boat location:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get path history
router.get('/boat/:boatId/path', async (req, res) => {
    try {
        const boatId = req.params.boatId;
        const collection = getCollection('BOAT_LOCATIONS');
        
        const boat = await collection.findOne({ boatId: boatId });
        if (boat) {
            res.json(boat.pathHistory || []);
        } else {
            res.status(404).json({ error: 'Boat not found' });
        }
    } catch (error) {
        console.error('Error fetching path history:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Add garbage hotspot
router.post('/hotspot/add', async (req, res) => {
    try {
        const { latitude, longitude, boatId } = req.body;
        const collection = getCollection('GARBAGE_HOTSPOTS');
        
        const hotspot = {
            latitude: latitude,
            longitude: longitude,
            boatId: boatId,
            timestamp: new Date(),
            type: 'garbage'
        };
        
        const result = await collection.insertOne(hotspot);
        
        res.json({
            message: 'Hotspot added',
            id: result.insertedId,
            ...hotspot
        });
    } catch (error) {
        console.error('Error adding garbage hotspot:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

module.exports = router;