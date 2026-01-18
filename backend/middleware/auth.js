const VALID_API_KEYS = ['sk-test-12345', 'sk-dev-67890'];

const authMiddleware = (req, res, next) => {
  const apiKey = req.headers['x-api-key'];

  if (!apiKey) {
    return res.status(401).json({
      error: 'Unauthorized',
      message: 'Missing x-api-key header'
    });
  }

  if (!VALID_API_KEYS.includes(apiKey)) {
    return res.status(401).json({
      error: 'Unauthorized',
      message: 'Invalid API key'
    });
  }

  // If valid, attach user info to request object
  req.user = { apiKey };
  next();
};

export default authMiddleware;