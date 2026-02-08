const requireAdmin = (req, res, next) => {
  if (!req.session.user || !req.session.user.email) {
    return res.status(401).json({ error: 'Unauthorized: Please log in' });
  }
  
  // Validate admin email
  const adminEmails = process.env.ADMIN_EMAILS ? process.env.ADMIN_EMAILS.split(',') : [];
  if (!adminEmails.includes(req.session.user.email)) {
    return res.status(403).json({ error: 'Forbidden: Admin access required' });
  }
  
  next();
};

module.exports = requireAdmin;