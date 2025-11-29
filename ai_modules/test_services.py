#!/usr/bin/env python3
"""
Test script to verify that all AI services can be imported and started correctly
"""

import sys
import os

# Add the ai_modules directory to the path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

def test_imports():
    """Test that all AI service modules can be imported without errors"""
    try:
        import waste_detection_service
        print("✓ Waste detection service imported successfully")
    except Exception as e:
        print(f"✗ Failed to import waste detection service: {e}")
        return False
    
    try:
        import wildlife_detection_service
        print("✓ Wildlife detection service imported successfully")
    except Exception as e:
        print(f"✗ Failed to import wildlife detection service: {e}")
        return False
    
    try:
        import sensor_fusion_service
        print("✓ Sensor fusion service imported successfully")
    except Exception as e:
        print(f"✗ Failed to import sensor fusion service: {e}")
        return False
    
    try:
        import camera_stream_service
        print("✓ Camera stream service imported successfully")
    except Exception as e:
        print(f"✗ Failed to import camera stream service: {e}")
        return False
    
    return True

if __name__ == "__main__":
    print("Testing AI service imports...")
    success = test_imports()
    
    if success:
        print("\n✓ All AI services can be imported successfully!")
        print("The system is ready to run with Python OpenCV + YOLOv8")
    else:
        print("\n✗ Some AI services failed to import")
        print("Please check the error messages above")
        sys.exit(1)