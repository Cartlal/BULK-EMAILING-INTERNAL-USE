/**
 * Authentication Middleware
 * Protects routes by checking for valid admin session
 */

function requireAuth(req, res, next) {
  if (req.session && req.session.isAuthenticated) {
    return next();
  }

  // Check if it's an API request or page request
  if (req.path.startsWith('/api/')) {
    return res.status(401).json({ error: 'Unauthorized. Please log in.' });
  }

  // Redirect to login page for non-API requests
  return res.redirect('/login');
}

module.exports = { requireAuth };
