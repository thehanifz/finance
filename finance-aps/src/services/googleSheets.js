const { sheets, SHEET_ID } = require('../config/google');

// Helper function to get all rows from a sheet
const getSheetData = async (sheetName) => {
  try {
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId: SHEET_ID,
      range: `${sheetName}!A:Z`,
    });
    
    const rows = response.data.values;
    if (!rows || rows.length === 0) {
      return [];
    }
    
    // Convert to objects using first row as headers
    const headers = rows[0];
    const data = rows.slice(1).map(row => {
      const obj = {};
      headers.forEach((header, index) => {
        obj[header] = row[index] || '';
      });
      return obj;
    });
    
    return data;
  } catch (error) {
    console.error(`Error getting data from ${sheetName}:`, error);
    throw error;
  }
};

// Helper function to append data to a sheet
const appendToSheet = async (sheetName, values) => {
  try {
    const response = await sheets.spreadsheets.values.append({
      spreadsheetId: SHEET_ID,
      range: `${sheetName}!A:A`,
      valueInputOption: 'USER_ENTERED',
      resource: {
        values: [values]
      }
    });
    
    return response;
  } catch (error) {
    console.error(`Error appending to ${sheetName}:`, error);
    throw error;
  }
};

// Helper function to update a specific cell
const updateCell = async (sheetName, rowIndex, colIndex, value) => {
  try {
    const response = await sheets.spreadsheets.values.update({
      spreadsheetId: SHEET_ID,
      range: `${sheetName}!${String.fromCharCode(65 + colIndex)}${rowIndex}`,
      valueInputOption: 'RAW',
      resource: {
        values: [[value]]
      }
    });
    
    return response;
  } catch (error) {
    console.error(`Error updating cell in ${sheetName}:`, error);
    throw error;
  }
};

// Helper function to update multiple cells in a range
const updateRange = async (sheetName, startRow, startCol, values) => {
  try {
    const startColLetter = String.fromCharCode(65 + startCol);
    const endColLetter = String.fromCharCode(65 + startCol + values[0].length - 1);
    const range = `${sheetName}!${startColLetter}${startRow}:${endColLetter}${startRow + values.length - 1}`;
    
    const response = await sheets.spreadsheets.values.update({
      spreadsheetId: SHEET_ID,
      range: range,
      valueInputOption: 'RAW',
      resource: {
        values: values
      }
    });
    
    return response;
  } catch (error) {
    console.error(`Error updating range in ${sheetName}:`, error);
    throw error;
  }
};

module.exports = {
  getSheetData,
  appendToSheet,
  updateCell,
  updateRange
};