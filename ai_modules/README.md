# AI Modules for Neer Nirvana

This directory contains the AI modules for the Neer Nirvana dual-boat autonomous river cleaning system.

## Modules Overview

### 1. Waste Detection (`waste_detection.py`)
- Uses YOLOv8 for real-time waste detection in camera feeds
- Identifies various types of garbage and pollutants
- Estimates quantity based on bounding box area

### 2. Wildlife Detection (`wildlife_detection.py`)
- Detects wildlife in camera feeds to ensure safety during operations
- Uses thermal analysis for heat signature detection
- Classifies different types of living beings

### 3. Sensor Fusion (`sensor_fusion.py`)
- Combines data from RGB camera, thermal camera, and temperature sensors
- Provides more accurate detection by fusing multiple sensor inputs
- Prioritizes wildlife safety through heat signature verification

## Microservices

### Waste Detection Service (`waste_detection_service.py`)
- FastAPI service running on port 5001
- Accepts image frames and returns waste detection results
- Response time: <120ms

### Wildlife Detection Service (`wildlife_detection_service.py`)
- FastAPI service running on port 5002
- Detects wildlife and analyzes thermal signatures
- Provides heat mapping for living beings

### Sensor Fusion Service (`sensor_fusion_service.py`)
- FastAPI service running on port 5003
- Fuses data from all sensors for comprehensive analysis
- Generates alerts and heat maps

## Installation

```bash
pip install -r requirements.txt
```

## Running the Services

Each service can be run independently:

```bash
# Waste Detection Service
python waste_detection_service.py

# Wildlife Detection Service
python wildlife_detection_service.py

# Sensor Fusion Service
python sensor_fusion_service.py
```

## API Endpoints

### Waste Detection Service
- `POST /detect` - Detect waste in uploaded image
- `POST /detect_base64` - Detect waste in base64 encoded image
- `GET /health` - Health check

### Wildlife Detection Service
- `POST /detect` - Detect wildlife in uploaded image
- `POST /detect_base64` - Detect wildlife in base64 encoded image
- `POST /analyze_thermal` - Analyze thermal image for heat signatures
- `GET /health` - Health check

### Sensor Fusion Service
- `POST /analyze` - Analyze and fuse sensor data
- `POST /analyze_frame` - Analyze frame and return fused results
- `GET /health` - Health check

## Integration with Main System

The main Node.js backend communicates with these services via HTTP POST requests, sending base64 encoded frames and receiving detection results in JSON format.