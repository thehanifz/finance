const { google } = require('googleapis');

// Google Sheets configuration
const SCOPES = ['https://www.googleapis.com/auth/spreadsheets'];
const SHEET_ID = process.env.FINANCE_SHEET_ID;

// Authentication setup using service account key file
const auth = new google.auth.GoogleAuth({
  keyFile: process.env.GOOGLE_APPLICATION_CREDENTIALS,
  scopes: SCOPES
});

const sheets = google.sheets({ version: 'v4', auth });

module.exports = {
  sheets,
  SHEET_ID,
  auth
};