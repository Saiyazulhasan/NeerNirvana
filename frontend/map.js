// map.js - Leaflet.js implementation for the map panel

class RiverMap {
    constructor() {
        this.map = null;
        this.boatMarker = null;
        this.pathPolyline = null;
        this.hotspotMarkers = [];
        this.wildlifeMarkers = [];
        this.boatPath = [];
        this.initMap();
    }

    initMap() {
        // Initialize the map
        this.map = L.map('map-container').setView([40.7128, -74.0060], 13);
        
        // Add OpenStreetMap tiles
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        }).addTo(this.map);
        
        // Create boat icon with animation
        const boatIcon = L.icon({
            iconUrl: 'https://cdn-icons-png.flaticon.com/512/1087/1087683.png',
            iconSize: [36, 36],
            iconAnchor: [18, 18],
            className: 'boat-marker'
        });
        
        // Create initial boat marker
        this.boatMarker = L.marker([40.7128, -74.0060], { icon: boatIcon }).addTo(this.map);
        
        // Create path polyline
        this.pathPolyline = L.polyline([], { 
            color: '#3b82f6', 
            weight: 4,
            smoothFactor: 1,
            opacity: 0.7
        }).addTo(this.map);
        
        // Auto-center on boat
        this.map.setView([40.7128, -74.0060]);
    }

    updateBoatPosition(lat, lng) {
        // Update boat marker position with animation
        this.boatMarker.setLatLng([lat, lng]);
        
        // Add to path
        this.boatPath.push([lat, lng]);
        this.pathPolyline.setLatLngs(this.boatPath);
        
        // Auto-center on boat with smooth animation
        this.map.panTo([lat, lng], {
            animate: true,
            duration: 0.5
        });
        
        // Update coordinates display
        document.getElementById('latitude').textContent = lat.toFixed(6);
        document.getElementById('longitude').textContent = lng.toFixed(6);
        document.getElementById('path-count').textContent = this.boatPath.length;
        
        // Update last GPS update time
        const now = new Date();
        document.getElementById('last-gps-update').textContent = now.toLocaleTimeString();
    }

    addGarbageHotspot(lat, lng) {
        // Create red circle marker for garbage hotspot
        const hotspot = L.circleMarker([lat, lng], {
            color: '#ef4444',
            fillColor: '#ef4444',
            fillOpacity: 0.6,
            radius: 14,
            className: 'hotspot-marker'
        }).addTo(this.map);
        
        // Add popup with information
        hotspot.bindPopup(`Garbage Hotspot<br>Lat: ${lat.toFixed(6)}<br>Lng: ${lng.toFixed(6)}`, {
            closeButton: false,
            offset: L.point(0, -10),
            className: 'hotspot-popup'
        });
        
        // Add tooltip
        hotspot.bindTooltip('Garbage Hotspot', {
            permanent: false,
            direction: 'top',
            className: 'hotspot-tooltip'
        });
        
        // Store reference for later removal
        this.hotspotMarkers.push({
            marker: hotspot,
            timestamp: Date.now()
        });
        
        // Auto-remove after 5 minutes
        setTimeout(() => {
            this.map.removeLayer(hotspot);
            this.hotspotMarkers = this.hotspotMarkers.filter(h => h.marker !== hotspot);
        }, 300000);
    }

    addWildlifeAlert(lat, lng) {
        // Create yellow triangle marker for wildlife alert
        const triangleIcon = L.divIcon({
            className: 'wildlife-triangle',
            html: '<div style="width: 0; height: 0; border-left: 14px solid transparent; border-right: 14px solid transparent; border-bottom: 28px solid #f59e0b;"></div>',
            iconSize: [28, 28],
            iconAnchor: [14, 14]
        });
        
        const wildlife = L.marker([lat, lng], { icon: triangleIcon }).addTo(this.map);
        
        // Add popup with information
        wildlife.bindPopup(`Wildlife Alert<br>Lat: ${lat.toFixed(6)}<br>Lng: ${lng.toFixed(6)}`, {
            closeButton: false,
            offset: L.point(0, -15),
            className: 'wildlife-popup'
        });
        
        // Add tooltip
        wildlife.bindTooltip('Wildlife Alert', {
            permanent: false,
            direction: 'top',
            className: 'wildlife-tooltip'
        });
        
        // Store reference for later removal
        this.wildlifeMarkers.push({
            marker: wildlife,
            timestamp: Date.now()
        });
        
        // Auto-remove after 5 minutes
        setTimeout(() => {
            this.map.removeLayer(wildlife);
            this.wildlifeMarkers = this.wildlifeMarkers.filter(w => w.marker !== wildlife);
        }, 300000);
    }

    clearStaleMarkers() {
        const now = Date.now();
        const fiveMinutes = 5 * 60 * 1000;
        
        // Remove stale hotspot markers
        this.hotspotMarkers = this.hotspotMarkers.filter(markerObj => {
            if (now - markerObj.timestamp > fiveMinutes) {
                this.map.removeLayer(markerObj.marker);
                return false;
            }
            return true;
        });
        
        // Remove stale wildlife markers
        this.wildlifeMarkers = this.wildlifeMarkers.filter(markerObj => {
            if (now - markerObj.timestamp > fiveMinutes) {
                this.map.removeLayer(markerObj.marker);
                return false;
            }
            return true;
        });
    }
}

// Initialize map when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.riverMap = new RiverMap();
});