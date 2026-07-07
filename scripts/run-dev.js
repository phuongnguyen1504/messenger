#!/usr/bin/env node

const { spawn } = require('child_process');
const path = require('path');

console.log('🚀 Starting Development Environment...');

// Stop old containers
console.log('🛑 Stopping old containers...');
const stopCommand = 'docker-compose';
const stopArgs = ['-f', 'docker-compose.dev.yml', 'down', '-v'];

const stopProcess = spawn(stopCommand, stopArgs, { 
  stdio: 'inherit',
  cwd: path.join(__dirname, '..')
});

stopProcess.on('close', (code) => {
  // Build and start development
  console.log('🔨 Building and starting development...');
  const upCommand = 'docker-compose';
  const upArgs = ['-f', 'docker-compose.dev.yml', 'up', '-d', '--build'];

  const upProcess = spawn(upCommand, upArgs, { 
    stdio: 'inherit',
    cwd: path.join(__dirname, '..')
  });

  upProcess.on('close', (code) => {
    if (code === 0) {
      console.log('⏳ Waiting for containers to start...');
      setTimeout(() => {
        console.log('');
        console.log('🎯 Development is ready!');
        console.log('• Frontend: http://localhost:3000');
        console.log('• Backend: http://localhost:5000');
        console.log('');
        console.log('📋 Commands:');
        console.log('• View logs: docker-compose -f docker-compose.dev.yml logs -f');
        console.log('• Stop: docker-compose -f docker-compose.dev.yml down');
      }, 30000);
    } else {
      console.error('❌ Failed to start development!');
      process.exit(1);
    }
  });
});
