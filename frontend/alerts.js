// alerts.js - Real-time alert system for wildlife and garbage detection

class AlertSystem {
    constructor() {
        this.alerts = [];
        this.maxAlerts = 50;
    }

    // Handle wildlife alert
    handleWildlifeAlert(detectionData) {
        // Create alert object
        const alert = {
            id: Date.now(),
            type: 'wildlife',
            message: `Wildlife detected: ${detectionData.type || 'Unknown species'}`,
            confidence: detectionData.confidence,
            timestamp: new Date(),
            position: detectionData.position || null
        };

        // Add to alerts array
        this.alerts.unshift(alert);
        
        // Limit array size
        if (this.alerts.length > this.maxAlerts) {
            this.alerts.pop();
        }

        // Show UI notification
        this.showWildlifeBanner(alert);
        
        // Add to activity log
        if (typeof addLogEntry === 'function') {
            addLogEntry('warning', alert.message);
        }
        
        // Add marker to map if available
        if (window.riverMap && alert.position) {
            window.riverMap.addWildlifeAlert(
                alert.position.latitude,
                alert.position.longitude
            );
        }
        
        // Send to Collector Boat chat
        this.sendToCollectorBoat(alert);
        
        return alert;
    }

    // Handle garbage hotspot alert
    handleGarbageAlert(detectionData) {
        // Create alert object
        const alert = {
            id: Date.now(),
            type: 'garbage',
            message: `Garbage hotspot detected (${detectionData.count || 'multiple'} items)`,
            confidence: detectionData.confidence,
            timestamp: new Date(),
            position: detectionData.position || null,
            area: detectionData.area || null
        };

        // Add to alerts array
        this.alerts.unshift(alert);
        
        // Limit array size
        if (this.alerts.length > this.maxAlerts) {
            this.alerts.pop();
        }

        // Add to activity log
        if (typeof addLogEntry === 'function') {
            addLogEntry('danger', alert.message);
        }
        
        // Add marker to map if available
        if (window.riverMap && alert.position) {
            window.riverMap.addGarbageHotspot(
                alert.position.latitude,
                alert.position.longitude
            );
        }
        
        // Send to Collector Boat chat
        this.sendToCollectorBoat(alert);
        
        return alert;
    }

    // Show wildlife banner notification
    showWildlifeBanner(alert) {
        // Create banner element
        const banner = document.createElement('div');
        banner.className = 'alert-banner wildlife';
        banner.innerHTML = `
            <i class="fas fa-exclamation-triangle"></i>
            <div>
                <div class="alert-title">Wildlife Alert</div>
                <div class="alert-message">${alert.message}</div>
            </div>
            <button class="close-banner">&times;</button>
        `;
        
        // Add to document
        document.body.appendChild(banner);
        
        // Auto-remove after 10 seconds
        setTimeout(() => {
            if (banner.parentNode) {
                banner.style.animation = 'fadeOut 0.3s ease-out forwards';
                setTimeout(() => {
                    if (banner.parentNode) {
                        banner.parentNode.removeChild(banner);
                    }
                }, 300);
            }
        }, 10000);
        
        // Add close button functionality
        const closeBtn = banner.querySelector('.close-banner');
        closeBtn.addEventListener('click', () => {
            banner.style.animation = 'fadeOut 0.3s ease-out forwards';
            setTimeout(() => {
                if (banner.parentNode) {
                    banner.parentNode.removeChild(banner);
                }
            }, 300);
        });
    }

    // Show garbage banner notification
    showGarbageBanner(alert) {
        // Create banner element
        const banner = document.createElement('div');
        banner.className = 'alert-banner garbage';
        banner.innerHTML = `
            <i class="fas fa-trash-alt"></i>
            <div>
                <div class="alert-title">Garbage Alert</div>
                <div class="alert-message">${alert.message}</div>
            </div>
            <button class="close-banner">&times;</button>
        `;
        
        // Add to document
        document.body.appendChild(banner);
        
        // Auto-remove after 10 seconds
        setTimeout(() => {
            if (banner.parentNode) {
                banner.style.animation = 'fadeOut 0.3s ease-out forwards';
                setTimeout(() => {
                    if (banner.parentNode) {
                        banner.parentNode.removeChild(banner);
                    }
                }, 300);
            }
        }, 10000);
        
        // Add close button functionality
        const closeBtn = banner.querySelector('.close-banner');
        closeBtn.addEventListener('click', () => {
            banner.style.animation = 'fadeOut 0.3s ease-out forwards';
            setTimeout(() => {
                if (banner.parentNode) {
                    banner.parentNode.removeChild(banner);
                }
            }, 300);
        });
    }

    // Show system message banner
    showSystemBanner(message) {
        // Create banner element
        const banner = document.createElement('div');
        banner.className = 'alert-banner system';
        banner.innerHTML = `
            <i class="fas fa-info-circle"></i>
            <div>
                <div class="alert-title">System Message</div>
                <div class="alert-message">${message}</div>
            </div>
            <button class="close-banner">&times;</button>
        `;
        
        // Add to document
        document.body.appendChild(banner);
        
        // Auto-remove after 10 seconds
        setTimeout(() => {
            if (banner.parentNode) {
                banner.style.animation = 'fadeOut 0.3s ease-out forwards';
                setTimeout(() => {
                    if (banner.parentNode) {
                        banner.parentNode.removeChild(banner);
                    }
                }, 300);
            }
        }, 10000);
        
        // Add close button functionality
        const closeBtn = banner.querySelector('.close-banner');
        closeBtn.addEventListener('click', () => {
            banner.style.animation = 'fadeOut 0.3s ease-out forwards';
            setTimeout(() => {
                if (banner.parentNode) {
                    banner.parentNode.removeChild(banner);
                }
            }, 300);
        });
    }

    // Send alert to Collector Boat via chat
    sendToCollectorBoat(alert) {
        // Check if socket is available
        if (typeof socket === 'undefined' || !socket) {
            console.warn('Socket not available for sending alert to Collector Boat');
            return;
        }
        
        // Send message via WebSocket
        socket.emit('chatMessage', {
            sender: 'Scout Boat - Alert System',
            content: alert.message,
            timestamp: alert.timestamp,
            type: 'alert',
            alertType: alert.type
        });
        
        // Also send to backend API
        fetch('/api/alerts/send', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                sender: 'Scout Boat - Alert System',
                content: alert.message,
                timestamp: alert.timestamp,
                type: 'alert',
                alertType: alert.type
            })
        }).catch(error => {
            console.error('Error sending alert to backend:', error);
        });
    }

    // Get recent alerts
    getRecentAlerts(limit = 10) {
        return this.alerts.slice(0, limit);
    }

    // Clear all alerts
    clearAlerts() {
        this.alerts = [];
    }
}

// Initialize alert system when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.alertSystem = new AlertSystem();
    
    // Example of how to trigger alerts (these would be called from AI detection results)
    // window.alertSystem.handleWildlifeAlert({ type: 'Duck', confidence: 0.95, position: { latitude: 40.7128, longitude: -74.0060 } });
    // window.alertSystem.handleGarbageAlert({ count: 5, confidence: 0.87, position: { latitude: 40.7128, longitude: -74.0060 }, area: 15.5 });
});