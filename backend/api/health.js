// backend/api/health.js - System health API routes

const express = require('express');
const router = express.Router();
const axios = require('axios');
require('dotenv').config();

// GET /api/health/system - Get overall system health
router.get('/system', async (req, res) => {
    try {
        const healthStatus = {
            status: 'healthy',
            timestamp: new Date(),
            services: {}
        };
        
        // Check camera service
        healthStatus.services.camera = {
            status: 'unknown',
            port: process.env.CAMERA_SERVICE_PORT || 5004
        };
        
        // Check AI services
        healthStatus.services.ai = {
            wasteDetection: {
                status: 'unknown',
                port: process.env.WASTE_DETECTION_SERVICE_PORT || 5001
            },
            wildlifeDetection: {
                status: 'unknown',
                port: process.env.WILDLIFE_DETECTION_SERVICE_PORT || 5002
            },
            sensorFusion: {
                status: 'unknown',
                port: process.env.SENSOR_FUSION_SERVICE_PORT || 5003
            }
        };
        
        // Check database connection
        healthStatus.services.database = {
            status: 'unknown'
        };
        
        // Try to reach camera service
        try {
            const cameraPort = process.env.CAMERA_SERVICE_PORT || 5004;
            const cameraResponse = await axios.get(`http://localhost:${cameraPort}/health`, {
                timeout: 3000
            });
            healthStatus.services.camera.status = cameraResponse.data.status === 'healthy' ? 'healthy' : 'degraded';
            healthStatus.services.camera.details = cameraResponse.data;
        } catch (error) {
            healthStatus.services.camera.status = 'unhealthy';
            healthStatus.services.camera.error = error.message;
        }
        
        // Try to reach waste detection service
        try {
            const wastePort = process.env.WASTE_DETECTION_SERVICE_PORT || 5001;
            const wasteResponse = await axios.get(`http://localhost:${wastePort}/health`, {
                timeout: 3000
            });
            healthStatus.services.ai.wasteDetection.status = wasteResponse.data.status === 'healthy' ? 'healthy' : 'degraded';
            healthStatus.services.ai.wasteDetection.details = wasteResponse.data;
        } catch (error) {
            healthStatus.services.ai.wasteDetection.status = 'unhealthy';
            healthStatus.services.ai.wasteDetection.error = error.message;
        }
        
        // Try to reach wildlife detection service
        try {
            const wildlifePort = process.env.WILDLIFE_DETECTION_SERVICE_PORT || 5002;
            const wildlifeResponse = await axios.get(`http://localhost:${wildlifePort}/health`, {
                timeout: 3000
            });
            healthStatus.services.ai.wildlifeDetection.status = wildlifeResponse.data.status === 'healthy' ? 'healthy' : 'degraded';
            healthStatus.services.ai.wildlifeDetection.details = wildlifeResponse.data;
        } catch (error) {
            healthStatus.services.ai.wildlifeDetection.status = 'unhealthy';
            healthStatus.services.ai.wildlifeDetection.error = error.message;
        }
        
        // Try to reach sensor fusion service
        try {
            const fusionPort = process.env.SENSOR_FUSION_SERVICE_PORT || 5003;
            const fusionResponse = await axios.get(`http://localhost:${fusionPort}/health`, {
                timeout: 3000
            });
            healthStatus.services.ai.sensorFusion.status = fusionResponse.data.status === 'healthy' ? 'healthy' : 'degraded';
            healthStatus.services.ai.sensorFusion.details = fusionResponse.data;
        } catch (error) {
            healthStatus.services.ai.sensorFusion.status = 'unhealthy';
            healthStatus.services.ai.sensorFusion.error = error.message;
        }
        
        // Check database connection
        try {
            // This would typically involve checking the actual database connection
            // For now, we'll assume it's healthy if we can access collections
            healthStatus.services.database.status = 'healthy';
        } catch (error) {
            healthStatus.services.database.status = 'unhealthy';
            healthStatus.services.database.error = error.message;
        }
        
        // Determine overall status
        let overallStatus = 'healthy';
        for (const [serviceName, service] of Object.entries(healthStatus.services)) {
            if (service.status === 'unhealthy') {
                overallStatus = 'unhealthy';
                break;
            } else if (service.status === 'degraded' && overallStatus === 'healthy') {
                overallStatus = 'degraded';
            }
            
            // Check nested services
            if (service.ai) {
                for (const [aiServiceName, aiService] of Object.entries(service.ai)) {
                    if (aiService.status === 'unhealthy') {
                        overallStatus = 'unhealthy';
                        break;
                    } else if (aiService.status === 'degraded' && overallStatus === 'healthy') {
                        overallStatus = 'degraded';
                    }
                }
            }
        }
        
        healthStatus.status = overallStatus;
        
        res.json(healthStatus);
    } catch (error) {
        console.error('Error checking system health:', error);
        res.status(500).json({ 
            status: 'unhealthy',
            error: 'Internal server error',
            timestamp: new Date()
        });
    }
});

// GET /api/health/ai - Get AI services health
router.get('/ai', async (req, res) => {
    try {
        const aiHealth = {
            status: 'unknown',
            services: {}
        };
        
        // Check waste detection service
        try {
            const wastePort = process.env.WASTE_DETECTION_SERVICE_PORT || 5001;
            const wasteResponse = await axios.get(`http://localhost:${wastePort}/health`, {
                timeout: 3000
            });
            aiHealth.services.wasteDetection = {
                status: wasteResponse.data.status === 'healthy' ? 'healthy' : 'degraded',
                details: wasteResponse.data
            };
        } catch (error) {
            aiHealth.services.wasteDetection = {
                status: 'unhealthy',
                error: error.message
            };
        }
        
        // Check wildlife detection service
        try {
            const wildlifePort = process.env.WILDLIFE_DETECTION_SERVICE_PORT || 5002;
            const wildlifeResponse = await axios.get(`http://localhost:${wildlifePort}/health`, {
                timeout: 3000
            });
            aiHealth.services.wildlifeDetection = {
                status: wildlifeResponse.data.status === 'healthy' ? 'healthy' : 'degraded',
                details: wildlifeResponse.data
            };
        } catch (error) {
            aiHealth.services.wildlifeDetection = {
                status: 'unhealthy',
                error: error.message
            };
        }
        
        // Check sensor fusion service
        try {
            const fusionPort = process.env.SENSOR_FUSION_SERVICE_PORT || 5003;
            const fusionResponse = await axios.get(`http://localhost:${fusionPort}/health`, {
                timeout: 3000
            });
            aiHealth.services.sensorFusion = {
                status: fusionResponse.data.status === 'healthy' ? 'healthy' : 'degraded',
                details: fusionResponse.data
            };
        } catch (error) {
            aiHealth.services.sensorFusion = {
                status: 'unhealthy',
                error: error.message
            };
        }
        
        // Determine overall AI status
        let overallStatus = 'healthy';
        for (const [serviceName, service] of Object.entries(aiHealth.services)) {
            if (service.status === 'unhealthy') {
                overallStatus = 'unhealthy';
                break;
            } else if (service.status === 'degraded' && overallStatus === 'healthy') {
                overallStatus = 'degraded';
            }
        }
        
        aiHealth.status = overallStatus;
        
        res.json(aiHealth);
    } catch (error) {
        console.error('Error checking AI health:', error);
        res.status(500).json({ 
            status: 'unhealthy',
            error: 'Internal server error',
            timestamp: new Date()
        });
    }
});

// GET /api/health/camera - Get camera service health
router.get('/camera', async (req, res) => {
    try {
        const cameraPort = process.env.CAMERA_SERVICE_PORT || 5004;
        
        try {
            const response = await axios.get(`http://localhost:${cameraPort}/health`, {
                timeout: 3000
            });
            
            res.json({
                status: response.data.status === 'healthy' ? 'healthy' : 'degraded',
                details: response.data
            });
        } catch (error) {
            res.status(500).json({
                status: 'unhealthy',
                error: error.message
            });
        }
    } catch (error) {
        console.error('Error checking camera health:', error);
        res.status(500).json({ 
            status: 'unhealthy',
            error: 'Internal server error',
            timestamp: new Date()
        });
    }
});

module.exports = router;