// Jest configuration for Neer Nirvana
module.exports = {
    testEnvironment: 'node',
    testMatch: ['**/test/**/*.test.js'],
    collectCoverageFrom: [
        'backend/**/*.js',
        '!backend/server.js'  // Exclude main server file
    ],
    coverageDirectory: 'coverage',
    verbose: true
};