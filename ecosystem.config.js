module.exports = {
  apps: [
    {
      name: "when2meet",
      cwd: "/home/ubuntu/MSUwhen",  // Parent directory
      script: "backend/server.js",   // Direct path to server.js
      env: {
        NODE_ENV: "production",
        PORT: 4000,
        HOST: "meet.msuit.ca",
        API_URL: "https://meet.msuit.ca",
        MONGODB_URI: "mongodb://localhost:27017/when2meet"
      },
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: "1G"
    }
  ]
}
