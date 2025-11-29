# Deployment Guide for Neer Nirvana

This guide explains how to deploy the Neer Nirvana river cleaning system in production.

## Prerequisites

### System Requirements
- Ubuntu 20.04 LTS or newer (recommended)
- At least 4GB RAM
- At least 2 CPU cores
- 20GB free disk space
- Internet connection

### Software Requirements
- Node.js v16.x or newer
- MongoDB v4.4 or newer
- Python 3.8 or newer (for AI modules)
- Docker (optional, for containerized deployment)
- Nginx (for reverse proxy, optional)

## Installation Steps

### 1. Install System Dependencies

```bash
# Update system packages
sudo apt update && sudo apt upgrade -y

# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_16.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install MongoDB
wget -qO - https://www.mongodb.org/static/pgp/server-4.4.asc | sudo apt-key add -
echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu focal/mongodb-org/4.4 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-4.4.list
sudo apt update
sudo apt install -y mongodb-org

# Start MongoDB
sudo systemctl start mongod
sudo systemctl enable mongod
```

### 2. Deploy the Application

```bash
# Clone the repository
git clone <repository-url> neer-nirvana
cd neer-nirvana

# Install backend dependencies
npm install

# Install AI module dependencies
cd ai_modules
pip install -r requirements.txt
cd ..
```

### 3. Configure Environment Variables

Create a `.env` file in the project root:

```env
# MongoDB connection
MONGODB_URI=mongodb://localhost:27017/neer_nirvana

# Server configuration
PORT=3000

# AI module settings
AI_MODEL_PATH=/path/to/models/
```

### 4. Set Up Database Indexes

Connect to MongoDB and create the required indexes:

```javascript
use neer_nirvana

// activity_logs indexes
db.activity_logs.createIndex({ "timestamp": -1 })
db.activity_logs.createIndex({ "type": 1 })
db.activity_logs.createIndex({ "severity": 1 })

// chat_messages indexes
db.chat_messages.createIndex({ "timestamp": 1 })
db.chat_messages.createIndex({ "sender": 1 })

// boat_locations indexes
db.boat_locations.createIndex({ "boatId": 1 })
db.boat_locations.createIndex({ "timestamp": -1 })

// camera_feeds indexes
db.camera_feeds.createIndex({ "cameraId": 1 })

// garbage_hotspots indexes
db.garbage_hotspots.createIndex({ "boatId": 1 })
db.garbage_hotspots.createIndex({ "timestamp": -1 })
db.garbage_hotspots.createIndex({ "location": "2dsphere" })
```

### 5. Build and Start Services

#### Option A: Direct Deployment

```bash
# Start the backend server
npm start

# Or for development
npm run dev
```

#### Option B: Using PM2 (Recommended for Production)

```bash
# Install PM2 globally
npm install -g pm2

# Start the application
pm2 start backend/server.js --name neer-nirvana

# Set PM2 to start on boot
pm2 startup
pm2 save
```

#### Option C: Docker Deployment

Create a `docker-compose.yml` file:

```yaml
version: '3.8'

services:
  mongodb:
    image: mongo:4.4
    container_name: neer_nirvana_mongodb
    ports:
      - "27017:27017"
    volumes:
      - mongodb_data:/data/db
    restart: unless-stopped

  backend:
    build: .
    container_name: neer_nirvana_backend
    ports:
      - "3000:3000"
    depends_on:
      - mongodb
    environment:
      - MONGODB_URI=mongodb://mongodb:27017/neer_nirvana
    restart: unless-stopped

volumes:
  mongodb_data:
```

Then run:

```bash
docker-compose up -d
```

### 6. Set Up Reverse Proxy (Optional but Recommended)

Install and configure Nginx:

```bash
sudo apt install nginx -y
```

Create `/etc/nginx/sites-available/neer-nirvana`:

```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

Enable the site:

```bash
sudo ln -s /etc/nginx/sites-available/neer-nirvana /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### 7. Set Up SSL (Optional but Recommended)

Using Let's Encrypt:

```bash
sudo apt install certbot python3-certbot-nginx -y
sudo certbot --nginx -d your-domain.com
```

## AI Module Deployment

The AI modules can be deployed as separate services:

### 1. Install Python Dependencies

```bash
cd ai_modules
pip install -r requirements.txt
```

### 2. Run AI Services

Each AI module can be run as a Flask service:

```bash
# Waste detection service
python waste_detection_service.py

# Wildlife detection service
python wildlife_detection_service.py

# Sensor fusion service
python sensor_fusion_service.py
```

### 3. Integrate with Backend

Update the backend API endpoints to call the AI services via HTTP requests.

## Monitoring and Maintenance

### Log Management

Set up log rotation:

```bash
# Create logrotate configuration
sudo nano /etc/logrotate.d/neer-nirvana

# Add:
/var/log/neer-nirvana/*.log {
    daily
    missingok
    rotate 52
    compress
    delaycompress
    notifempty
    create 644 root root
}
```

### Backup Strategy

Set up automated backups:

```bash
# Create backup script
nano /opt/backup_neer_nirvana.sh

# Add:
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
mongodump --db neer_nirvana --out /backup/neer_nirvana_$DATE
find /backup/neer_nirvana_* -mtime +7 -exec rm -rf {} \;

# Make executable
chmod +x /opt/backup_neer_nirvana.sh

# Schedule with cron
crontab -e
# Add: 0 2 * * * /opt/backup_neer_nirvana.sh
```

## Security Considerations

1. Use strong passwords for all services
2. Enable firewall (ufw) and only allow necessary ports
3. Keep all software updated
4. Use HTTPS in production
5. Regularly review access logs
6. Implement rate limiting for API endpoints

## Scaling Considerations

For larger deployments:

1. Use MongoDB replica sets for high availability
2. Deploy backend services behind a load balancer
3. Use Redis for session storage and caching
4. Separate AI modules to dedicated GPU servers
5. Implement microservices architecture for better scalability

## Troubleshooting

### Common Issues

1. **MongoDB connection failed**: Check if MongoDB is running and accessible
2. **Port already in use**: Check if another instance is running
3. **Permission denied**: Ensure proper file permissions
4. **AI module dependencies missing**: Install required Python packages

### Logs Location

- Application logs: `/var/log/neer-nirvana/`
- MongoDB logs: `/var/log/mongodb/`
- Nginx logs: `/var/log/nginx/`

## Support

For issues or questions, please:
1. Check the logs for error messages
2. Review this deployment guide
3. Open an issue on the GitHub repository
4. Contact the development team