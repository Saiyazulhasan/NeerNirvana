"""
Waste Detection Module for Neer Nirvana
Uses YOLOv8 for detecting garbage in water environments
"""

import cv2
import torch
import numpy as np
from ultralytics import YOLO

class WasteDetector:
    def __init__(self, model_path='yolov8s.pt'):
        """
        Initialize the waste detector
        :param model_path: Path to the YOLOv8 model file
        """
        # Load the YOLOv8 model
        self.model = YOLO(model_path)
        
        # Define classes that are considered waste
        # This would be customized based on your trained model
        self.waste_classes = ['bottle', 'can', 'plastic_bag', 'container']
        
    def detect_waste(self, image):
        """
        Detect waste in an image
        :param image: Input image (numpy array or file path)
        :return: List of detected waste items with bounding boxes
        """
        # Run inference
        results = self.model(image)
        
        # Process results
        detections = []
        for result in results:
            boxes = result.boxes
            for box in boxes:
                # Get class name
                class_id = int(box.cls[0])
                class_name = result.names[class_id]
                
                # Check if this is a waste item
                if class_name in self.waste_classes or class_id in [39, 40, 41]:  # COCO bottle, wine glass, cup
                    # Get bounding box coordinates
                    x1, y1, x2, y2 = box.xyxy[0].cpu().numpy()
                    
                    # Get confidence
                    confidence = float(box.conf[0])
                    
                    # Calculate area (for quantity estimation)
                    area = (x2 - x1) * (y2 - y1)
                    
                    detections.append({
                        'class': class_name,
                        'confidence': confidence,
                        'bbox': {
                            'x1': int(x1),
                            'y1': int(y1),
                            'x2': int(x2),
                            'y2': int(y2)
                        },
                        'area': int(area)
                    })
        
        return detections
    
    def estimate_quantity(self, detections):
        """
        Estimate the quantity of waste based on detections
        :param detections: List of detected waste items
        :return: Estimated quantity information
        """
        total_items = len(detections)
        total_area = sum([item['area'] for item in detections])
        
        # Simple categorization based on count
        if total_items == 0:
            density = 'None'
        elif total_items < 5:
            density = 'Low'
        elif total_items < 15:
            density = 'Medium'
        else:
            density = 'High'
            
        return {
            'total_items': total_items,
            'total_area': total_area,
            'density': density
        }

# Example usage
if __name__ == "__main__":
    # Initialize detector
    detector = WasteDetector()
    
    # Load test image
    # image = cv2.imread('test_image.jpg')
    
    # For demonstration, create a dummy result
    print("Waste Detector initialized successfully")
    print("Ready to detect waste in camera feeds")