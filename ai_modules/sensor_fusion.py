"""
Sensor Fusion Module for Neer Nirvana
Combines data from RGB camera, thermal camera, and temperature sensors
"""

import numpy as np
import cv2
from collections import deque
from datetime import datetime

class SensorFusion:
    def __init__(self, window_size=10):
        """
        Initialize the sensor fusion module
        :param window_size: Size of the moving average window for temporal smoothing
        """
        self.window_size = window_size
        
        # Data buffers for temporal smoothing
        self.rgb_detections_buffer = deque(maxlen=window_size)
        self.thermal_detections_buffer = deque(maxlen=window_size)
        self.temperature_buffer = deque(maxlen=window_size)
        
        # Confidence weights for each sensor type
        self.weights = {
            'rgb': 0.4,
            'thermal': 0.4,
            'temperature': 0.2
        }
        
    def fuse_detections(self, rgb_data, thermal_data, temperature_data):
        """
        Fuse data from multiple sensors
        :param rgb_data: Detections from RGB camera
        :param thermal_data: Detections from thermal camera
        :param temperature_data: Temperature readings
        :return: Fused detection results
        """
        # Add current data to buffers
        self.rgb_detections_buffer.append(rgb_data)
        self.thermal_detections_buffer.append(thermal_data)
        self.temperature_buffer.append(temperature_data)
        
        # Perform temporal smoothing
        smoothed_rgb = self._smooth_detections(list(self.rgb_detections_buffer))
        smoothed_thermal = self._smooth_detections(list(self.thermal_detections_buffer))
        smoothed_temp = self._smooth_temperature(list(self.temperature_buffer))
        
        # Combine detections using weighted approach
        fused_result = self._combine_detections(
            smoothed_rgb, 
            smoothed_thermal, 
            smoothed_temp
        )
        
        return fused_result
    
    def _smooth_detections(self, detections_list):
        """
        Apply temporal smoothing to detection data
        :param detections_list: List of detection results over time
        :return: Smoothed detection results
        """
        if not detections_list:
            return []
            
        # Simple averaging for now - in practice, more sophisticated tracking would be used
        avg_confidence = np.mean([len(dets) for dets in detections_list])
        
        # Return the most recent detections with adjusted confidence
        latest = detections_list[-1] if detections_list else []
        
        # Apply confidence adjustment based on consistency
        consistency_factor = min(len(detections_list) / self.window_size, 1.0)
        
        smoothed = []
        for det in latest:
            smoothed_det = det.copy()
            smoothed_det['confidence'] = det.get('confidence', 0) * consistency_factor
            smoothed.append(smoothed_det)
            
        return smoothed
    
    def _smooth_temperature(self, temp_list):
        """
        Apply temporal smoothing to temperature data
        :param temp_list: List of temperature readings over time
        :return: Smoothed temperature value
        """
        if not temp_list:
            return 0
            
        # Simple moving average
        return np.mean(temp_list)
    
    def _combine_detections(self, rgb_dets, thermal_dets, temperature):
        """
        Combine detections from different sensors
        :param rgb_dets: RGB camera detections
        :param thermal_dets: Thermal camera detections
        :param temperature: Temperature reading
        :return: Combined detection results
        """
        # Create a unified detection list
        combined_detections = []
        
        # Add RGB detections with base weight
        for det in rgb_dets:
            combined_det = det.copy()
            combined_det['source'] = 'rgb'
            combined_det['fused_confidence'] = det.get('confidence', 0) * self.weights['rgb']
            combined_detections.append(combined_det)
        
        # Add thermal detections with base weight
        for det in thermal_dets:
            combined_det = det.copy()
            combined_det['source'] = 'thermal'
            combined_det['fused_confidence'] = det.get('confidence', 0) * self.weights['thermal']
            combined_detections.append(combined_det)
        
        # Adjust confidence based on temperature (higher temperature might indicate living beings)
        temp_factor = min(temperature / 35.0, 1.0) if temperature > 0 else 0  # Normal body temp ~37°C
        
        for det in combined_detections:
            # Boost confidence for detections that appear in both sensors
            if det['source'] == 'thermal' and self._matches_rgb_detection(det, rgb_dets):
                det['fused_confidence'] *= (1.0 + temp_factor * self.weights['temperature'])
            
            # Apply final confidence cap
            det['fused_confidence'] = min(det['fused_confidence'], 1.0)
        
        # Sort by fused confidence
        combined_detections.sort(key=lambda x: x['fused_confidence'], reverse=True)
        
        return {
            'detections': combined_detections,
            'temperature': temperature,
            'timestamp': datetime.now().isoformat()
        }
    
    def _matches_rgb_detection(self, thermal_det, rgb_dets):
        """
        Check if a thermal detection matches any RGB detection (simple overlap check)
        :param thermal_det: Thermal detection
        :param rgb_dets: List of RGB detections
        :return: Boolean indicating if there's a match
        """
        if not rgb_dets:
            return False
            
        thermal_bbox = thermal_det.get('bbox', {})
        thermal_center_x = thermal_bbox.get('x', 0) + thermal_bbox.get('width', 0) / 2
        thermal_center_y = thermal_bbox.get('y', 0) + thermal_bbox.get('height', 0) / 2
        
        for rgb_det in rgb_dets:
            rgb_bbox = rgb_det.get('bbox', {})
            rgb_x1 = rgb_bbox.get('x', 0)
            rgb_y1 = rgb_bbox.get('y', 0)
            rgb_x2 = rgb_x1 + rgb_bbox.get('width', 0)
            rgb_y2 = rgb_y1 + rgb_bbox.get('height', 0)
            
            # Simple point-in-box check
            if (rgb_x1 <= thermal_center_x <= rgb_x2 and 
                rgb_y1 <= thermal_center_y <= rgb_y2):
                return True
                
        return False

# Example usage
if __name__ == "__main__":
    # Initialize sensor fusion
    fusion = SensorFusion()
    
    # Sample data for demonstration
    rgb_data = [
        {'class': 'bottle', 'confidence': 0.85, 'bbox': {'x': 100, 'y': 150, 'width': 50, 'height': 80}},
        {'class': 'plastic_bag', 'confidence': 0.72, 'bbox': {'x': 200, 'y': 180, 'width': 30, 'height': 40}}
    ]
    
    thermal_data = [
        {'class': 'heat_source', 'confidence': 0.90, 'bbox': {'x': 105, 'y': 155, 'width': 45, 'height': 75}}
    ]
    
    temperature = 25.5  # Celsius
    
    # Fuse the data
    result = fusion.fuse_detections(rgb_data, thermal_data, temperature)
    
    print("Sensor Fusion initialized successfully")
    print(f"Fused detections: {len(result['detections'])} objects detected")
    print(f"Ambient temperature: {result['temperature']}°C")