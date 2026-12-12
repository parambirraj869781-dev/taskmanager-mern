// Jest configuration for running backend API tests in a Node.js environment
module.exports = {
  testEnvironment: 'node',
  // Allow extra time on first run while mongodb-memory-server starts up
  testTimeout: 30000,
  verbose: true,
};
