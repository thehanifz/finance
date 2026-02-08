module.exports = {
  apps: [{
    name: 'finance-tracker-app',
    script: './src/server.js',
    instances: 'max',
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'development',
      PORT: 4000
    },
    env_production: {
      NODE_ENV: 'production',
      PORT: 4000
    },
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_file: './logs/combined.log',
    time: true,
    max_restarts: 10,
    restart_delay: 5000,
    watch: false,
    ignore_watch: ['node_modules', 'logs'],
    node_args: '--harmony'
  }]
};