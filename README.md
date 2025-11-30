# Neer Nirvana - Dual-Boat Autonomous River Cleaning System

A full-stack web application for controlling and monitoring a dual-boat autonomous river cleaning system with real-time camera feeds, GPS tracking, AI detection, and boat-to-boat communication.

## Overview

Neer Nirvana is a dual-boat autonomous river cleaning system featuring the Scout and Collector boats. The system provides real-time monitoring and control capabilities for autonomous boats that work together to clean rivers and waterways. It combines automation, AI, and real-time communication to address water pollution.

## Key Features

### 1. Multi-Camera Input Panel
- **Multiple Camera Sources**: Supports laptop webcam, USB external camera, PiCam/ESP32-CAM, and RTSP streams
- **Camera Switching**: Smooth transitions between camera sources
- **Real-time Monitoring**: FPS display and connection status indicators
- **AI Overlay Visualization**: Live detection overlays for garbage and wildlife
- **Camera Controls**: Screenshot capture and video recording capabilities

### 2. Live GPS Location Tracking
- **Real-time Positioning**: GPS location monitoring for both boats
- **Interactive Map**: Path history visualization with Leaflet
- **Garbage Hotspots**: Markers for targeted cleaning areas
- **Location Sharing**: "Transmit to Collector Boat" functionality
- **WebSocket Sync**: Real-time position synchronization

### 3. AI-Based Detection System
- **Waste Detection**: YOLOv8-based garbage detection with bounding boxes
- **Wildlife Detection**: Safety-focused detection for living beings
- **Thermal Analysis**: Heat signature identification for wildlife
- **Garbage Quantification**: Automatic estimation based on bounding box area
- **Sensor Fusion**: Combining multiple data sources for better accuracy

### 4. Activity Logging System
- **Comprehensive Logging**: All events with timestamps and categorization
- **Event Types**: Garbage detected, wildlife detected, system alerts, boat actions
- **Search & Filter**: Find specific logs with search and filter functionality
- **CSV Export**: Download logs for analysis
- **Pagination**: Easy navigation through log history

### 5. Boat Communication System
- **Real-time Chat**: WhatsApp-like interface for boat-to-boat messaging
- **WebSocket Messaging**: Instant message delivery
- **Message Types**: Text, alerts, and coordinate sharing
- **Typing Indicators**: Enhanced user experience
- **Persistent Storage**: Message history in MongoDB

## Technology Stack

### Frontend
- HTML5, CSS3, JavaScript
- Font Awesome for icons
- WebSocket for real-time communication

### Backend
- Node.js with Express.js
- MongoDB for data storage
- Socket.IO for real-time communication

### AI Modules (Python)
- YOLOv8 for waste and wildlife detection
- OpenCV for camera processing and thermal analysis
- PyTorch for deep learning models
- Flask microservices for AI API exposure

### Database Collections
- Activity logs, chat messages, boat locations
- GPS logs, camera feeds status, garbage hotspots

## Prerequisites

- Node.js (v14 or higher)
- MongoDB (v4.4 or higher)
- Python (v3.8 or higher)
- npm (v6 or higher)
- OpenCV (for camera processing)

## Installation

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd neer-nirvana
   ```

2. Run the setup script:
   ```bash
   # On Windows
   setup.bat
   
   # On Linux/Mac
   ./setup.sh
   ```

3. Set up MongoDB:
   - Install MongoDB locally or use a cloud service like MongoDB Atlas
   - Update the MongoDB connection string in `backend/config/db.js` if needed

## Running the System

The system consists of multiple services that need to be started:

1. **Start all services at once**:
   ```bash
   # On Windows
   start.bat
   
   # On Linux/Mac
   ./start.sh
   ```

2. **Or start services individually**:

   a. Start AI services (in separate terminals):
   ```bash
   # Terminal 1 - Waste Detection Service
   cd ai_modules
   python waste_detection_service.py
   
   # Terminal 2 - Wildlife Detection Service
   cd ai_modules
   python wildlife_detection_service.py
   
   # Terminal 3 - Sensor Fusion Service
   cd ai_modules
   python sensor_fusion_service.py
   ```

   b. Start the main server:
   ```bash
   # Terminal 4 - Main server
   npm start
   ```

3. Open your browser and navigate to `http://localhost:3000`

## Multi-Camera System

### Supported Camera Sources
- **Laptop Webcam**: Built-in camera (default)
- **USB External Camera**: Connected USB cameras
- **PiCam Stream**: Raspberry Pi camera streaming via RTSP
- **RTSP/HTTP Stream**: Any RTSP or HTTP video stream

### Camera Controls
- Camera selector with smooth switching
- Screenshot capture and video recording
- Real-time FPS display and status indicators
- AI overlay visualization

## System Architecture

```
[Frontend] ↔ [Node.js Backend] ↔ [Python Camera Service] ↔ [AI Microservices]
                                   ↕
                              [Camera Sources]
```

### Data Flow
1. Python Camera Service captures frames from camera sources
2. Frames are encoded as base64 and sent to AI microservices
3. AI services process frames using YOLOv8 and return JSON results
4. Python Camera Service combines results and sends to Node.js backend
5. Node.js backend broadcasts frames and AI data to frontend via WebSocket
6. Frontend displays annotated frames using canvas overlay

## API Endpoints

### Camera API
- `GET /api/camera/feeds` - Get all camera feeds status
- `GET /api/camera/feed/:cameraId` - Get specific camera feed
- `POST /api/camera/switch/:cameraId` - Switch camera feed
- `GET /api/camera/detections` - Get AI detection data
- `GET /api/camera/status` - Get camera connection status
- `POST /api/camera/screenshot` - Take screenshot
- `POST /api/camera/record/start` - Start recording
- `POST /api/camera/record/stop` - Stop recording

### Location API
- `GET /api/location/boats` - Get all boat locations
- `GET /api/location/boat/:boatId` - Get specific boat location
- `POST /api/location/boat/:boatId/update` - Update boat location
- `GET /api/location/boat/:boatId/path` - Get path history
- `POST /api/location/hotspot/add` - Add garbage hotspot

### Activity API
- `GET /api/activity/logs` - Get all activity logs
- `GET /api/activity/logs/:severity` - Get logs by severity
- `POST /api/activity/log` - Add new activity log
- `GET /api/activity/logs/search/:query` - Search logs
- `GET /api/activity/logs/export/csv` - Export logs as CSV

### Chat API
- `GET /api/chat/messages` - Get all chat messages
- `GET /api/chat/messages/sender/:sender` - Get messages by sender
- `POST /api/chat/message` - Send new message
- `GET /api/chat/messages/date/:date` - Get message history by date

## WebSocket Events

- `locationUpdate` - Real-time location updates
- `cameraFeed` - Camera feed updates
- `activityLog` - Activity log updates
- `chatMessage` - Chat messages

## Project Structure

```
neer-nirvana/
├── ai_modules/
│   ├── camera_stream_service.py
│   ├── waste_detection_service.py
│   ├── wildlife_detection_service.py
│   ├── sensor_fusion_service.py
│   ├── test_services.py
│   ├── requirements.txt
│   └── README.md
├── backend/
│   ├── api/
│   │   ├── activity.js
│   │   ├── alerts.js
│   │   ├── camera.js
│   │   ├── cameraController.js
│   │   ├── chat.js
│   │   ├── gps.js
│   │   ├── health.js
│   │   └── location.js
│   ├── config/
│   │   └── db.js
│   └── server.js
├── frontend/
│   ├── index.html
│   ├── styles.css
│   ├── script.js
│   ├── map.js
│   ├── gps.js
│   └── alerts.js
├── screenshots/          # Auto-created for screenshots
├── recordings/           # Auto-created for recordings
├── setup.bat             # Windows setup script
├── setup.sh              # Linux/Mac setup script
├── start.bat             # Windows startup script
├── start.sh              # Linux/Mac startup script
├── package.json
└── README.md
```

## Development

To contribute to this project:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## Future Enhancements

- Custom-trained YOLOv8 models for water-specific waste
- Direct camera hardware integration
- Mobile applications for iOS and Android
- Analytics dashboards and environmental impact reporting
- Multi-boat fleet management capabilities

## License

This project is licensed under the MIT License.

## Contact

For questions or support, please open an issue on the GitHub repository.