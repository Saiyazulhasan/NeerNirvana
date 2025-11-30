// Database configuration
const { MongoClient } = require('mongodb');

// Load environment variables from .env file
require('dotenv').config();

// MongoDB connection URI
// In production, this should be stored in environment variables
const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/neer_nirvana';

// Database name
const dbName = 'neer_nirvana';

// Collections
const collections = {
    ACTIVITY_LOGS: 'activity_logs',
    CHAT_MESSAGES: 'chat_messages',
    BOAT_LOCATIONS: 'boat_locations',
    GPS_LOGS: 'gps_logs',
    CAMERA_FEEDS: 'camera_feeds',
    GARBAGE_HOTSPOTS: 'garbage_hotspots'
};

let dbInstance = null;

// Connect to MongoDB
async function connectToDatabase() {
    if (dbInstance) {
        return dbInstance;
    }
    
    try {
        const client = new MongoClient(uri);
        await client.connect();
        console.log('Connected to MongoDB');
        
        dbInstance = client.db(dbName);
        return dbInstance;
    } catch (error) {
        console.error('Failed to connect to MongoDB:', error);
        throw error;
    }
}

// Get database instance
function getDatabase() {
    if (!dbInstance) {
        throw new Error('Database not connected. Call connectToDatabase() first.');
    }
    return dbInstance;
}

// Get collection
function getCollection(collectionName) {
    if (!collections[collectionName]) {
        throw new Error(`Invalid collection name: ${collectionName}`);
    }
    
    try {
        const db = getDatabase();
        return db.collection(collections[collectionName]);
    } catch (error) {
        // Return a mock collection when database is not available
        console.warn(`Database not available, using mock collection for ${collectionName}`);
        return {
            find: () => ({ toArray: async () => [] }),
            findOne: async () => null,
            insertOne: async (doc) => ({ insertedId: 'mock-id', acknowledged: true }),
            insertMany: async (docs) => ({ insertedIds: docs.map((_, i) => `mock-id-${i}`), acknowledged: true }),
            updateOne: async () => ({ modifiedCount: 1, acknowledged: true }),
            deleteMany: async () => ({ deletedCount: 1, acknowledged: true }),
            countDocuments: async () => 0
        };
    }
}

module.exports = {
    connectToDatabase,
    getDatabase,
    getCollection,
    collections
};