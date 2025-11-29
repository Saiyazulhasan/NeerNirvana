"""
Wildlife Detection Module for Neer Nirvana
Detects wildlife in camera feeds to ensure safety during operations
"""

import cv2
import torch
import numpy as np
from torchvision import models, transforms
import torch.nn as nn

class WildlifeDetector:
    def __init__(self, model_path=None):
        """
        Initialize the wildlife detector
        :param model_path: Path to the trained model (optional)
        """
        # For demonstration, we'll use a pre-trained ResNet model
        # In practice, this would be a custom model trained on wildlife images
        self.model = models.resnet18(pretrained=True)
        
        # Modify the final layer for binary classification (wildlife vs non-wildlife)
        num_features = self.model.fc.in_features
        self.model.fc = nn.Linear(num_features, 2)  # 2 classes: wildlife, non-wildlife
        
        # If a custom model path is provided, load it
        if model_path:
            self.model.load_state_dict(torch.load(model_path))
            
        # Set model to evaluation mode
        self.model.eval()
        
        # Define image transformations
        self.transform = transforms.Compose([
            transforms.ToPILImage(),
            transforms.Resize((224, 224)),
            transforms.ToTensor(),
            transforms.Normalize(mean=[0.485, 0.456, 0.406], 
                               std=[0.229, 0.224, 0.225])
        ])
        
        # Wildlife categories (for more detailed classification)
        self.wildlife_categories = [
            'bird', 'fish', 'turtle', 'duck', 'swan', 
            'frog', 'snake', 'rodent'
        ]
        
    def detect_wildlife(self, image):
        """
        Detect wildlife in an image
        :param image: Input image (numpy array)
        :return: Wildlife detection results
        """
        # Preprocess the image
        input_tensor = self.transform(image)
        input_batch = input_tensor.unsqueeze(0)  # Add batch dimension
        
        # Run inference
        with torch.no_grad():
            output = self.model(input_batch)
            probabilities = torch.nn.functional.softmax(output[0], dim=0)
            
        # Get prediction
        predicted_class = torch.argmax(probabilities).item()
        confidence = probabilities[predicted_class].item()
        
        # Interpret results
        is_wildlife = predicted_class == 1  # Assuming class 1 is wildlife
        
        return {
            'is_wildlife': is_wildlife,
            'confidence': confidence,
            'category': 'unknown' if is_wildlife else 'none',
            'action_required': is_wildlife
        }
    
    def detect_heat_signature(self, thermal_image):
        """
        Analyze thermal image for heat signatures that indicate living beings
        :param thermal_image: Thermal camera image (numpy array)
        :return: Heat signature detection results
        """
        # Convert to grayscale if needed
        if len(thermal_image.shape) == 3:
            gray = cv2.cvtColor(thermal_image, cv2.COLOR_BGR2GRAY)
        else:
            gray = thermal_image
            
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
                'bbox': {'x': x, 'y': y, 'width': w, 'height': h},
                'area': area
            })
            
            total_heat_area += area
            
        # Determine if significant heat signature is present
        has_significant_heat = len(heat_regions) > 0 and total_heat_area > 500
        
        return {
            'has_heat_signature': has_significant_heat,
            'regions': heat_regions,
            'total_area': total_heat_area
        }

# Example usage
if __name__ == "__main__":
    # Initialize detector
    detector = WildlifeDetector()
    
    # For demonstration, create a dummy result
    print("Wildlife Detector initialized successfully")
    print("Ready to detect wildlife in camera feeds")