"""
FastAPI service wrapper for the Sensor Fusion module
"""
from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.responses import JSONResponse
import cv2
import numpy as np
import base64
import io
from PIL import Image
from collections import deque
from datetime import datetime
import asyncio

app = FastAPI(title="Sensor Fusion Service", version="1.0.0")

class SensorFusionService:
    def __init__(self, window_size=10):
        """
        Initialize the sensor fusion service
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
        try:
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
        except Exception as e:
            return {
                'detections': [],
                'heat_map': [],
                'alerts': [{'message': f'Fusion error: {str(e)}', 'severity': 'error'}],
                'temperature': 0.0,
                'timestamp': datetime.now().isoformat()
            }
    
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
            if 'confidence' in det:
                smoothed_det['confidence'] = det['confidence'] * consistency_factor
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
        return float(np.mean(temp_list))
    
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
            if det['source'] == 'thermal':  # and self._matches_rgb_detection(det, rgb_dets):
                det['fused_confidence'] *= (1.0 + temp_factor * self.weights['temperature'])
            
            # Apply final confidence cap
            det['fused_confidence'] = min(det['fused_confidence'], 1.0)
        
        # Sort by fused confidence
        combined_detections.sort(key=lambda x: x.get('fused_confidence', 0), reverse=True)
        
        # Generate heat map from thermal data
        heat_map = []
        for det in thermal_dets:
            if 'bbox' in det:
                bbox = det['bbox']
                heat_map.append({
                    'position': {
                        'x': bbox.get('x', 0) + bbox.get('width', 0) / 2,
                        'y': bbox.get('y', 0) + bbox.get('height', 0) / 2
                    },
                    'intensity': det.get('confidence', 0.5),
                    'area': bbox.get('width', 0) * bbox.get('height', 0)
                })
        
        # Generate alerts based on detections
        alerts = []
        high_confidence_detections = [d for d in combined_detections if d.get('fused_confidence', 0) > 0.7]
        if high_confidence_detections:
            alerts.append({
                'message': f'High confidence detection ({len(high_confidence_detections)} objects)',
                'severity': 'info'
            })
        
        if temperature > 35.0:  # High temperature alert
            alerts.append({
                'message': f'High temperature detected: {temperature:.1f}°C',
                'severity': 'warning'
            })
        
        return {
            'detections': combined_detections,
            'heat_map': heat_map,
            'alerts': alerts,
            'temperature': temperature,
            'timestamp': datetime.now().isoformat()
        }

# Initialize the sensor fusion service
fusion_service = SensorFusionService()

@app.get("/health", summary="Health check endpoint")
async def health_check():
    """Health check endpoint"""
    return {"status": "healthy", "service": "sensor_fusion", "version": "1.0.0"}

@app.post("/analyze", summary="Analyze and fuse sensor data")
async def analyze_sensors(data: dict):
    """Analyze and fuse data from multiple sensors"""
    try:
        # Extract data from request
        rgb_detections = data.get('rgb_detections', [])
        thermal_detections = data.get('thermal_detections', [])
        temperature = data.get('temperature', 25.0)
        
        # Fuse the data
        result = fusion_service.fuse_detections(
            rgb_detections, 
            thermal_detections, 
            temperature
        )
        
        return result
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/analyze_frame", summary="Analyze a frame and return fused results")
async def analyze_frame(data: dict):
    """Analyze a base64 encoded frame and return fused results"""
    try:
        if 'image' not in data:
            raise HTTPException(status_code=400, detail="No image provided")
            
        # Decode base64 image
        image_data = base64.b64decode(data['image'])
        image = Image.open(io.BytesIO(image_data))
        image_np = np.array(image)
        
        # In a real implementation, this would call actual detection models
        # For now, we'll generate mock detections with the proper structure
        rgb_detections = [
            {'type': 'bottle', 'confidence': 0.85, 'bbox': {'x': 100, 'y': 150, 'width': 50, 'height': 80}},
            {'type': 'plastic_bag', 'confidence': 0.72, 'bbox': {'x': 200, 'y': 180, 'width': 30, 'height': 40}}
        ]
        
        thermal_detections = [
            {'type': 'heat_source', 'confidence': 0.90, 'bbox': {'x': 105, 'y': 155, 'width': 45, 'height': 75}}
        ]
        
        temperature = 25.5  # Celsius
        
        # Fuse the data
        result = fusion_service.fuse_detections(
            rgb_detections, 
            thermal_detections, 
            temperature
        )
        
        return result
        
    except Exception as e:
        logger.error(f"Error in analyze_frame: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=5003, log_level="info")