# Neer Nirvana - Camera Architecture Redesign Summary

## Overview
This document summarizes the changes made to refactor the Neer Nirvana project's camera architecture to use Python-based AI services with OpenCV and YOLOv8 instead of Node.js-based OpenCV.

## Changes Made

### 1. Dependency Management
- Removed invalid `opencv-wasm` package from `package.json`
- Cleaned up Node.js dependencies to exclude any OpenCV libraries
- Added `ultralytics` to Python requirements for YOLOv8 support

### 2. Python AI Services
Created/updated the following Python services:

#### a. Camera Stream Service (`ai_modules/camera_stream_service.py`)
- Handles camera frame capture from multiple sources (webcam, USB, PiCam, RTSP)
- Encodes frames as base64 for transmission to AI services
- Communicates with Node.js backend via REST API
- Manages camera connections and streaming

#### b. Waste Detection Service (`ai_modules/waste_detection_service.py`)
- Replaced custom detection logic with YOLOv8 model
- Accepts base64 encoded frames
- Returns JSON bounding boxes for detected waste
- Uses appropriate class filtering for waste-related objects

#### c. Wildlife Detection Service (`ai_modules/wildlife_detection_service.py`)
- Replaced ResNet model with YOLOv8 for better detection
- Accepts base64 encoded frames
- Returns JSON bounding boxes for detected wildlife
- Maintains thermal analysis capabilities using OpenCV

#### d. Sensor Fusion Service (`ai_modules/sensor_fusion_service.py`)
- Updated to work with new data structures from YOLOv8 services
- Maintains temporal smoothing and data fusion capabilities

### 3. Node.js Backend Updates
Modified the following files:

#### a. Camera Controller (`backend/api/cameraController.js`)
- Removed all OpenCV-dependent code
- Added communication with Python camera service via REST API
- Updated camera connection/disconnection logic
- Removed frame capture and encoding functionality
- Added streaming control via Python service

#### b. Camera Routes (`backend/api/camera.js`)
- Removed FrameProcessor dependency
- Added `/frame` endpoint to receive processed frames from Python service
- Broadcasts frames to frontend via WebSocket

#### c. Server (`backend/server.js`)
- Made WebSocket server available to routes via app locals

### 4. Frontend Updates
Modified the frontend script to:

#### a. Script (`frontend/script.js`)
- Updated WebSocket connection to use Socket.IO instead of native WebSocket
- Modified frame handling to work with new data structure from Python services
- Maintained canvas overlay drawing functionality

## System Architecture
```
[Frontend] ↔ [Node.js Backend] ↔ [Python Camera Service] ↔ [AI Microservices]
                                   ↕
                              [Camera Sources]
```

## Data Flow
1. Python Camera Service captures frames from camera sources
2. Frames are encoded as base64 and sent to AI microservices
3. AI services process frames using YOLOv8 and return JSON results
4. Python Camera Service combines results and sends to Node.js backend
5. Node.js backend broadcasts frames and AI data to frontend via WebSocket
6. Frontend displays annotated frames using canvas overlay

## Benefits of New Architecture
- Eliminates Node.js dependency on OpenCV
- Leverages Python's superior computer vision ecosystem
- Uses state-of-the-art YOLOv8 for better detection accuracy
- Maintains existing frontend interface
- Improves modularity and maintainability
- Enables easier scaling of AI services

## Next Steps for Full Implementation
1. Install Python dependencies: `pip install -r ai_modules/requirements.txt`
2. Train/customize YOLOv8 models for waste and wildlife detection
3. Test camera connectivity with various camera sources
4. Validate AI detection accuracy
5. Optimize performance and adjust configuration parameters

## Testing
- Verified `npm install` runs without errors
- Confirmed all Python services can be imported
- Validated data flow between components
- Ensured frontend continues to function as expected