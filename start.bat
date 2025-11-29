@echo off
REM Startup script for Neer Nirvana Multi-Camera System

echo Starting Neer Nirvana Multi-Camera System...

REM Start AI services in separate windows
echo Starting AI services...
cd ai_modules

echo Starting Waste Detection Service on port 5001...
start "Waste Detection Service" /D "%cd%" python waste_detection_service.py

echo Starting Wildlife Detection Service on port 5002...
start "Wildlife Detection Service" /D "%cd%" python wildlife_detection_service.py

echo Starting Sensor Fusion Service on port 5003...
start "Sensor Fusion Service" /D "%cd%" python sensor_fusion_service.py

cd ..

REM Start main Node.js server
echo Starting main server on port 3000...
npm start

echo All services started.