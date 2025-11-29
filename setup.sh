#!/bin/bash

# Setup script for Neer Nirvana Multi-Camera System

echo "Setting up Neer Nirvana Multi-Camera System..."

# Create necessary directories
echo "Creating directories..."
mkdir -p screenshots
mkdir -p recordings

# Install Node.js dependencies
echo "Installing Node.js dependencies..."
npm install

# Install Python AI module dependencies
echo "Installing Python AI module dependencies..."
cd ai_modules
pip install -r requirements.txt
cd ..

echo "Setup complete!"
echo ""
echo "To run the system:"
echo "1. Start the main server: npm start"
echo "2. Start AI services (in separate terminals):"
echo "   - cd ai_modules && python waste_detection_service.py"
echo "   - cd ai_modules && python wildlife_detection_service.py"
echo "   - cd ai_modules && python sensor_fusion_service.py"
echo ""
echo "Access the dashboard at: http://localhost:3000"