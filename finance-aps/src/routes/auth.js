const express = require('express');
const router = express.Router();
const { oauth2Client, validateAdminEmail } = require('../services/auth');
const { google } = require('googleapis');

// Google OAuth login
router.get('/auth/google', (req, res) => {
  const scopes = [
    'https://www.googleapis.com/auth/userinfo.email',
    'https://www.googleapis.com/auth/userinfo.profile'
  ];

  const authUrl = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: scopes,
    prompt: 'consent'
  });

  res.redirect(authUrl);
});

// Google OAuth callback
router.get('/auth/google/callback', async (req, res) => {
  const { code } = req.query;

  if (!code) {
    return res.status(400).json({ error: 'Authorization code not provided' });
  }

  try {
    const { tokens } = await oauth2Client.getToken(code);
    oauth2Client.setCredentials(tokens);

    // Get user info
    const oauth2 = google.oauth2({
      auth: oauth2Client,
      version: 'v2'
    });

    const userInfo = await oauth2.userinfo.get();
    
    // Validate admin email
    if (!validateAdminEmail(userInfo.data.email)) {
      return res.status(403).json({ error: 'Access denied: Admin email required' });
    }

    // Store user in session
    req.session.user = {
      email: userInfo.data.email,
      name: userInfo.data.name,
      picture: userInfo.data.picture
    };

    // Redirect to admin dashboard
    res.redirect('/admin/dashboard');
  } catch (error) {
    console.error('Error during OAuth callback:', error);
    res.status(500).json({ error: 'Authentication failed' });
  }
});

module.exports = router;