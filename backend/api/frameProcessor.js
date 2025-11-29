// Frame Processor - Handles frame processing and AI overlay drawing
const axios = require('axios');
require('dotenv').config();

class FrameProcessor {
  constructor() {
    // Colors for different AI overlay types
    this.overlayColors = {
      waste: '#27ae60',      // Green for waste
      wildlife: '#e74c3c',   // Red for wildlife
      heatmap: '#ffa500',    // Orange for heatmap
      alert: '#f1c40f'       // Yellow for alerts
    };
  }

  // Process frame with all AI services
  async processFrameWithAI(base64Frame) {
    if (!base64Frame) return null;

    const aiResults = {
      waste: [],
      wildlife: [],
      heatmap: [],
      alerts: []
    };

    try {
      // Send to Waste Detection Service
      if (process.env.WASTE_DETECTION_SERVICE_URL) {
        try {
          const wasteResponse = await axios.post(
            `${process.env.WASTE_DETECTION_SERVICE_URL}/detect_base64`,
            { image: base64Frame },
            { timeout: 120 }
          );
          aiResults.waste = wasteResponse.data.detections || [];
        } catch (error) {
          console.warn('Waste detection service error:', error.message);
        }
      }

      // Send to Wildlife Detection Service
      if (process.env.WILDLIFE_DETECTION_SERVICE_URL) {
        try {
          const wildlifeResponse = await axios.post(
            `${process.env.WILDLIFE_DETECTION_SERVICE_URL}/detect_base64`,
            { image: base64Frame },
            { timeout: 120 }
          );
          aiResults.wildlife = wildlifeResponse.data.detections || [];
        } catch (error) {
          console.warn('Wildlife detection service error:', error.message);
        }
      }

      // Send to Sensor Fusion Service
      if (process.env.SENSOR_FUSION_SERVICE_URL) {
        try {
          const fusionResponse = await axios.post(
            `${process.env.SENSOR_FUSION_SERVICE_URL}/analyze_frame`,
            { image: base64Frame },
            { timeout: 120 }
          );
          aiResults.heatmap = fusionResponse.data.heat_map || [];
          aiResults.alerts = fusionResponse.data.alerts || [];
        } catch (error) {
          console.warn('Sensor fusion service error:', error.message);
        }
      }

    } catch (error) {
      console.error('Error processing frame with AI:', error);
    }

    return aiResults;
  }

  // Merge all AI results into a single JSON structure
  mergeAIResults(wasteResults, wildlifeResults, heatmapResults, alertResults) {
    return {
      waste: wasteResults || [],
      wildlife: wildlifeResults || [],
      heatmap: heatmapResults || [],
      alerts: alertResults || []
    };
  }
}

module.exports = FrameProcessor;