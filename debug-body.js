import express from 'express';

const app = express();
app.use(express.json());
app.post('/echo', (req, res) => {
  res.json({
    contentType: req.headers['content-type'] ?? null,
    contentLength: req.headers['content-length'] ?? null,
    transferEncoding: req.headers['transfer-encoding'] ?? null,
    body: req.body ?? null,
  });
});

const server = app.listen(0, async () => {
  const response = await fetch(`http://127.0.0.1:${server.address().port}/echo`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ hello: 'world' }),
  });
  console.log('Node', process.version, '| status', response.status);
  console.log(await response.text());
  server.close();
});