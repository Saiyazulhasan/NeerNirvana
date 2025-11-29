# Database Schema for Neer Nirvana

This document describes the database schema used in the Neer Nirvana river cleaning system.

## Collections

### 1. activity_logs

Stores all system activity logs for monitoring and auditing purposes.

```javascript
{
  _id: ObjectId,
  timestamp: Date,
  type: String,          // "system", "connection", "garbage", "wildlife", "alert", etc.
  description: String,   // Detailed description of the event
  severity: String,      // "info", "success", "warning", "danger"
  metadata: Object       // Additional event-specific data
}
```

### 2. chat_messages

Stores all boat-to-boat communication messages.

```javascript
{
  _id: ObjectId,
  sender: String,        // "Scout Boat", "Collector Boat", "Control Station"
  content: String,       // Message content
  timestamp: Date,
  type: String,          // "text", "alert", "coordinate"
  metadata: Object       // Additional message data (e.g., coordinates for location messages)
}
```

### 3. boat_locations

Stores real-time location data for both boats.

```javascript
{
  _id: ObjectId,
  boatId: String,        // "scout", "collector"
  latitude: Number,
  longitude: Number,
  timestamp: Date,
  pathHistory: [
    {
      latitude: Number,
      longitude: Number,
      timestamp: Date
    }
  ]
}
```

### 4. camera_feeds

Stores information about camera feeds and their status.

```javascript
{
  _id: ObjectId,
  cameraId: String,      // "webcam", "usb", "picam", "rtsp"
  status: String,        // "connected", "disconnected", "active"
  fps: Number,           // Frames per second
  source: String,        // Description of the camera source
  lastSwitched: Date,    // Timestamp of last switch
  metadata: Object       // Additional camera-specific data
}
```

### 5. garbage_hotspots

Stores locations of identified garbage hotspots.

```javascript
{
  _id: ObjectId,
  latitude: Number,
  longitude: Number,
  boatId: String,        // Which boat detected this hotspot
  timestamp: Date,
  type: String,          // "garbage"
  confidence: Number,    // Detection confidence (0.0 - 1.0)
  estimatedQuantity: Number, // Estimated amount of garbage
  metadata: Object       // Additional detection data
}
```

### 6. GPS_LOGS

Stores GPS location history for the scout boat.

```javascript
{
  _id: ObjectId,
  latitude: Number,
  longitude: Number,
  timestamp: Date,
  accuracy: Number,      // GPS accuracy in meters
  createdAt: Date        // When the record was created
}
```

### 7. ALERTS

Stores all system alerts including wildlife and garbage detections.

```javascript
{
  _id: ObjectId,
  type: String,          // "alert"
  alertType: String,     // "wildlife", "garbage", "system"
  message: String,       // Alert message
  timestamp: Date,
  sender: String,        // Who sent the alert
  position: {
    latitude: Number,
    longitude: Number
  },
  severity: String,      // "low", "medium", "high"
  createdAt: Date        // When the record was created
}
```

## Indexes

To optimize query performance, the following indexes should be created:

### activity_logs
- `timestamp` (descending) - for time-based queries
- `type` - for filtering by event type
- `severity` - for filtering by severity level

### chat_messages
- `timestamp` (ascending) - for chronological message retrieval
- `sender` - for filtering by sender

### boat_locations
- `boatId` - for querying specific boat locations
- `timestamp` (descending) - for retrieving recent locations

### camera_feeds
- `cameraId` - for querying specific camera feeds

### garbage_hotspots
- `boatId` - for querying hotspots by boat
- `timestamp` (descending) - for retrieving recent hotspots
- `geospatial` index on `latitude` and `longitude` - for location-based queries

### GPS_LOGS
- `timestamp` (descending) - for retrieving recent GPS positions
- `geospatial` index on `latitude` and `longitude` - for location-based queries

### ALERTS
- `timestamp` (descending) - for retrieving recent alerts
- `alertType` - for filtering by alert type
- `severity` - for filtering by severity level

## Relationships

- `chat_messages` can reference `boat_locations` when containing coordinate data
- `garbage_hotspots` are associated with `boat_locations` through the `boatId` field
- `activity_logs` may reference various entities depending on the event type
- `ALERTS` may reference `boat_locations` and `GPS_LOGS` for position data

## Data Retention Policy

- `activity_logs`: Keep last 30 days
- `chat_messages`: Keep last 7 days
- `boat_locations`: Keep path history limited to 100 most recent positions per boat
- `camera_feeds`: Persistent (configuration data)
- `garbage_hotspots`: Keep last 30 days
- `GPS_LOGS`: Keep last 7 days
- `ALERTS`: Keep last 30 days

## Backup Strategy

Daily backups of all collections should be performed with the following retention:
- Daily backups: Keep 7 days
- Weekly backups: Keep 4 weeks
- Monthly backups: Keep 12 months