// Camera Controller - Manages communication with Python camera service
const axios = require('axios');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

class CameraController {
  constructor() {
    this.cameras = {
      webcam: {
        id: 'webcam',
        enabled: process.env.WEBCAM_ENABLED === 'true',
        deviceId: parseInt(process.env.WEBCAM_DEVICE_ID) || 0,
        status: 'disconnected'
      },
      usb: {
        id: 'usb',
        enabled: process.env.USB_CAMERA_ENABLED === 'true',
        deviceId: parseInt(process.env.USB_CAMERA_DEVICE_ID) || 1,
        status: 'disconnected'
      },
      picam: {
        id: 'picam',
        enabled: process.env.PICAM_ENABLED === 'true',
        streamUrl: process.env.PICAM_STREAM_URL || '',
        status: 'disconnected'
      },
      rtsp: {
        id: 'rtsp',
        enabled: process.env.RTSP_ENABLED === 'true',
        streamUrl: process.env.RTSP_STREAM_URL || '',
        status: 'disconnected'
      },
      thermal: {
        id: 'thermal',
        enabled: false, // Placeholder for future thermal camera
        deviceId: 2,
        status: 'disconnected'
      }
    };

    this.activeCamera = null;
    this.isStreaming = false;
    this.pythonServiceUrl = process.env.CAMERA_SERVICE_URL || 'http://localhost:5004';
  }

  // Initialize camera controller
  async initialize() {
    console.log('Initializing camera controller...');
    
    // Try to connect to the first enabled camera
    for (const [cameraId, camera] of Object.entries(this.cameras)) {
      if (camera.enabled) {
        try {
          await this.connectCamera(cameraId);
          this.activeCamera = cameraId;
          break;
        } catch (error) {
          console.warn(`Failed to connect to ${cameraId}:`, error.message);
        }
      }
    }
    
    if (!this.activeCamera) {
      console.log('No cameras enabled or available');
    }
  }

  // Connect to a specific camera via Python service
  async connectCamera(cameraId) {
    const camera = this.cameras[cameraId];
    if (!camera || !camera.enabled) {
      throw new Error(`Camera ${cameraId} is not enabled`);
    }

    try {
      // Request Python service to connect to camera
      const response = await axios.post(`${this.pythonServiceUrl}/camera/${cameraId}/connect`);
      
      if (response.data.status === 'connected' || response.status === 200) {
        camera.status = 'connected';
        console.log(`Connected to ${cameraId} camera via Python service`);
        return true;
      } else {
        throw new Error(`Failed to connect to ${cameraId} camera: ${response.data.error || 'Unknown error'}`);
      }
    } catch (error) {
      camera.status = 'disconnected';
      console.error(`Failed to connect to ${cameraId} camera via Python service:`, error.message);
      throw error;
    }
  }

  // Disconnect a camera via Python service
  async disconnectCamera(cameraId) {
    const camera = this.cameras[cameraId];
    if (camera) {
      try {
        // Request Python service to disconnect from camera
        await axios.post(`${this.pythonServiceUrl}/camera/${cameraId}/disconnect`);
        camera.status = 'disconnected';
        console.log(`Disconnected from ${cameraId} camera via Python service`);
      } catch (error) {
        console.error(`Failed to disconnect from ${cameraId} camera via Python service:`, error.message);
        camera.status = 'disconnected'; // Mark as disconnected anyway
      }
    }
  }

  // Switch to a different camera
  async switchCamera(newCameraId) {
    // Disconnect current camera
    if (this.activeCamera) {
      await this.disconnectCamera(this.activeCamera);
    }

    // Connect to new camera
    try {
      await this.connectCamera(newCameraId);
      this.activeCamera = newCameraId;
      console.log(`Switched to ${newCameraId} camera`);
      return true;
    } catch (error) {
      console.error(`Failed to switch to ${newCameraId} camera:`, error);
      // Try to reconnect to previous camera
      if (this.activeCamera) {
        try {
          await this.connectCamera(this.activeCamera);
        } catch (prevError) {
          console.error(`Failed to reconnect to previous camera:`, prevError);
        }
      }
      return false;
    }
  }

  // Removed: Frame capture is now handled by Python service
  captureFrame() {
    // This method is no longer used as frame capture is handled by Python service
    return null;
  }

  // Removed: Frame encoding is now handled by Python service
  encodeFrame(frame) {
    // This method is no longer used as frame encoding is handled by Python service
    return null;
  }

  // Removed: AI processing is now handled by Python service
  async processFrameWithAI(base64Frame) {
    // This method is no longer used as AI processing is handled by Python service
    // The Python service sends processed results directly to the frontend via WebSocket
    return null;
  }

  // Start streaming frames via Python service
  async startStreaming(webSocketServer) {
    if (this.isStreaming) return;

    try {
      // Request Python service to start streaming
      const response = await axios.post(`${this.pythonServiceUrl}/stream/start`);
      
      if (response.status === 200) {
        this.isStreaming = true;
        console.log('Camera streaming started via Python service');
        return true;
      } else {
        throw new Error(`Failed to start streaming: ${response.data.error || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Failed to start camera streaming via Python service:', error.message);
      return false;
    }
  }

  // Stop streaming via Python service
  async stopStreaming() {
    try {
      // Request Python service to stop streaming
      const response = await axios.post(`${this.pythonServiceUrl}/stream/stop`);
      
      if (response.status === 200) {
        this.isStreaming = false;
        console.log('Camera streaming stopped via Python service');
        return true;
      } else {
        throw new Error(`Failed to stop streaming: ${response.data.error || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Failed to stop camera streaming via Python service:', error.message);
      this.isStreaming = false; // Mark as stopped anyway
      return false;
    }
  }

  // Get camera status
  getCameraStatus() {
    const status = {};
    for (const [cameraId, camera] of Object.entries(this.cameras)) {
      status[cameraId] = {
        enabled: camera.enabled,
        status: camera.status,
        active: this.activeCamera === cameraId
      };
    }
    return status;
  }

  // Take screenshot
  takeScreenshot() {
    // In a real implementation, this would save an actual screenshot
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `screenshot-${timestamp}.jpg`;
    const filepath = path.join(__dirname, '../../screenshots', filename);

    // Ensure screenshots directory exists
    const screenshotsDir = path.join(__dirname, '../../screenshots');
    if (!fs.existsSync(screenshotsDir)) {
      fs.mkdirSync(screenshotsDir, { recursive: true });
    }

    // Create a placeholder file
    try {
      fs.writeFileSync(filepath, 'Screenshot placeholder - actual implementation would save camera frame');
      console.log(`Screenshot saved: ${filepath}`);
      return filepath;
    } catch (error) {
      console.error('Error saving screenshot:', error);
      return null;
    }
  }

  // Start recording
  startRecording() {
    // Implementation for recording would go here
    console.log('Recording started');
    return true;
  }

  // Stop recording
  stopRecording() {
    // Implementation for recording would go here
    console.log('Recording stopped');
    return true;
  }
}

module.exports = CameraController;