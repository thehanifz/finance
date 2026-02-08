const jwt = require('jsonwebtoken');
const { google } = require('googleapis');

const CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
const REDIRECT_URI = process.env.GOOGLE_REDIRECT_URI;

const oauth2Client = new google.auth.OAuth2(
  CLIENT_ID,
  CLIENT_SECRET,
  REDIRECT_URI
);

const ADMIN_EMAILS = process.env.ADMIN_EMAILS ? process.env.ADMIN_EMAILS.split(',') : [];

const validateAdminEmail = (email) => {
  return ADMIN_EMAILS.includes(email);
};

const generateToken = (user) => {
  return jwt.sign(user, process.env.JWT_SECRET || 'defaultSecret', { expiresIn: '24h' });
};

const verifyToken = (token) => {
  try {
    return jwt.verify(token, process.env.JWT_SECRET || 'defaultSecret');
  } catch (error) {
    return null;
  }
};

module.exports = {
  oauth2Client,
  validateAdminEmail,
  generateToken,
  verifyToken
};