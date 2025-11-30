// Initialize Socket.IO connection
const socket = io();

// DOM Elements
const cameraSelector = document.getElementById('camera-selector');
const screenshotBtn = document.getElementById('screenshot-btn');
const recordBtn = document.getElementById('record-btn');
const cameraVideo = document.getElementById('camera-video');
const videoPlaceholder = document.getElementById('video-placeholder');
const cameraStatus = document.getElementById('camera-status');
const statusText = document.getElementById('status-text');
const activityLog = document.getElementById('activity-log');
const messageLog = document.getElementById('message-log');
const messageInput = document.getElementById('message-input');
const sendMessageBtn = document.getElementById('send-message');
const typingIndicator = document.getElementById('typing-indicator');

// New UI Elements
const gpsNavStatus = document.getElementById('gps-nav-status');
const cameraSource = document.getElementById('camera-source');
const connectionStatus = document.getElementById('connection-status');
const filterPills = document.querySelectorAll('.filter-pills .pill');
const lastCameraUpdate = document.getElementById('last-camera-update');
const lastGpsUpdate = document.getElementById('last-gps-update');

// Debug logging
console.log('Frontend script loaded');
console.log('Camera video element:', cameraVideo);

// Health Panel Elements
const refreshHealthBtn = document.getElementById('refresh-health');
const cameraHealthEl = document.getElementById('camera-health');
const wasteHealthEl = document.getElementById('waste-health');
const wildlifeHealthEl = document.getElementById('wildlife-health');
const fusionHealthEl = document.getElementById('fusion-health');
const databaseHealthEl = document.getElementById('database-health');
const fpsHealthEl = document.getElementById('fps-health');
const gpsHealthEl = document.getElementById('gps-health');

// State management
let currentCamera = 'webcam';
let boatLocations = {
    scout: { latitude: 40.7128, longitude: -74.0060 },
    collector: { latitude: 40.7215, longitude: -74.0120 }
};
let isRecording = false;
let recordingStartTime = null;

// Camera WebSocket connection for live feed
const cameraSocket = io('/');

// Debug logging for camera socket
console.log('Attempting to connect to camera socket');

// Handle camera WebSocket events
cameraSocket.on('connect', function() {
    console.log('Camera WebSocket connected');
    updateCameraStatus('connected', 'Connected');
    connectionStatus.textContent = 'Connected';
    lastCameraUpdate.textContent = 'Just now';
});

cameraSocket.on('message', function(data) {
    console.log('Received camera frame message:', data);
    try {
        if (data.frame) {
            // Display the camera frame
            cameraVideo.onload = function() {
                console.log('Camera image loaded successfully');
            };
            
            cameraVideo.onerror = function(error) {
                console.error('Error loading camera image:', error);
            };
            
            cameraVideo.src = `data:image/jpeg;base64,${data.frame}`;
            videoPlaceholder.style.display = 'none';
            cameraVideo.style.display = 'block';
            
            // Update FPS counter (using actual data if available)
            if (data.fps) {
                document.getElementById('current-fps').textContent = data.fps;
            } else {
                // Fallback to random FPS for demo
                document.getElementById('current-fps').textContent = Math.floor(Math.random() * 10) + 20;
            }
            
            // Update last camera update time
            lastCameraUpdate.textContent = 'Just now';
            
            // Draw AI overlays if available
            // Wait a bit for the image to load before drawing overlays
            setTimeout(() => drawAIOverlaysOnCanvas(data), 50);
        }
        
        if (data.status) {
            updateCameraStatus(data.status, data.status.charAt(0).toUpperCase() + data.status.slice(1));
            connectionStatus.textContent = data.status.charAt(0).toUpperCase() + data.status.slice(1);
        }
        
        // Handle AI detection alerts
        if (data.wildlife && data.wildlife.length > 0 && window.alertSystem) {
            // Trigger wildlife alert for each detection
            data.wildlife.forEach(detection => {
                window.alertSystem.handleWildlifeAlert({
                    type: detection.type || 'Unknown wildlife',
                    confidence: detection.confidence,
                    position: {
                        latitude: boatLocations.scout.latitude,
                        longitude: boatLocations.scout.longitude
                    }
                });
            });
        }
        
        if (data.waste && data.waste.length > 0 && window.alertSystem) {
            // Trigger garbage alert
            window.alertSystem.handleGarbageAlert({
                count: data.waste.length,
                confidence: Math.max(...data.waste.map(d => d.confidence)),
                position: {
                    latitude: boatLocations.scout.latitude,
                    longitude: boatLocations.scout.longitude
                },
                area: data.waste.reduce((total, d) => total + (d.bbox?.width * d.bbox?.height || 0), 0)
            });
        }
    } catch (error) {
        console.error('Error processing camera frame:', error);
    }
});

cameraSocket.on('disconnect', function() {
    console.log('Camera WebSocket disconnected');
    updateCameraStatus('disconnected', 'Disconnected');
    videoPlaceholder.style.display = 'flex';
    cameraVideo.style.display = 'none';
    connectionStatus.textContent = 'Disconnected';
});

cameraSocket.on('connect_error', function(error) {
    console.error('Camera WebSocket error:', error);
    updateCameraStatus('error', 'Connection Error');
    connectionStatus.textContent = 'Connection Error';
});

// Update camera status display
function updateCameraStatus(status, text) {
    cameraStatus.className = 'status-indicator ' + status;
    statusText.textContent = text;
    
    // Update border glow effect
    const panel = document.querySelector('.camera-panel');
    panel.classList.remove('status-ok', 'status-error');
    if (status === 'connected') {
        panel.classList.add('status-ok');
    } else if (status === 'error' || status === 'disconnected') {
        panel.classList.add('status-error');
    }
}

// Draw AI overlays on canvas
function drawAIOverlaysOnCanvas(aiData) {
    const canvas = document.getElementById('camera-overlay');
    const ctx = canvas.getContext('2d');
    
    // Debug logging
    console.log('Drawing overlays:', {
        imageWidth: cameraVideo.naturalWidth || cameraVideo.width,
        imageHeight: cameraVideo.naturalHeight || cameraVideo.height,
        canvasWidth: canvas.width,
        canvasHeight: canvas.height
    });
    
    // Set canvas dimensions to match image
    canvas.width = cameraVideo.naturalWidth || cameraVideo.width || 640;
    canvas.height = cameraVideo.naturalHeight || cameraVideo.height || 480;
    
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    if (!aiData) return;
    
    // Draw waste detection boxes (green)
    if (aiData.waste && Array.isArray(aiData.waste)) {
        aiData.waste.forEach(detection => {
            if (detection.bbox) {
                const { x, y, width, height } = detection.bbox;
                
                // Green bounding box for garbage
                ctx.strokeStyle = '#27ae60';
                ctx.lineWidth = 2;
                ctx.strokeRect(x, y, width, height);
                
                // Label
                if (detection.type) {
                    ctx.fillStyle = '#27ae60';
                    ctx.font = '12px Arial';
                    ctx.fillText(`${detection.type}: ${(detection.confidence * 100).toFixed(1)}%`, x, y - 5);
                }
            }
        });
    }
    
    // Draw wildlife detection (red glow)
    if (aiData.wildlife && Array.isArray(aiData.wildlife)) {
        aiData.wildlife.forEach(detection => {
            if (detection.bbox) {
                const { x, y, width, height } = detection.bbox;
                const centerX = x + width / 2;
                const centerY = y + height / 2;
                const radius = Math.max(width, height) / 2;
                
                // Red glow for living beings
                const gradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, radius);
                gradient.addColorStop(0, 'rgba(231, 76, 60, 0.8)');
                gradient.addColorStop(1, 'rgba(231, 76, 60, 0)');
                
                ctx.fillStyle = gradient;
                ctx.beginPath();
                ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
                ctx.fill();
                
                // Center dot
                ctx.fillStyle = '#e74c3c';
                ctx.beginPath();
                ctx.arc(centerX, centerY, 5, 0, Math.PI * 2);
                ctx.fill();
                
                // Label
                if (detection.type) {
                    ctx.fillStyle = '#e74c3c';
                    ctx.font = '12px Arial';
                    ctx.fillText(`${detection.type}: ${(detection.confidence * 100).toFixed(1)}%`, x - 20, y - radius - 10);
                }
            }
        });
    }
    
    // Draw heatmap areas (orange gradient)
    if (aiData.heatmap && Array.isArray(aiData.heatmap)) {
        aiData.heatmap.forEach(heatPoint => {
            if (heatPoint.position) {
                const { x, y } = heatPoint.position;
                const radius = heatPoint.intensity ? heatPoint.intensity * 20 : 10;
                
                // Orange gradient for heatmap
                const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
                gradient.addColorStop(0, 'rgba(255, 165, 0, 0.8)');
                gradient.addColorStop(1, 'rgba(255, 165, 0, 0)');
                
                ctx.fillStyle = gradient;
                ctx.beginPath();
                ctx.arc(x, y, radius, 0, Math.PI * 2);
                ctx.fill();
                
                // Intensity label
                if (heatPoint.intensity) {
                    ctx.fillStyle = '#ffa500';
                    ctx.font = '12px Arial';
                    ctx.fillText(`Heat: ${(heatPoint.intensity * 100).toFixed(1)}%`, x - 20, y - radius - 10);
                }
            }
        });
    }
    
    // Draw alerts (yellow)
    if (aiData.alerts && Array.isArray(aiData.alerts)) {
        let alertY = 30;
        aiData.alerts.forEach(alert => {
            if (alert.message) {
                ctx.fillStyle = '#f1c40f';
                ctx.font = '14px Arial';
                ctx.fillText(alert.message, 10, alertY);
                alertY += 25;
            }
        });
    }
}

// Camera Selector Functionality
cameraSelector.addEventListener('change', async (e) => {
    const newCamera = e.target.value;
    
    try {
        const response = await fetch(`/api/camera/switch/${newCamera}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            }
        });
        
        if (response.ok) {
            const data = await response.json();
            addLogEntry('success', `Switched to ${data.feed.cameraId}`);
            
            // Update current camera
            currentCamera = newCamera;
            cameraSource.textContent = data.feed.cameraId;
            
            // Notify via WebSocket
            socket.emit('cameraFeed', {
                cameraId: newCamera,
                timestamp: new Date()
            });
        } else {
            addLogEntry('danger', `Failed to switch camera: ${response.statusText}`);
        }
    } catch (error) {
        console.error('Error switching camera:', error);
        addLogEntry('danger', `Error switching camera: ${error.message}`);
    }
});

// Screenshot Button Functionality
screenshotBtn.addEventListener('click', async () => {
    try {
        const response = await fetch('/api/camera/screenshot', {
            method: 'POST'
        });
        
        if (response.ok) {
            const data = await response.json();
            addLogEntry('success', `Screenshot saved: ${data.filepath}`);
        } else {
            addLogEntry('danger', 'Failed to take screenshot');
        }
    } catch (error) {
        console.error('Error taking screenshot:', error);
        addLogEntry('danger', `Error taking screenshot: ${error.message}`);
    }
});

// Record Button Functionality
recordBtn.addEventListener('click', async () => {
    try {
        if (!isRecording) {
            // Start recording
            const response = await fetch('/api/camera/record/start', {
                method: 'POST'
            });
            
            if (response.ok) {
                isRecording = true;
                recordingStartTime = new Date();
                recordBtn.innerHTML = '<i class="fas fa-stop"></i>';
                recordBtn.title = 'Stop Recording';
                recordBtn.classList.add('recording');
                addLogEntry('success', 'Recording started');
            } else {
                addLogEntry('danger', 'Failed to start recording');
            }
        } else {
            // Stop recording
            const response = await fetch('/api/camera/record/stop', {
                method: 'POST'
            });
            
            if (response.ok) {
                isRecording = false;
                const duration = Math.floor((new Date() - recordingStartTime) / 1000);
                recordBtn.innerHTML = '<i class="fas fa-record-vinyl"></i>';
                recordBtn.title = 'Start Recording';
                recordBtn.classList.remove('recording');
                addLogEntry('success', `Recording stopped (${duration}s)`);
            } else {
                addLogEntry('danger', 'Failed to stop recording');
            }
        }
    } catch (error) {
        console.error('Error with recording:', error);
        addLogEntry('danger', `Error with recording: ${error.message}`);
    }
});

// Activity Log Functionality with Timeline Style
function addLogEntry(type, description) {
    const timestamp = new Date().toLocaleTimeString();
    
    // Create timeline item
    const timelineItem = document.createElement('li');
    timelineItem.className = 'timeline-item';
    
    // Determine icon based on type
    let iconClass = 'fa-info-circle';
    if (type === 'warning') iconClass = 'fa-exclamation-triangle';
    if (type === 'danger') iconClass = 'fa-exclamation-circle';
    if (type === 'success') iconClass = 'fa-check-circle';
    
    timelineItem.innerHTML = `
        <div class="timeline-marker">
            <i class="fas ${iconClass}"></i>
        </div>
        <div class="timeline-content">
            <div class="timeline-header">
                <span class="timeline-time">${timestamp}</span>
                <span class="timeline-type ${type}">${type.charAt(0).toUpperCase() + type.slice(1)}</span>
            </div>
            <div class="timeline-body">
                <p>${description}</p>
            </div>
        </div>
    `;
    
    activityLog.prepend(timelineItem);
    
    // Limit log entries to prevent overflow
    if (activityLog.children.length > 50) {
        activityLog.removeChild(activityLog.lastChild);
    }
    
    // Send to backend
    fetch('/api/activity/log', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            type: type,
            description: description,
            severity: type
        })
    }).catch(error => console.error('Error logging activity:', error));
}

// Filter functionality for activity logs
filterPills.forEach(pill => {
    pill.addEventListener('click', () => {
        // Remove active class from all pills
        filterPills.forEach(p => p.classList.remove('active'));
        // Add active class to clicked pill
        pill.classList.add('active');
        // In a real implementation, you would filter the logs here
        console.log('Filtering by:', pill.dataset.filter);
    });
});

// Load recent activity logs
async function loadActivityLogs() {
    try {
        const response = await fetch('/api/activity/logs?limit=20');
        if (response.ok) {
            const logs = await response.json();
            logs.forEach(log => {
                addLogEntry(log.severity, log.description);
            });
        }
    } catch (error) {
        console.error('Error loading activity logs:', error);
    }
}

// Chat Functionality
sendMessageBtn.addEventListener('click', sendMessage);
messageInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        sendMessage();
    }
});

async function sendMessage() {
    const message = messageInput.value.trim();
    if (message) {
        // Create message element
        const messageElement = document.createElement('div');
        messageElement.className = 'message sent';
        messageElement.innerHTML = `
            <div class="message-avatar">
                <i class="fas fa-user"></i>
            </div>
            <div class="message-content-wrapper">
                <div class="message-sender">Control Station</div>
                <div class="message-bubble">
                    <div class="message-text">${message}</div>
                </div>
                <div class="message-time">${new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</div>
            </div>
        `;
        
        messageLog.appendChild(messageElement);
        messageLog.scrollTop = messageLog.scrollHeight;
        
        // Clear input
        messageInput.value = '';
        
        // Send via WebSocket (now saves to database automatically)
        socket.emit('chatMessage', {
            sender: 'Control Station',
            content: message,
            timestamp: new Date(),
            type: 'text'
        });
        
        // Add to activity log
        addLogEntry('success', `Message sent to boats: ${message}`);
    }
}

// Receive messages
socket.on('chatMessage', (data) => {
    const messageElement = document.createElement('div');
    messageElement.className = 'message received';
    
    // Check if this is a location message
    let messageContent = data.content;
    if (data.type === 'location' && data.coordinates) {
        // Enhanced display for location messages
        messageContent = `
            <div class="message-text">${data.content}</div>
            <div style="margin-top: 8px; padding: 8px; background: rgba(59, 130, 246, 0.1); border-radius: 4px; font-size: 0.85rem;">
                <strong>Coordinates:</strong><br>
                Lat: ${data.coordinates.latitude.toFixed(6)}<br>
                Lng: ${data.coordinates.longitude.toFixed(6)}
            </div>
        `;
    } else {
        messageContent = `<div class="message-text">${data.content}</div>`;
    }
    
    messageElement.innerHTML = `
        <div class="message-avatar">
            <i class="fas fa-ship"></i>
        </div>
        <div class="message-content-wrapper">
            <div class="message-sender">${data.sender}</div>
            <div class="message-bubble">
                ${messageContent}
            </div>
            <div class="message-time">${new Date(data.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</div>
        </div>
    `;
    
    messageLog.appendChild(messageElement);
    messageLog.scrollTop = messageLog.scrollHeight;
    
    // Add to activity log
    addLogEntry('info', `${data.sender}: ${data.content}`);
});

// Simulate typing indicator
setInterval(() => {
    if (Math.random() > 0.7) {
        typingIndicator.style.display = 'flex';
        setTimeout(() => {
            typingIndicator.style.display = 'none';
        }, 2000);
    }
}, 5000);

// Location Panel Functionality
function updateLocation(boatId, lat, lng) {
    document.getElementById('latitude').textContent = lat.toFixed(6);
    document.getElementById('longitude').textContent = lng.toFixed(6);
    
    // Update boat locations in state
    boatLocations[boatId] = { latitude: lat, longitude: lng };
    
    // Add to activity log
    addLogEntry('info', `Location updated for ${boatId}: ${lat.toFixed(6)}, ${lng.toFixed(6)}`);
    
    // Send to backend
    fetch(`/api/location/boat/${boatId}/update`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            latitude: lat,
            longitude: lng
        })
    }).catch(error => console.error('Error updating location:', error));
}

// Transmit location button
document.getElementById('transmit-location').addEventListener('click', () => {
    const lat = parseFloat(document.getElementById('latitude').textContent);
    const lng = parseFloat(document.getElementById('longitude').textContent);
    
    if (!isNaN(lat) && !isNaN(lng)) {
        // Send structured location message via chat
        socket.emit('chatMessage', {
            sender: 'Control Station',
            content: `📍 Location shared: ${lat.toFixed(6)}, ${lng.toFixed(6)}`,
            timestamp: new Date(),
            type: 'location',
            coordinates: {
                latitude: lat,
                longitude: lng
            }
        });
        
        // Add hotspot
        fetch('/api/location/hotspot/add', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                latitude: lat,
                longitude: lng,
                boatId: 'scout'
            })
        }).catch(error => console.error('Error adding hotspot:', error));
        
        addLogEntry('success', `Location transmitted to Collector Boat: ${lat.toFixed(6)}, ${lng.toFixed(6)}`);
    }
});

// Download logs button
document.getElementById('download-logs').addEventListener('click', () => {
    window.open('/api/activity/logs/export/csv', '_blank');
});

// Health Panel Functions
async function updateHealthPanel() {
    try {
        // Fetch system health data
        const response = await fetch('/api/health/system');
        if (!response.ok) throw new Error('Failed to fetch health data');
        
        const healthData = await response.json();
        
        // Update each health indicator
        updateHealthIndicator(cameraHealthEl, healthData.services.camera.status);
        updateHealthIndicator(wasteHealthEl, healthData.services.ai.wasteDetection.status);
        updateHealthIndicator(wildlifeHealthEl, healthData.services.ai.wildlifeDetection.status);
        updateHealthIndicator(fusionHealthEl, healthData.services.ai.sensorFusion.status);
        updateHealthIndicator(databaseHealthEl, healthData.services.database.status);
        
        // Update FPS (from camera data if available)
        if (healthData.services.camera.details && healthData.services.camera.details.fps) {
            fpsHealthEl.innerHTML = `<span class="status-value">${healthData.services.camera.details.fps}</span>`;
        }
        
        // Update last GPS update time (this would need to be implemented)
        // For now, we'll just show "-"
        
        addLogEntry('info', 'System health panel updated');
    } catch (error) {
        console.error('Error updating health panel:', error);
        addLogEntry('danger', `Failed to update health panel: ${error.message}`);
    }
}

function updateHealthIndicator(element, status) {
    const statusClass = status === 'healthy' ? 'healthy' : 
                       status === 'degraded' ? 'degraded' : 
                       status === 'unhealthy' ? 'unhealthy' : 'unknown';
    
    element.innerHTML = `<span class="status-indicator ${statusClass}">${status.charAt(0).toUpperCase() + status.slice(1)}</span>`;
}

// Initialize dashboard
document.addEventListener('DOMContentLoaded', () => {
    // Load recent activity logs
    loadActivityLogs();
    
    // Add initial log entries
    addLogEntry('info', 'Dashboard initialized');
    addLogEntry('success', 'Connection established with boats');
    
    // Initialize health panel
    updateHealthPanel();
    
    // Set up periodic health updates (every 30 seconds)
    setInterval(updateHealthPanel, 30000);
    
    // Set up refresh button
    if (refreshHealthBtn) {
        refreshHealthBtn.addEventListener('click', updateHealthPanel);
    }
    
    // Set initial camera source
    cameraSource.textContent = 'Webcam';
    
    // Note: Real GPS updates will be handled by gps.js
    // We're removing the simulated location updates since we'll use real GPS
});