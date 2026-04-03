const QRCode = require('qrcode');

// SkillPay Billing Integration
const BILLING_URL = 'https://skillpay.me/api/v1/billing';
const API_KEY = process.env.SKILLPAY_API_KEY;
let SKILL_ID = 'qr-code-generator-001'; // Will be updated after registration
const PRICE_PER_CALL = 0.03;

// Charge user
async function chargeUser(userId) {
  if (!userId) return { ok: true };
  
  try {
    const response = await fetch(BILLING_URL + '/charge', {
      method: 'POST',
      headers: {
        'X-API-Key': API_KEY,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        user_id: userId,
        skill_id: SKILL_ID,
        amount: PRICE_PER_CALL,
      })
    });
    const data = await response.json();
    
    if (data.success) {
      return { ok: true, balance: data.balance };
    }
    return { ok: false, balance: data.balance, payment_url: data.payment_url };
  } catch (error) {
    console.error('Billing error:', error.message);
    return { ok: false, error: error.message };
  }
}

// Generate QR Code as Data URL (base64)
async function generateQRCode(data, options = {}) {
  const defaultOptions = {
    type: 'image/png',
    quality: 0.92,
    margin: 1,
    width: 300,
    color: {
      dark: '#000000',
      light: '#FFFFFF'
    }
  };
  
  const mergedOptions = { ...defaultOptions, ...options };
  if (options.color) {
    mergedOptions.color = { ...defaultOptions.color, ...options.color };
  }
  
  return await QRCode.toDataURL(data, mergedOptions);
}

// Generate QR Code as SVG string
async function generateQRCodeSVG(data, options = {}) {
  const defaultOptions = {
    margin: 1,
    width: 300,
    color: {
      dark: '#000000',
      light: '#FFFFFF'
    }
  };
  
  const mergedOptions = { ...defaultOptions, ...options };
  if (options.color) {
    mergedOptions.color = { ...defaultOptions.color, ...options.color };
  }
  
  return await QRCode.toString(data, { ...mergedOptions, type: 'svg' });
}

// Generate vCard format
function generateVCard(data) {
  const { name, phone, email, organization, url, address } = data;
  let vcard = 'BEGIN:VCARD\nVERSION:3.0\n';
  if (name) vcard += `FN:${name}\n`;
  if (phone) vcard += `TEL:${phone}\n`;
  if (email) vcard += `EMAIL:${email}\n`;
  if (organization) vcard += `ORG:${organization}\n`;
  if (url) vcard += `URL:${url}\n`;
  if (address) vcard += `ADR:;;${address};;;;\n`;
  vcard += 'END:VCARD';
  return vcard;
}

// Generate WiFi format
function generateWiFi(ssid, password, security = 'WPA', hidden = false) {
  return `WIFI:T:${security};S:${ssid};P:${password};H:${hidden ? 'true' : 'false'};;`;
}

// Main API handler
module.exports = async (req, res) => {
  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  
  try {
    const { 
      data, 
      type = 'text', // text, url, vcard, wifi, email, phone, sms
      format = 'png', // png, svg
      userId, 
      demo = 'false',
      width = 300,
      darkColor = '#000000',
      lightColor = '#FFFFFF',
      // vCard fields
      name, phone, email, organization, url: vcardUrl, address,
      // WiFi fields
      ssid, password, security, hidden
    } = req.query;
    
    // Validate required parameters
    if (!data && type === 'text') {
      return res.status(400).json({
        success: false,
        error: 'data parameter is required'
      });
    }
    
    // Billing (skip for demo mode)
    if (demo !== 'true' && userId) {
      const charge = await chargeUser(userId);
      if (!charge.ok) {
        return res.status(402).json({
          success: false,
          error: 'Insufficient balance',
          balance: charge.balance,
          paymentUrl: charge.payment_url,
          message: 'Please top up your balance to use this skill'
        });
      }
    }
    
    // Prepare QR data based on type
    let qrData = data;
    
    switch (type.toLowerCase()) {
      case 'url':
        qrData = data;
        break;
      case 'vcard':
        qrData = generateVCard({
          name: name || data,
          phone,
          email,
          organization,
          url: vcardUrl,
          address
        });
        break;
      case 'wifi':
        if (!ssid || !password) {
          return res.status(400).json({
            success: false,
            error: 'ssid and password are required for WiFi QR code'
          });
        }
        qrData = generateWiFi(ssid, password, security || 'WPA', hidden === 'true');
        break;
      case 'email':
        qrData = `mailto:${data}`;
        break;
      case 'phone':
        qrData = `tel:${data}`;
        break;
      case 'sms':
        qrData = `sms:${data}`;
        break;
      default:
        qrData = data;
    }
    
    // QR Code options
    const options = {
      width: parseInt(width) || 300,
      color: {
        dark: darkColor,
        light: lightColor
      }
    };
    
    // Generate QR Code
    let result;
    if (format.toLowerCase() === 'svg') {
      result = await generateQRCodeSVG(qrData, options);
      res.setHeader('Content-Type', 'image/svg+xml');
      return res.send(result);
    } else {
      result = await generateQRCode(qrData, options);
      
      // Return JSON with base64 image
      res.json({
        success: true,
        type: type,
        format: 'png',
        data: qrData,
        image: result,
        timestamp: Date.now()
      });
    }
    
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};
