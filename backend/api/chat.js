// Chat API routes
const express = require('express');
const router = express.Router();
const { getCollection, collections } = require('../config/db');

// Get all chat messages
router.get('/messages', async (req, res) => {
    try {
        const { limit } = req.query;
        const collection = getCollection('CHAT_MESSAGES');
        
        let dbQuery = collection.find({});
        
        // Limit results if specified
        if (limit) {
            dbQuery = dbQuery.limit(parseInt(limit));
        }
        
        // Sort by timestamp (oldest first for chat display)
        dbQuery = dbQuery.sort({ timestamp: 1 });
        
        const messages = await dbQuery.toArray();
        res.json(messages);
    } catch (error) {
        console.error('Error fetching chat messages:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get messages by sender
router.get('/messages/sender/:sender', async (req, res) => {
    try {
        const sender = req.params.sender;
        const collection = getCollection('CHAT_MESSAGES');
        
        const messages = await collection.find({ sender: sender }).toArray();
        res.json(messages);
    } catch (error) {
        console.error('Error fetching chat messages by sender:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Send new message
router.post('/message', async (req, res) => {
    try {
        const { sender, content, type } = req.body;
        
        if (!sender || !content) {
            return res.status(400).json({ error: 'Sender and content are required' });
        }
        
        const newMessage = {
            sender: sender,
            content: content,
            timestamp: new Date(),
            type: type || 'text'
        };
        
        const collection = getCollection('CHAT_MESSAGES');
        const result = await collection.insertOne(newMessage);
        
        res.status(201).json({ id: result.insertedId, ...newMessage });
    } catch (error) {
        console.error('Error sending chat message:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get message history by date
router.get('/messages/date/:date', async (req, res) => {
    try {
        const targetDate = new Date(req.params.date);
        const nextDate = new Date(targetDate);
        nextDate.setDate(nextDate.getDate() + 1);
        
        const collection = getCollection('CHAT_MESSAGES');
        
        const messages = await collection.find({
            timestamp: {
                $gte: targetDate,
                $lt: nextDate
            }
        }).toArray();
        
        res.json(messages);
    } catch (error) {
        console.error('Error fetching chat messages by date:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

module.exports = router;