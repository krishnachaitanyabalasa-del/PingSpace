import zlib from 'node:zlib';

const MIN_COMPRESS_BYTES = 1024;

/**
 * Compresses eligible JSON/text API responses using gzip when supported by the client.
 */
const compressResponses = (req, res, next) => {
  const acceptEncoding = req.headers['accept-encoding'] || '';
  if (!/\bgzip\b/i.test(acceptEncoding)) {
    return next();
  }

  const originalJson = res.json.bind(res);

  res.json = (body) => {
    const serialized = JSON.stringify(body);
    if (!serialized || Buffer.byteLength(serialized, 'utf8') < MIN_COMPRESS_BYTES) {
      return originalJson(body);
    }

    zlib.gzip(Buffer.from(serialized, 'utf8'), (err, compressed) => {
      if (err || res.headersSent) {
        return originalJson(body);
      }

      res.setHeader('Content-Encoding', 'gzip');
      res.setHeader('Vary', 'Accept-Encoding');
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Length', compressed.length);
      return res.send(compressed);
    });

    return res;
  };

  return next();
};

export default compressResponses;
