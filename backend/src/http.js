export function fail(status, message) {
  throw Object.assign(new Error(message), { status, publicMessage: message });
}

export function validate(schema, value) {
  const result = schema.safeParse(value);
  if (!result.success) {
    const first = result.error.issues[0];
    fail(400, `Invalid ${first.path.join('.') || 'request'}. ${first.message}`);
  }
  return result.data;
}

export function errorHandler(error, _req, res, next) {
  if (res.headersSent) return next(error);
  if (error.publicMessage) return res.status(error.status).json({ error: error.publicMessage });
  if (error.code === 11000 || error.name === 'VersionError') {
    return res.status(409).json({ error: 'This record already exists or changed. Reload and try again.' });
  }
  if (error.type === 'entity.too.large' || error.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ error: 'The upload or request is too large.' });
  }
  if (error.type === 'entity.parse.failed' || error.name === 'MulterError') {
    return res.status(400).json({ error: 'Invalid request or upload.' });
  }
  if (error.status === 404) return res.status(404).json({ error: 'Not found.' });
  console.error('API request failed:', error.name, error.code ?? '');
  return res.status(500).json({ error: 'The service could not complete this request. Try again.' });
}
