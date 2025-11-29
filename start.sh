#!/bin/bash

# Startup script for Neer Nirvana Multi-Camera System

echo "Starting Neer Nirvana Multi-Camera System..."

# Start AI services in background
echo "Starting AI services..."
cd ai_modules

echo "Starting Waste Detection Service on port 5001..."
python waste_detection_service.py &
WASTE_PID=$!

echo "Starting Wildlife Detection Service on port 5002..."
python wildlife_detection_service.py &
WILDLIFE_PID=$!

echo "Starting Sensor Fusion Service on port 5003..."
python sensor_fusion_service.py &
FUSION_PID=$!

cd ..

# Start main Node.js server
echo "Starting main server on port 3000..."
npm start &

# Wait for all processes
wait $WASTE_PID $WILDLIFE_PID $FUSION_PID

echo "All services stopped."