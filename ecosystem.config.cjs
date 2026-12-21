module.exports = {
  apps: [
    {
      name: 'tictech-api',
      script: './server/src/server.js',
      cwd: __dirname,
      instances: 1,
      exec_mode: 'fork',
      env_production: {
        NODE_ENV: 'production',
        PORT: 5000,
      },
      max_memory_restart: '512M',
      error_file: './logs/tictech-error.log',
      out_file: './logs/tictech-out.log',
      time: true,
    },
  ],
};
