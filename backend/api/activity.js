// Activity Log API routes
const express = require('express');
const router = express.Router();
const { getCollection, collections } = require('../config/db');

// Get all activity logs
router.get('/logs', async (req, res) => {
    try {
        const { type, limit } = req.query;
        const collection = getCollection('ACTIVITY_LOGS');
        
        let query = {};
        // Filter by type if specified
        if (type && type !== 'all') {
            query.type = type;
        }
        
        let dbQuery = collection.find(query);
        
        // Limit results if specified
        if (limit) {
            dbQuery = dbQuery.limit(parseInt(limit));
        }
        
        // Sort by timestamp (newest first)
        dbQuery = dbQuery.sort({ timestamp: -1 });
        
        const logs = await dbQuery.toArray();
        res.json(logs);
    } catch (error) {
        console.error('Error fetching activity logs:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get logs by severity
router.get('/logs/:severity', async (req, res) => {
    try {
        const severity = req.params.severity;
        const collection = getCollection('ACTIVITY_LOGS');
        
        const logs = await collection.find({ severity: severity }).toArray();
        res.json(logs);
    } catch (error) {
        console.error('Error fetching activity logs by severity:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Add new activity log
router.post('/log', async (req, res) => {
    try {
        const { type, description, severity } = req.body;
        
        const newLog = {
            timestamp: new Date(),
            type: type || 'info',
            description: description || 'Unknown event',
            severity: severity || 'info'
        };
        
        const collection = getCollection('ACTIVITY_LOGS');
        const result = await collection.insertOne(newLog);
        
        // Handle both real MongoDB result and mock result
        const insertedId = result?.insertedId || result?._id || 'mock-id';
        res.status(201).json({ id: insertedId, ...newLog });
    } catch (error) {
        console.error('Error adding activity log:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Search logs
router.get('/logs/search/:query', async (req, res) => {
    try {
        const query = req.params.query.toLowerCase();
        const collection = getCollection('ACTIVITY_LOGS');
        
        const logs = await collection.find({
            $or: [
                { description: { $regex: query, $options: 'i' } },
                { type: { $regex: query, $options: 'i' } }
            ]
        }).toArray();
        
        res.json(logs);
    } catch (error) {
        console.error('Error searching activity logs:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Export logs as CSV
router.get('/logs/export/csv', async (req, res) => {
    try {
        const collection = getCollection('ACTIVITY_LOGS');
        const logs = await collection.find({}).sort({ timestamp: -1 }).toArray();
        
        let csvContent = 'ID,Timestamp,Type,Description,Severity\n';
        
        logs.forEach(log => {
            csvContent += `"${log._id}","${log.timestamp.toISOString()}","${log.type}","${log.description.replace(/"/g, '""')}","${log.severity}"\n`;
        });
        
        res.header('Content-Type', 'text/csv');
        res.attachment('activity_logs.csv');
        res.send(csvContent);
    } catch (error) {
        console.error('Error exporting activity logs:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

module.exports = router;