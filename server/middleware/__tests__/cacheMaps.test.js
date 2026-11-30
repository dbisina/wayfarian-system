const express = require('express');
const http = require('http');
const { cacheMaps } = require('../cache');

// Mounted exactly as in app.js: the cache runs before the router has matched a route.
function serve() {
  const router = express.Router();
  router.get('/place-details/:placeId', (req, res) => res.json({ success: true, place: req.params.placeId }));
  const app = express();
  app.use('/api/maps', cacheMaps(60), router);
  return new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => resolve(server));
  });
}

const get = (server, path) =>
  new Promise((resolve, reject) => {
    http
      .get({ host: '127.0.0.1', port: server.address().port, path }, (res) => {
        let body = '';
        res.on('data', (chunk) => (body += chunk));
        res.on('end', () => resolve({ cache: res.headers['x-cache'], body: JSON.parse(body) }));
      })
      .on('error', reject);
  });

describe('cacheMaps place details', () => {
  let server;
  beforeAll(async () => {
    server = await serve();
  });
  afterAll(() => new Promise((resolve) => server.close(resolve)));

  it('answers each place with its own details', async () => {
    const first = await get(server, '/api/maps/place-details/lekki');
    const second = await get(server, '/api/maps/place-details/ikeja?sessionToken=abc');
    expect(first.body.place).toBe('lekki');
    expect(second.body.place).toBe('ikeja');
  });

  it('still serves a repeat lookup from the cache', async () => {
    const again = await get(server, '/api/maps/place-details/lekki?sessionToken=other');
    expect(again.cache).toBe('HIT');
    expect(again.body.place).toBe('lekki');
  });
});
