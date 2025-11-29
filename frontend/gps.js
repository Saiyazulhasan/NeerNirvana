// gps.js - Geolocation handling for the river cleaning system

class GPSHandler {
    constructor() {
        this.watchId = null;
        this.lastPosition = null;
        this.accuracy = null;
        this.status = 'unknown';
        this.updateInterval = 5000; // 5 seconds
        this.fallbackInterval = 30000; // 30 seconds fallback
    }

    // Start watching GPS position
    startWatching() {
        if (!navigator.geolocation) {
            this.updateStatus('unavailable', 'Geolocation is not supported by this browser.');
            return;
        }

        // Request current position immediately
        this.getCurrentPosition();

        // Watch position updates
        this.watchId = navigator.geolocation.watchPosition(
            (position) => this.onPositionSuccess(position),
            (error) => this.onPositionError(error),
            {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 0
            }
        );

        // Set fallback interval for periodic updates
        this.fallbackTimer = setInterval(() => {
            this.getCurrentPosition();
        }, this.fallbackInterval);
    }

    // Stop watching GPS position
    stopWatching() {
        if (this.watchId !== null) {
            navigator.geolocation.clearWatch(this.watchId);
            this.watchId = null;
        }
        
        if (this.fallbackTimer) {
            clearInterval(this.fallbackTimer);
            this.fallbackTimer = null;
        }
    }

    // Get current position (one-time)
    getCurrentPosition() {
        if (!navigator.geolocation) {
            this.updateStatus('unavailable', 'Geolocation is not supported by this browser.');
            return;
        }

        navigator.geolocation.getCurrentPosition(
            (position) => this.onPositionSuccess(position),
            (error) => this.onPositionError(error),
            {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 0
            }
        );
    }

    // Handle successful position update
    onPositionSuccess(position) {
        this.lastPosition = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            timestamp: position.timestamp
        };
        
        this.accuracy = position.coords.accuracy;
        this.updateStatus('available', `Accuracy: ${this.accuracy.toFixed(2)} meters`);
        
        // Send position to backend
        this.sendPositionToBackend();
        
        // Update UI
        this.updateUI();
    }

    // Handle position error
    onPositionError(error) {
        let errorMessage = '';
        switch (error.code) {
            case error.PERMISSION_DENIED:
                errorMessage = 'User denied the request for Geolocation.';
                break;
            case error.POSITION_UNAVAILABLE:
                errorMessage = 'Location information is unavailable.';
                break;
            case error.TIMEOUT:
                errorMessage = 'The request to get user location timed out.';
                break;
            case error.UNKNOWN_ERROR:
                errorMessage = 'An unknown error occurred.';
                break;
        }
        
        this.updateStatus('error', errorMessage);
        console.error('Geolocation error:', errorMessage);
    }

    // Send position to backend
    async sendPositionToBackend() {
        if (!this.lastPosition) return;

        try {
            const response = await fetch('/api/gps/update', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    lat: this.lastPosition.latitude,
                    lon: this.lastPosition.longitude,
                    timestamp: this.lastPosition.timestamp,
                    accuracy: this.accuracy
                })
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            console.log('GPS position sent to backend successfully');
        } catch (error) {
            console.error('Error sending GPS position to backend:', error);
        }
    }

    // Update GPS status in UI
    updateStatus(status, message) {
        this.status = status;
        
        const statusElement = document.getElementById('gps-status');
        if (statusElement) {
            statusElement.textContent = message;
            statusElement.className = `status-indicator gps ${status}`;
        }
        
        // Update the navigation status indicators
        const navStatusElement = document.getElementById('gps-nav-status');
        if (navStatusElement) {
            const statusTextElement = navStatusElement.querySelector('.status-text');
            const statusDotElement = navStatusElement.querySelector('.status-dot');
            
            if (statusTextElement) {
                statusTextElement.textContent = status === 'available' ? 'GPS Active' : 
                                              status === 'error' ? 'GPS Error' : 
                                              'GPS Initializing...';
            }
            
            if (statusDotElement) {
                statusDotElement.className = 'status-dot ' + 
                                           (status === 'available' ? 'online' : 
                                            status === 'error' ? 'danger' : 
                                            'warning');
            }
        }
        
        // Update the main dashboard status indicators
        const indicators = document.querySelectorAll('.status-indicator.gps');
        indicators.forEach(indicator => {
            indicator.className = `status-indicator gps ${status}`;
            indicator.innerHTML = `
                <i class="fas fa-satellite"></i> 
                <span>${status === 'available' ? 'GPS Active' : status === 'error' ? 'GPS Error' : 'GPS Unknown'}</span>
            `;
        });
    }

    // Update UI with current position
    updateUI() {
        if (!this.lastPosition) return;

        // Update map if available
        if (window.riverMap) {
            window.riverMap.updateBoatPosition(
                this.lastPosition.latitude,
                this.lastPosition.longitude
            );
        }

        // Update last GPS update time
        const lastUpdateElement = document.getElementById('last-gps-update');
        if (lastUpdateElement) {
            const now = new Date();
            lastUpdateElement.textContent = now.toLocaleTimeString();
        }
    }

    // Get current GPS status
    getStatus() {
        return {
            status: this.status,
            position: this.lastPosition,
            accuracy: this.accuracy
        };
    }
}

// Initialize GPS handler when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.gpsHandler = new GPSHandler();
    
    // Start watching GPS when page loads
    window.gpsHandler.startWatching();
    
    // Add event listener for manual GPS update
    const updateGPSButton = document.getElementById('update-gps');
    if (updateGPSButton) {
        updateGPSButton.addEventListener('click', () => {
            window.gpsHandler.getCurrentPosition();
        });
    }
});