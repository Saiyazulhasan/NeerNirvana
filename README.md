# Neer Nirvana - Dual-Boat Autonomous River Cleaning System

A full-stack web application for controlling and monitoring a dual-boat autonomous river cleaning system with real-time camera feeds, GPS tracking, AI detection, and boat-to-boat communication.

## Features

- **Multi-Camera Input Panel**: Supports laptop webcam, USB external camera, PiCam/ESP32-CAM, and RTSP streams
- **Live GPS Location Tracking**: Real-time boat positioning with path history and garbage hotspot markers
- **AI-Based Detection**: Waste and wildlife detection with heat signature analysis
- **Activity Logging**: Comprehensive event logging with search, filtering, and CSV export
- **Boat Communication System**: Real-time messaging between Scout and Collector boats
- **Clean, Minimalist UI**: Professional dashboard with modern design principles

## Technology Stack

### Frontend
- HTML5, CSS3, JavaScript
- Font Awesome for icons
- WebSocket for real-time communication

### Backend
- Node.js with Express.js
- MongoDB for data storage
- Socket.IO for real-time communication
- OpenCV for camera processing

### AI Modules
- YOLOv8 for waste detection
- Thermal analysis for wildlife detection
- Sensor fusion for environmental monitoring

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

## Multi-Camera System Features

### Supported Camera Sources
- **Laptop Webcam**: Built-in camera (default)
- **USB External Camera**: Connected USB cameras
- **PiCam Stream**: Raspberry Pi camera streaming via RTSP
- **RTSP/HTTP Stream**: Any RTSP or HTTP video stream
- **Thermal Camera**: Placeholder for future thermal camera integration

### Camera Controls
- **Camera Selector**: Dropdown to switch between camera sources
- **Screenshot Button**: Capture and save current frame
- **Record Button**: Start/stop recording video feed
- **Real-time FPS Display**: Current frames per second
- **Status Indicator**: Connection status with visual feedback

### AI Integration
- **Waste Detection**: Green bounding boxes for garbage
- **Wildlife Detection**: Red glow highlights for living beings
- **Heat Mapping**: Orange gradient areas for heat signatures
- **Real-time Alerts**: Yellow notifications for important events

### WebSocket Communication
- **/camera-feed**: Live camera frames with AI overlays
- **/camera-status**: Connection status updates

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
│   ├── waste_detection.py
│   ├── wildlife_detection.py
│   ├── sensor_fusion.py
│   ├── waste_detection_service.py
│   ├── wildlife_detection_service.py
│   ├── sensor_fusion_service.py
│   ├── requirements.txt
│   └── README.md
├── backend/
│   ├── api/
│   │   ├── activity.js
│   │   ├── camera.js
│   │   ├── cameraController.js
│   │   ├── frameProcessor.js
│   │   ├── chat.js
│   │   └── location.js
│   ├── config/
│   │   └── db.js
│   └── server.js
├── frontend/
│   ├── index.html
│   ├── styles.css
│   └── script.js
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
4. Submit a pull request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Contact

For questions or support, please open an issue on the GitHub repository.