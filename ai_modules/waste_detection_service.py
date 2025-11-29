"""
Flask service wrapper for the Waste Detection module
Uses YOLOv8 for waste detection
"""

from flask import Flask, request, jsonify
import cv2
import numpy as np
from ultralytics import YOLO
import base64
import io
from PIL import Image
import logging

app = Flask(__name__)

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize the YOLOv8 waste detector model
try:
    # Load the YOLOv8 model for waste detection
    # Make sure you have a trained model file (e.g., 'waste_detection.pt')
    model = YOLO('waste_detection.pt')  # Update path as needed
    logger.info("Waste detection model loaded successfully")
except Exception as e:
    logger.error(f"Failed to load waste detection model: {str(e)}")
    # Fallback to a default YOLOv8 model for demonstration
    model = YOLO('yolov8n.pt')
    logger.info("Using default YOLOv8 model for waste detection")

@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({'status': 'healthy', 'service': 'waste_detection'})

@app.route('/detect', methods=['POST'])
def detect_waste():
    """Detect waste in an uploaded image using YOLOv8"""
    try:
        # Get image from request
        if 'image' not in request.files:
            return jsonify({'error': 'No image provided'}), 400
            
        file = request.files['image']
        if file.filename == '':
            return jsonify({'error': 'No image selected'}), 400
            
        # Read image
        image_bytes = file.read()
        image = Image.open(io.BytesIO(image_bytes))
        image_np = np.array(image)
        
        # Convert RGB to BGR if needed
        if len(image_np.shape) == 3:
            image_cv = cv2.cvtColor(image_np, cv2.COLOR_RGB2BGR)
        else:
            image_cv = image_np
            
        # Detect waste using YOLOv8
        results = model(image_cv)
        
        # Process results
        detections = []
        for result in results:
            boxes = result.boxes
            if boxes is not None:
                for box in boxes:
                    # Get box coordinates
                    x1, y1, x2, y2 = box.xyxy[0].cpu().numpy()
                    confidence = float(box.conf[0].cpu().numpy())
                    class_id = int(box.cls[0].cpu().numpy())
                    
                    # Get class name (you might want to customize this)
                    class_name = model.names[class_id] if class_id < len(model.names) else f'class_{class_id}'
                    
                    # Only include waste-related detections (customize as needed)
                    if 'bottle' in class_name.lower() or 'plastic' in class_name.lower() or 'waste' in class_name.lower():
                        detections.append({
                            'type': class_name,
                            'confidence': confidence,
                            'bbox': {
                                'x': float(x1),
                                'y': float(y1),
                                'width': float(x2 - x1),
                                'height': float(y2 - y1)
                            }
                        })
        
        # Estimate quantity based on detections
        quantity_info = {
            'count': len(detections),
            'total_area': sum(d['bbox']['width'] * d['bbox']['height'] for d in detections)
        }
        
        return jsonify({
            'detections': detections,
            'quantity': quantity_info
        })
        
    except Exception as e:
        logger.error(f"Error in detect_waste: {str(e)}")
        return jsonify({'error': str(e)}), 500

@app.route('/detect_base64', methods=['POST'])
def detect_waste_base64():
    """Detect waste in a base64 encoded image using YOLOv8"""
    try:
        data = request.get_json()
        if 'image' not in data:
            return jsonify({'error': 'No image provided'}), 400
            
        # Decode base64 image
        image_data = base64.b64decode(data['image'])
        image = Image.open(io.BytesIO(image_data))
        image_np = np.array(image)
        
        # Convert RGB to BGR if needed
        if len(image_np.shape) == 3:
            image_cv = cv2.cvtColor(image_np, cv2.COLOR_RGB2BGR)
        else:
            image_cv = image_np
            
        # Detect waste using YOLOv8
        results = model(image_cv)
        
        # Process results
        detections = []
        for result in results:
            boxes = result.boxes
            if boxes is not None:
                for box in boxes:
                    # Get box coordinates
                    x1, y1, x2, y2 = box.xyxy[0].cpu().numpy()
                    confidence = float(box.conf[0].cpu().numpy())
                    class_id = int(box.cls[0].cpu().numpy())
                    
                    # Get class name (you might want to customize this)
                    class_name = model.names[class_id] if class_id < len(model.names) else f'class_{class_id}'
                    
                    # Only include waste-related detections (customize as needed)
                    if 'bottle' in class_name.lower() or 'plastic' in class_name.lower() or 'waste' in class_name.lower():
                        detections.append({
                            'type': class_name,
                            'confidence': confidence,
                            'bbox': {
                                'x': float(x1),
                                'y': float(y1),
                                'width': float(x2 - x1),
                                'height': float(y2 - y1)
                            }
                        })
        
        # Estimate quantity based on detections
        quantity_info = {
            'count': len(detections),
            'total_area': sum(d['bbox']['width'] * d['bbox']['height'] for d in detections)
        }
        
        return jsonify({
            'detections': detections,
            'quantity': quantity_info
        })
        
    except Exception as e:
        logger.error(f"Error in detect_waste_base64: {str(e)}")
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5001, debug=False)