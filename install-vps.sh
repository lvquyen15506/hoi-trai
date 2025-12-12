#!/bin/bash
# Auto install script for Ubuntu/Debian VPS

echo "🚀 Starting installation..."

# Update system
echo "📦 Updating system packages..."
sudo apt-get update
sudo apt-get upgrade -y

# Install Node.js 20.x LTS
echo "📦 Installing Node.js 20.x LTS..."
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install MongoDB 8.0 (latest stable)
echo "📦 Installing MongoDB 8.0..."
wget -qO - https://www.mongodb.org/static/pgp/server-8.0.asc | sudo apt-key add -
echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu jammy/mongodb-org/8.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-8.0.list
sudo apt-get update
sudo apt-get install -y mongodb-org

# Start and enable MongoDB
sudo systemctl start mongod
sudo systemctl enable mongod

# Install PM2
echo "📦 Installing PM2..."
sudo npm install -g pm2

# Install Nginx (optional)
echo "📦 Installing Nginx..."
sudo apt-get install -y nginx
sudo systemctl start nginx
sudo systemctl enable nginx

# Install Git
echo "📦 Installing Git..."
sudo apt-get install -y git

# Install build tools
echo "📦 Installing build tools..."
sudo apt-get install -y build-essential

echo "✅ Installation complete!"
echo ""
echo "Next steps:"
echo "1. Clone your repository: git clone <your-repo-url>"
echo "2. cd into project folder"
echo "3. Run: npm install"
echo "4. Copy .env.example to .env and configure"
echo "5. Run: npm run seed (first time only)"
echo "6. Start app: pm2 start src/server.js --name hoitrai"
