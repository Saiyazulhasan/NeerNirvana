"""
Camera Stream Service - Python service to capture frames from various camera sources
and send them to AI microservices for processing
"""
from flask import Flask, request, jsonify
import cv2
import base64
import numpy as np
import io
import os
import threading
import time
import requests
from PIL import Image
import logging

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = Flask(__name__)

# Global variables for camera management
cameras = {}
active_camera = None
is_streaming = False
stream_thread = None

# Performance and control variables
last_frame_time = 0
frame_skip_counter = 0
fps_limit = float(os.getenv('CAMERA_FPS_LIMIT', 15.0))  # Max 15 FPS
frame_skip_interval = int(os.getenv('FRAME_SKIP_INTERVAL', 2))  # Skip every 2nd frame
reconnect_attempts = 0
max_reconnect_attempts = int(os.getenv('MAX_RECONNECT_ATTEMPTS', 5))
reconnect_delay = float(os.getenv('RECONNECT_DELAY', 2.0))  # Seconds

# Camera configurations from environment variables
CAMERA_CONFIG = {
    'webcam': {
        'enabled': os.getenv('WEBCAM_ENABLED', 'true').lower() == 'true',
        'device_id': int(os.getenv('WEBCAM_DEVICE_ID', 0))
    },
    'usb': {
        'enabled': os.getenv('USB_CAMERA_ENABLED', 'false').lower() == 'true',
        'device_id': int(os.getenv('USB_CAMERA_DEVICE_ID', 1))
    },
    'picam': {
        'enabled': os.getenv('PICAM_ENABLED', 'false').lower() == 'true',
        'stream_url': os.getenv('PICAM_STREAM_URL', '')
    },
    'rtsp': {
        'enabled': os.getenv('RTSP_ENABLED', 'false').lower() == 'true',
        'stream_url': os.getenv('RTSP_STREAM_URL', '')
    }
}

# AI Service URLs
WASTE_DETECTION_URL = os.getenv('WASTE_DETECTION_SERVICE_URL', 'http://localhost:5001')
WILDLIFE_DETECTION_URL = os.getenv('WILDLIFE_DETECTION_SERVICE_URL', 'http://localhost:5002')
SENSOR_FUSION_URL = os.getenv('SENSOR_FUSION_SERVICE_URL', 'http://localhost:5003')

def initialize_cameras():
    """Initialize all enabled cameras"""
    global cameras
    cameras = {}
    
    for cam_type, config in CAMERA_CONFIG.items():
        if config['enabled']:
            cameras[cam_type] = {
                'type': cam_type,
                'config': config,
                'status': 'disconnected',
                'capture': None
            }
            logger.info(f"Initialized {cam_type} camera configuration")

def connect_camera(camera_type):
    """Connect to a specific camera with reconnection logic"""
    global reconnect_attempts
    
    if camera_type not in cameras:
        raise ValueError(f"Camera type {camera_type} not found")
    
    camera = cameras[camera_type]
    config = camera['config']
    
    # Reset reconnect attempts for new connection
    reconnect_attempts = 0
    
    while reconnect_attempts < max_reconnect_attempts:
        try:
            if camera_type in ['webcam', 'usb']:
                # Connect to device camera
                capture = cv2.VideoCapture(config['device_id'])
                if capture.isOpened():
                    camera['capture'] = capture
                    camera['status'] = 'connected'
                    logger.info(f"Connected to {camera_type} camera (device {config['device_id']})")
                    reconnect_attempts = 0  # Reset on successful connection
                    return True
                else:
                    camera['status'] = 'disconnected'
                    logger.error(f"Failed to connect to {camera_type} camera")
                    
            elif camera_type in ['picam', 'rtsp']:
                # Connect to stream URL
                if config['stream_url']:
                    capture = cv2.VideoCapture(config['stream_url'])
                    if capture.isOpened():
                        camera['capture'] = capture
                        camera['status'] = 'connected'
                        logger.info(f"Connected to {camera_type} stream: {config['stream_url']}")
                        reconnect_attempts = 0  # Reset on successful connection
                        return True
                    else:
                        camera['status'] = 'disconnected'
                        logger.error(f"Failed to connect to {camera_type} stream")
                else:
                    camera['status'] = 'disconnected'
                    logger.error(f"No stream URL configured for {camera_type}")
                    
        except Exception as e:
            camera['status'] = 'error'
            logger.error(f"Error connecting to {camera_type} camera: {str(e)}")
        
        # Increment reconnect attempts and wait before retrying
        reconnect_attempts += 1
        if reconnect_attempts < max_reconnect_attempts:
            logger.info(f"Retrying connection to {camera_type} camera in {reconnect_delay} seconds... (Attempt {reconnect_attempts}/{max_reconnect_attempts})")
            time.sleep(reconnect_delay)
    
    logger.error(f"Failed to connect to {camera_type} camera after {max_reconnect_attempts} attempts")
    return False

def disconnect_camera(camera_type):
    """Disconnect from a camera"""
    if camera_type in cameras and cameras[camera_type]['capture']:
        try:
            cameras[camera_type]['capture'].release()
        except Exception as e:
            logger.error(f"Error releasing camera {camera_type}: {str(e)}")
        cameras[camera_type]['capture'] = None
        cameras[camera_type]['status'] = 'disconnected'
        logger.info(f"Disconnected from {camera_type} camera")

def capture_frame(camera_type):
    """Capture a frame from the specified camera"""
    if camera_type not in cameras or cameras[camera_type]['status'] != 'connected':
        return None
        
    camera = cameras[camera_type]
    try:
        ret, frame = camera['capture'].read()
        if ret:
            return frame
        else:
            logger.warning(f"Failed to read frame from {camera_type} camera")
            # Try to reconnect if frame read fails
            logger.info(f"Attempting to reconnect to {camera_type} camera...")
            disconnect_camera(camera_type)
            if connect_camera(camera_type):
                # Try to read frame again after reconnecting
                ret, frame = camera['capture'].read()
                if ret:
                    logger.info(f"Successfully captured frame after reconnecting to {camera_type} camera")
                    return frame
            return None
    except Exception as e:
        logger.error(f"Error capturing frame from {camera_type} camera: {str(e)}")
        # Try to reconnect on error
        logger.info(f"Attempting to reconnect to {camera_type} camera after error...")
        disconnect_camera(camera_type)
        if connect_camera(camera_type):
            return capture_frame(camera_type)  # Retry capture after reconnecting
        return None

def frame_to_base64(frame):
    """Convert OpenCV frame to base64 encoded JPEG"""
    if frame is None:
        return None
        
    try:
        # Convert BGR to RGB
        rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        
        # Convert to PIL Image
        pil_image = Image.fromarray(rgb_frame)
        
        # Save to buffer as JPEG
        buffer = io.BytesIO()
        pil_image.save(buffer, format='JPEG', quality=85)
        buffer.seek(0)
        
        # Encode to base64
        encoded = base64.b64encode(buffer.getvalue()).decode('utf-8')
        return encoded
    except Exception as e:
        logger.error(f"Error converting frame to base64: {str(e)}")
        return None

def send_to_ai_service(service_url, base64_frame):
    """Send frame to AI service and return results"""
    try:
        response = requests.post(
            f"{service_url}/detect_base64",
            json={'image': base64_frame},
            timeout=30
        )
        if response.status_code == 200:
            return response.json()
        else:
            logger.warning(f"AI service {service_url} returned status {response.status_code}")
            return None
    except Exception as e:
        logger.error(f"Error sending frame to AI service {service_url}: {str(e)}")
        return None

def process_frame_with_ai(base64_frame):
    """Process frame with all AI services and return combined results"""
    results = {
        'waste': [],
        'wildlife': [],
        'heatmap': [],
        'status': 'connected'
    }
    
    # Send to waste detection service
    try:
        waste_result = send_to_ai_service(WASTE_DETECTION_URL, base64_frame)
        if waste_result and 'detections' in waste_result:
            results['waste'] = waste_result['detections']
    except Exception as e:
        logger.error(f"Error in waste detection: {str(e)}")
    
    # Send to wildlife detection service
    try:
        wildlife_result = send_to_ai_service(WILDLIFE_DETECTION_URL, base64_frame)
        if wildlife_result and 'detections' in wildlife_result:
            results['wildlife'] = wildlife_result['detections']
    except Exception as e:
        logger.error(f"Error in wildlife detection: {str(e)}")
    
    # Send to sensor fusion service
    try:
        fusion_result = send_to_ai_service(SENSOR_FUSION_URL, base64_frame)
        if fusion_result:
            if 'heat_map' in fusion_result:
                results['heatmap'] = fusion_result['heat_map']
    except Exception as e:
        logger.error(f"Error in sensor fusion: {str(e)}")
    
    return results

def should_process_frame():
    """Check if we should process this frame based on FPS limit"""
    global last_frame_time
    
    current_time = time.time()
    frame_interval = 1.0 / fps_limit
    
    if current_time - last_frame_time >= frame_interval:
        last_frame_time = current_time
        return True
    return False

def camera_stream_worker():
    """Worker function to continuously capture and process frames with performance optimizations"""
    global is_streaming, active_camera, frame_skip_counter
    
    logger.info(f"Starting camera stream worker with FPS limit: {fps_limit}, frame skip: {frame_skip_interval}")
    
    while is_streaming and active_camera:
        try:
            # Check FPS limit
            if not should_process_frame():
                time.sleep(0.01)  # Small sleep to prevent busy waiting
                continue
                
            # Frame skipping logic
            frame_skip_counter += 1
            if frame_skip_counter % frame_skip_interval != 0:
                # Skip this frame
                time.sleep(0.01)
                continue
                
            # Reset frame skip counter periodically to prevent overflow
            if frame_skip_counter > 1000:
                frame_skip_counter = 0
            
            # Capture frame
            frame = capture_frame(active_camera)
            if frame is not None:
                # Convert to base64
                base64_frame = frame_to_base64(frame)
                if base64_frame:
                    # Process with AI services
                    ai_results = process_frame_with_ai(base64_frame)
                    
                    # Send results to Node.js backend
                    try:
                        backend_url = os.getenv('BACKEND_URL', 'http://localhost:3000')
                        response = requests.post(
                            f"{backend_url}/api/camera/frame",
                            json={
                                'frame': base64_frame,
                                'waste': ai_results.get('waste', []),
                                'wildlife': ai_results.get('wildlife', []),
                                'heatmap': ai_results.get('heatmap', []),
                                'status': 'connected',
                                'fps': round(fps_limit, 1)
                            },
                            timeout=5
                        )
                        if response.status_code != 200:
                            logger.warning(f"Failed to send frame to backend: {response.status_code}")
                    except Exception as e:
                        logger.error(f"Error sending frame to backend: {str(e)}")
            
            # Small sleep to prevent excessive CPU usage
            time.sleep(0.01)
            
        except Exception as e:
            logger.error(f"Error in camera stream worker: {str(e)}")
            time.sleep(1)  # Wait before retrying

@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'service': 'camera_stream_service',
        'cameras': {k: v['status'] for k, v in cameras.items()},
        'streaming': is_streaming,
        'active_camera': active_camera,
        'fps_limit': fps_limit,
        'frame_skip': frame_skip_interval
    })

@app.route('/cameras', methods=['GET'])
def list_cameras():
    """List all available cameras"""
    camera_list = []
    for cam_type, camera in cameras.items():
        camera_list.append({
            'type': cam_type,
            'status': camera['status'],
            'enabled': CAMERA_CONFIG[cam_type]['enabled'],
            'active': cam_type == active_camera
        })
    return jsonify(camera_list)

@app.route('/camera/<camera_type>/connect', methods=['POST'])
def connect_camera_endpoint(camera_type):
    """Connect to a specific camera"""
    if camera_type not in CAMERA_CONFIG:
        return jsonify({'error': 'Invalid camera type'}), 400
    
    if not CAMERA_CONFIG[camera_type]['enabled']:
        return jsonify({'error': f'{camera_type} camera is not enabled'}), 400
    
    try:
        # Disconnect current camera if different
        global active_camera
        if active_camera and active_camera != camera_type:
            disconnect_camera(active_camera)
        
        # Connect to new camera
        success = connect_camera(camera_type)
        if success:
            active_camera = camera_type
            return jsonify({
                'message': f'Successfully connected to {camera_type} camera',
                'camera': camera_type,
                'status': 'connected'
            })
        else:
            return jsonify({'error': f'Failed to connect to {camera_type} camera'}), 500
    except Exception as e:
        logger.error(f"Error connecting to camera {camera_type}: {str(e)}")
        return jsonify({'error': str(e)}), 500

@app.route('/camera/<camera_type>/disconnect', methods=['POST'])
def disconnect_camera_endpoint(camera_type):
    """Disconnect from a camera"""
    try:
        disconnect_camera(camera_type)
        global active_camera
        if active_camera == camera_type:
            active_camera = None
        return jsonify({'message': f'Disconnected from {camera_type} camera'})
    except Exception as e:
        logger.error(f"Error disconnecting from camera {camera_type}: {str(e)}")
        return jsonify({'error': str(e)}), 500

@app.route('/stream/start', methods=['POST'])
def start_streaming():
    """Start camera streaming"""
    global is_streaming, stream_thread
    
    if not active_camera:
        return jsonify({'error': 'No active camera selected'}), 400
    
    if is_streaming:
        return jsonify({'message': 'Streaming already started'})
    
    try:
        is_streaming = True
        stream_thread = threading.Thread(target=camera_stream_worker, daemon=True)
        stream_thread.start()
        return jsonify({'message': 'Streaming started', 'camera': active_camera})
    except Exception as e:
        logger.error(f"Error starting stream: {str(e)}")
        return jsonify({'error': str(e)}), 500

@app.route('/stream/stop', methods=['POST'])
def stop_streaming():
    """Stop camera streaming"""
    global is_streaming
    
    is_streaming = False
    if stream_thread and stream_thread.is_alive():
        stream_thread.join(timeout=2)
    
    return jsonify({'message': 'Streaming stopped'})

@app.route('/capture', methods=['POST'])
def capture_single_frame():
    """Capture a single frame and process it"""
    if not active_camera:
        return jsonify({'error': 'No active camera selected'}), 400
    
    try:
        # Capture frame
        frame = capture_frame(active_camera)
        if frame is None:
            return jsonify({'error': 'Failed to capture frame'}), 500
        
        # Convert to base64
        base64_frame = frame_to_base64(frame)
        if not base64_frame:
            return jsonify({'error': 'Failed to encode frame'}), 500
        
        # Process with AI
        ai_results = process_frame_with_ai(base64_frame)
        
        # Return results
        return jsonify({
            'frame': base64_frame,
            'waste': ai_results.get('waste', []),
            'wildlife': ai_results.get('wildlife', []),
            'heatmap': ai_results.get('heatmap', []),
            'status': 'connected'
        })
    except Exception as e:
        logger.error(f"Error capturing frame: {str(e)}")
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    # Initialize cameras
    initialize_cameras()
    
    # Try to connect to the first enabled camera
    for cam_type, config in CAMERA_CONFIG.items():
        if config['enabled']:
            try:
                if connect_camera(cam_type):
                    active_camera = cam_type
                    logger.info(f"Auto-connected to {cam_type} camera")
                    break
            except Exception as e:
                logger.warning(f"Failed to auto-connect to {cam_type} camera: {str(e)}")
    
    # Start Flask app
    port = int(os.getenv('CAMERA_SERVICE_PORT', 5004))
    app.run(host='0.0.0.0', port=port, debug=False)