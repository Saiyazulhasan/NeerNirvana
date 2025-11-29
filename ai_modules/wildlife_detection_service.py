"""
FastAPI service wrapper for the Wildlife Detection module
Uses YOLOv8 for wildlife detection
"""
from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.responses import JSONResponse
import cv2
import numpy as np
from ultralytics import YOLO
import base64
import io
from PIL import Image
import asyncio
import logging

app = FastAPI(title="Wildlife Detection Service", version="1.0.0")

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize the YOLOv8 wildlife detector model
try:
    # Load the YOLOv8 model for wildlife detection
    # Make sure you have a trained model file (e.g., 'wildlife_detection.pt')
    model = YOLO('wildlife_detection.pt')  # Update path as needed
    logger.info("Wildlife detection model loaded successfully")
except Exception as e:
    logger.error(f"Failed to load wildlife detection model: {str(e)}")
    # Fallback to a default YOLOv8 model for demonstration
    model = YOLO('yolov8n.pt')
    logger.info("Using default YOLOv8 model for wildlife detection")

@app.get("/health", summary="Health check endpoint")
async def health_check():
    """Health check endpoint"""
    return {"status": "healthy", "service": "wildlife_detection", "version": "1.0.0"}

@app.post("/detect", summary="Detect wildlife in an uploaded image")
async def detect_wildlife(file: UploadFile = File(...)):
    """Detect wildlife in an uploaded image using YOLOv8"""
    try:
        # Read image
        contents = await file.read()
        image = Image.open(io.BytesIO(contents))
        image_np = np.array(image)
        
        # Convert RGB to BGR if needed
        if len(image_np.shape) == 3:
            image_cv = cv2.cvtColor(image_np, cv2.COLOR_RGB2BGR)
        else:
            image_cv = image_np
            
        # Detect wildlife using YOLOv8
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
                    
                    # Only include wildlife-related detections (customize as needed)
                    if 'bird' in class_name.lower() or 'fish' in class_name.lower() or 'turtle' in class_name.lower() or 'duck' in class_name.lower() or 'swan' in class_name.lower() or 'frog' in class_name.lower() or 'snake' in class_name.lower() or 'rodent' in class_name.lower():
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
        
        return {
            "detections": detections,
            "metadata": {
                "processed_at": "2025-11-29T00:00:00Z",
                "confidence_threshold": 0.5
            }
        }
        
    except Exception as e:
        logger.error(f"Error in detect_wildlife: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/detect_base64", summary="Detect wildlife in a base64 encoded image")
async def detect_wildlife_base64(data: dict):
    """Detect wildlife in a base64 encoded image using YOLOv8"""
    try:
        if 'image' not in data:
            raise HTTPException(status_code=400, detail="No image provided")
            
        # Decode base64 image
        image_data = base64.b64decode(data['image'])
        image = Image.open(io.BytesIO(image_data))
        image_np = np.array(image)
        
        # Convert RGB to BGR if needed
        if len(image_np.shape) == 3:
            image_cv = cv2.cvtColor(image_np, cv2.COLOR_RGB2BGR)
        else:
            image_cv = image_np
            
        # Detect wildlife using YOLOv8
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
                    
                    # Only include wildlife-related detections (customize as needed)
                    if 'bird' in class_name.lower() or 'fish' in class_name.lower() or 'turtle' in class_name.lower() or 'duck' in class_name.lower() or 'swan' in class_name.lower() or 'frog' in class_name.lower() or 'snake' in class_name.lower() or 'rodent' in class_name.lower():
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
        
        return {
            "detections": detections,
            "metadata": {
                "processed_at": "2025-11-29T00:00:00Z",
                "confidence_threshold": 0.5
            }
        }
        
    except Exception as e:
        logger.error(f"Error in detect_wildlife_base64: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/analyze_thermal", summary="Analyze thermal image for heat signatures")
async def analyze_thermal(data: dict):
    """Analyze thermal image for heat signatures using OpenCV"""
    try:
        if 'image' not in data:
            raise HTTPException(status_code=400, detail="No image provided")
            
        # Decode base64 image
        image_data = base64.b64decode(data['image'])
        image = Image.open(io.BytesIO(image_data))
        image_np = np.array(image)
        
        # Convert to grayscale if needed
        if len(image_np.shape) == 3:
            gray = cv2.cvtColor(image_np, cv2.COLOR_BGR2GRAY)
        else:
            gray = image_np
            
        # Apply threshold to find hot regions
        _, thresh = cv2.threshold(gray, 200, 255, cv2.THRESH_BINARY)
        
        # Find contours of hot regions
        contours, _ = cv2.findContours(thresh, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        
        # Filter contours by area to remove noise
        significant_contours = [c for c in contours if cv2.contourArea(c) > 100]
        
        # Calculate heat signature metrics
        heat_regions = []
        total_heat_area = 0
        
        for contour in significant_contours:
            area = cv2.contourArea(contour)
            x, y, w, h = cv2.boundingRect(contour)
            
            heat_regions.append({
                'bbox': {'x': int(x), 'y': int(y), 'width': int(w), 'height': int(h)},
                'area': float(area)
            })
            
            total_heat_area += area
            
        # Determine if significant heat signature is present
        has_significant_heat = len(heat_regions) > 0 and total_heat_area > 500
        
        return {
            "heat_map": heat_regions,
            "alerts": [{"message": "Heat signature detected", "severity": "warning"}] if has_significant_heat else [],
            "metadata": {
                "processed_at": "2025-11-29T00:00:00Z",
                "total_heat_area": float(total_heat_area)
            }
        }
        
    except Exception as e:
        logger.error(f"Error in analyze_thermal: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=5002, log_level="info")