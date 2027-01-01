/** An error whose message is safe to show to the user, with its HTTP status code. */
export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function notFound(req, res) {
  res.status(404).json({ message: 'Not found.' });
}

// Every error ends up here and is answered as { "message": "..." }.
// Express recognises error handlers by their four parameters.
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  if (err instanceof ApiError) return res.status(err.status).json({ message: err.message });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ message: 'The request is not valid JSON.' });
  if (err.type === 'entity.too.large') return res.status(413).json({ message: 'The request is too large.' });
  console.error(err); // details stay in the server log
  return res.status(500).json({ message: 'Server error. Please try again.' });
}
