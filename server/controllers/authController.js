/**
 * Auth Controller - Handle admin login/logout
 */

/**
 * POST /api/auth/login
 */
function login(req, res) {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  const adminUser = process.env.ADMIN_USER || 'admin';
  const adminPass = process.env.ADMIN_PASS || 'admin123';

  if (username === adminUser && password === adminPass) {
    req.session.isAuthenticated = true;
    req.session.username = username;
    return res.json({ success: true, message: 'Login successful' });
  }

  return res.status(401).json({ error: 'Invalid credentials' });
}

/**
 * POST /api/auth/logout
 */
function logout(req, res) {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ error: 'Failed to logout' });
    }
    res.json({ success: true, message: 'Logged out successfully' });
  });
}

/**
 * GET /api/auth/status
 */
function status(req, res) {
  if (req.session && req.session.isAuthenticated) {
    return res.json({
      authenticated: true,
      username: req.session.username,
    });
  }
  return res.json({ authenticated: false });
}

module.exports = { login, logout, status };
