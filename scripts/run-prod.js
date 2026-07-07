#!/usr/bin/env node

const { spawn } = require('child_process');
const path = require('path');

console.log('🚀 Starting Production Environment...');

// Stop old containers
console.log('🛑 Stopping old containers...');
const stopCommand = 'docker-compose';
const stopArgs = ['down', '-v'];

const stopProcess = spawn(stopCommand, stopArgs, { 
  stdio: 'inherit',
  cwd: path.join(__dirname, '..')
});

stopProcess.on('close', (code) => {
  // Build and start production
  console.log('🔨 Building and starting production...');
  const upCommand = 'docker-compose';
  const upArgs = ['up', '-d', '--build'];

  const upProcess = spawn(upCommand, upArgs, { 
    stdio: 'inherit',
    cwd: path.join(__dirname, '..')
  });

  upProcess.on('close', (code) => {
    if (code === 0) {
      console.log('⏳ Waiting for containers to start...');
      setTimeout(() => {
        console.log('');
        console.log('🎯 Production is ready!');
        console.log('• Application: http://localhost');
        console.log('• Backend API: http://localhost/api');
        console.log('');
        console.log('📋 Commands:');
        console.log('• View logs: docker-compose logs -f');
        console.log('• Stop: docker-compose down');
      }, 45000);
    } else {
      console.error('❌ Failed to start production!');
      process.exit(1);
    }
  });
});
