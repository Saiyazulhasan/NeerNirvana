# Testing Instructions for Neer Nirvana System

This document provides instructions for testing the newly implemented features in the Neer Nirvana river cleaning system.

## Prerequisites

1. Ensure all dependencies are installed:
   ```bash
   # Backend dependencies
   npm install
   
   # Python dependencies
   pip install -r ai_modules/requirements.txt
   ```

2. Make sure MongoDB is running on your system

3. Ensure all environment variables are properly configured in the `.env` file

## Testing the Map System

1. Start the application:
   ```bash
   # Terminal 1: Start the backend server
   npm start
   
   # Terminal 2: Start the camera service
   python ai_modules/camera_stream_service.py
   
   # Terminal 3: Start the AI services (if needed)
   # python ai_modules/waste_detection_service.py
   # python ai_modules/wildlife_detection_service.py
   # python ai_modules/sensor_fusion_service.py
   ```

2. Open your browser and navigate to `http://localhost:3000`

3. Verify that:
   - The map loads correctly with OpenStreetMap tiles
   - The boat marker is visible on the map
   - The path polyline is displayed
   - Coordinates are shown in the location panel

## Testing Real GPS Integration

1. If testing in a browser with GPS capabilities:
   - Click the "Update GPS" button in the location panel
   - Grant location permissions when prompted
   - Verify that your actual location is displayed on the map

2. If testing without GPS:
   - The system will fall back to simulated coordinates
   - Verify that coordinates update periodically

## Testing FPS Limiting & Performance Optimization

1. Check the camera stream service logs to verify:
   - FPS is limited to the configured value (default 15 FPS)
   - Frame skipping is working as configured
   - Reconnection logic works when camera connection is lost

2. Monitor system resources:
   - CPU usage should remain reasonable
   - Memory usage should be stable

## Testing Camera Switching System

1. In the camera panel, use the dropdown to switch between camera sources:
   - Webcam
   - USB Camera
   - PiCam (RTSP)
   - RTSP IP Camera

2. Verify that:
   - Camera switches smoothly without freezing the UI
   - "Switching camera..." message appears during transitions
   - Camera status updates correctly
   - Appropriate error messages appear for offline cameras

## Testing Wildlife & Garbage Alerts

1. Simulate AI detections by sending test data to the camera stream service:
   ```bash
   curl -X POST http://localhost:5004/capture
   ```

2. Verify that:
   - Wildlife alerts trigger yellow warning banners
   - Garbage alerts create red hotspot markers on the map
   - Both alert types appear in the activity log
   - Alert messages are sent to the Collector Boat chat

## Testing Database & Storage Enhancements

1. Check that activity logs are:
   - Saved to MongoDB
   - Paginated correctly
   - Filterable by type (Garbage / Wildlife / System / Camera)
   - Exportable to CSV

2. Verify that chat messages:
   - Are saved to the database
   - Load on page refresh
   - Maintain conversation history

3. Confirm that detection statistics:
   - Track total garbage count
   - Track total wildlife detections
   - Store heatmap bounding box areas
   - Record GPS location of each detection

## Testing System Health Panel

1. Access the health endpoints:
   - `/api/health/system` - Overall system health
   - `/api/health/ai` - AI services health
   - `/api/health/camera` - Camera service health

2. Verify that:
   - Camera status is reported correctly
   - AI services status is reported correctly
   - FPS information is available
   - Last GPS update time is shown

## Troubleshooting

### Common Issues

1. **Map not loading**:
   - Check internet connection
   - Verify Leaflet.js is loaded correctly
   - Check browser console for errors

2. **GPS not working**:
   - Ensure browser has location permissions
   - Check that HTTPS is used in production (some browsers require it for GPS)
   - Verify fallback coordinates are displayed

3. **Camera switching fails**:
   - Check that camera devices are properly connected
   - Verify camera URLs are correct for RTSP streams
   - Check Python camera service logs for errors

4. **Alerts not appearing**:
   - Verify AI services are running
   - Check that detection thresholds are appropriate
   - Confirm WebSocket connections are active

### Logs to Check

1. **Backend logs**: Check the Node.js server console
2. **Camera service logs**: Check the Python camera service console
3. **AI service logs**: Check each AI service console
4. **Browser console**: Press F12 in the browser to check for JavaScript errors

## Performance Testing

1. **Load Testing**:
   - Simulate multiple concurrent users
   - Monitor response times
   - Check database performance under load

2. **Stress Testing**:
   - Test with high FPS camera feeds
   - Monitor CPU and memory usage
   - Verify system stability under stress

3. **Long-term Testing**:
   - Run the system for extended periods
   - Check for memory leaks
   - Verify database connection stability

By following these testing instructions, you should be able to verify that all new features are working correctly in the Neer Nirvana system.