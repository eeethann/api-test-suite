/** The API under test. Point API_URL at another environment to run the same suite there. */
module.exports = { BASE_URL: process.env.API_URL ?? 'https://dummyjson.com' };
