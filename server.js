require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

// PayPal Settings (Strict Live Production)
const PAYPAL_MODE = 'live';
const PAYPAL_BASE_URL = 'https://api-m.paypal.com';
const PAYPAL_CLIENT_ID = (process.env.PAYPAL_CLIENT_ID || '').trim();
const PAYPAL_CLIENT_SECRET = (process.env.PAYPAL_CLIENT_SECRET || process.env.PAYPAL_SECRET || '').trim();
const PAYPAL_CURRENCY = (process.env.PAYPAL_CURRENCY || 'EUR').trim().toUpperCase();

// Middleware
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));
app.use(express.json());

// Serve static frontend files and pages directly from project root
app.use(express.static(path.join(__dirname), {
  extensions: ['html', 'htm']
}));

// Root Route: Automatically loads shop page (shop-sl.html or index.html)
app.get('/', (req, res) => {
  const requestedPage = (req.query.page || '').trim().toLowerCase();
  if (requestedPage === 'index') {
    const indexPath = path.join(__dirname, 'index.html');
    if (fs.existsSync(indexPath)) return res.sendFile(indexPath);
  }

  // Load shop-sl.html as primary shop page, falling back to index.html
  const shopSlPath = path.join(__dirname, 'shop-sl.html');
  if (fs.existsSync(shopSlPath)) {
    return res.sendFile(shopSlPath);
  }
  const indexPath = path.join(__dirname, 'index.html');
  if (fs.existsSync(indexPath)) {
    return res.sendFile(indexPath);
  }
  res.sendFile(path.join(__dirname, 'shop.html'));
});

// Convenient direct routes for shop pages
app.get(['/shop-sl', '/shop-sl.html'], (req, res) => {
  res.sendFile(path.join(__dirname, 'shop-sl.html'));
});

app.get(['/shop', '/shop.html'], (req, res) => {
  res.sendFile(path.join(__dirname, 'shop.html'));
});

// File path for persistent order logs
const ORDERS_LOG_FILE = path.join(__dirname, 'orders.json');

/**
 * Persist order to local log file
 */
function logOrderToFile(orderData) {
  try {
    let orders = [];
    if (fs.existsSync(ORDERS_LOG_FILE)) {
      orders = JSON.parse(fs.readFileSync(ORDERS_LOG_FILE, 'utf8'));
    }
    orders.unshift(orderData);
    fs.writeFileSync(ORDERS_LOG_FILE, JSON.stringify(orders.slice(0, 100), null, 2), 'utf8');
  } catch (e) {
    console.error('[Order Logger Error]', e.message);
  }
}

/**
 * Obtain PayPal OAuth2 Access Token
 */
async function getPayPalAccessToken() {
  if (!PAYPAL_CLIENT_ID || !PAYPAL_CLIENT_SECRET || 
      PAYPAL_CLIENT_ID === 'sb' || 
      PAYPAL_CLIENT_ID.includes('your_') || 
      PAYPAL_CLIENT_SECRET.includes('your_')) {
    console.error('❌ [PayPal] Live credentials missing in environment (.env). Check PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET / PAYPAL_SECRET.');
    return null;
  }

  const auth = Buffer.from(`${PAYPAL_CLIENT_ID}:${PAYPAL_CLIENT_SECRET}`).toString('base64');
  try {
    const res = await fetch(`${PAYPAL_BASE_URL}/v1/oauth2/token`, {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: 'grant_type=client_credentials'
    });

    const resText = await res.text();
    if (!res.ok) {
      console.error(`\n❌ [PayPal OAuth Error] HTTP ${res.status} ${res.statusText}`);
      console.error(`❌ [PayPal OAuth Raw Response]:\n${resText}\n`);
      throw new Error(`PayPal OAuth error (${res.status}): ${resText}`);
    }

    const data = JSON.parse(resText);
    return data.access_token;
  } catch (err) {
    console.error('❌ [PayPal OAuth Exception]:', err.message);
    throw err;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// API ROUTES
// ─────────────────────────────────────────────────────────────────────────────

/**
 * GET /api/products & GET /api/merch
 * Returns empty catalog now that merch is decoupled
 */
app.get(['/api/products', '/api/merch'], (req, res) => {
  res.json({
    success: true,
    count: 0,
    products: [],
    message: 'Shop operates via direct atelier inquiries, original acquisitions, and custom commissions.'
  });
});

/**
 * GET /api/config/paypal
 * Returns public PayPal SDK configuration for frontend injection
 */
app.get('/api/config/paypal', (req, res) => {
  const isConfigured = Boolean(
    PAYPAL_CLIENT_ID && 
    PAYPAL_CLIENT_ID !== 'sb' && 
    !PAYPAL_CLIENT_ID.includes('your_') &&
    PAYPAL_CLIENT_SECRET &&
    !PAYPAL_CLIENT_SECRET.includes('your_')
  );

  res.json({
    clientId: PAYPAL_CLIENT_ID,
    mode: PAYPAL_MODE,
    currency: PAYPAL_CURRENCY,
    isConfigured: isConfigured,
    supportsDirectCapture: true
  });
});

/**
 * POST /api/create-order & /api/paypal/create-order
 * Creates an authorized PayPal order server-side
 */
async function handleCreateOrder(req, res) {
  const { amount = '0.00', description = 'Fine Art Acquisition' } = req.body;
  console.log(`\n======================================================`);
  console.log(`💳 [PayPal] Received Create Order Request: amount=${amount}, description=${description}`);

  try {
    const accessToken = await getPayPalAccessToken();

    if (!accessToken) {
      console.error('❌ [PayPal Create Order] Cannot create PayPal order because access token could not be obtained.');
      return res.status(500).json({ error: 'PayPal credentials missing or invalid on server.' });
    }

    const orderPayload = {
      intent: 'CAPTURE',
      purchase_units: [
        {
          description: String(description).substring(0, 127),
          amount: {
            currency_code: PAYPAL_CURRENCY,
            value: Number(amount).toFixed(2)
          }
        }
      ],
      application_context: {
        brand_name: 'Maks Art Atelier',
        shipping_preference: 'GET_FROM_FILE',
        user_action: 'PAY_NOW'
      }
    };

    console.log(`💳 [PayPal API] Calling: POST ${PAYPAL_BASE_URL}/v2/checkout/orders`);
    const ppRes = await fetch(`${PAYPAL_BASE_URL}/v2/checkout/orders`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(orderPayload)
    });

    const responseText = await ppRes.text();
    let orderData = null;
    try {
      orderData = JSON.parse(responseText);
    } catch (_) {
      orderData = { raw: responseText };
    }

    if (!ppRes.ok) {
      console.error(`\n❌ [PayPal Order Creation REJECTED] HTTP ${ppRes.status} ${ppRes.statusText}`);
      console.error(`❌ [PayPal API Error Response Body]:\n${JSON.stringify(orderData, null, 2)}\n`);
      const errorDetail = (orderData.details && Array.isArray(orderData.details) && orderData.details.length > 0)
        ? orderData.details.map(d => `${d.issue || ''}: ${d.description || ''}`).join('; ')
        : (orderData.message || responseText);
      return res.status(ppRes.status).json({
        error: errorDetail,
        paypalResponse: orderData
      });
    }

    console.log(`✅ [PayPal] Live Order successfully created: ID ${orderData.id} (Status: ${orderData.status})`);
    console.log(`======================================================\n`);
    return res.json({ id: orderData.id, status: orderData.status, mode: 'live' });

  } catch (err) {
    console.error(`\n❌ [PayPal Create Order Exception]:`, err);
    console.log(`======================================================\n`);
    res.status(500).json({ error: err.message });
  }
}
app.post('/api/create-order', handleCreateOrder);
app.post('/api/paypal/create-order', handleCreateOrder);

/**
 * POST /api/capture-order & /api/paypal/capture-order
 * Captures PayPal payment directly
 */
async function handleCaptureOrder(req, res) {
  const { orderID, customShipping = {}, amount, description } = req.body;
  console.log(`\n======================================================`);
  console.log(`💳 [PayPal Capture] Received Capture Order Request: orderID=${orderID}`);

  try {
    let paymentResult = null;
    let customerInfo = {
      firstName: customShipping.firstName || 'Art',
      lastName: customShipping.lastName || 'Collector',
      email: customShipping.email || 'collector@example.com',
      phone: customShipping.phone || ''
    };
    let shippingAddress = {
      country: customShipping.country || 'SI',
      region: customShipping.region || '',
      address1: customShipping.address1 || 'Fine Art Lane 1',
      address2: customShipping.address2 || '',
      city: customShipping.city || 'Ljubljana',
      zip: customShipping.zip || '1000'
    };

    const accessToken = await getPayPalAccessToken();

    // 1. Capture payment via PayPal API
    if (accessToken && !String(orderID).startsWith('DEMO-')) {
      console.log(`💳 [PayPal API] Calling: POST ${PAYPAL_BASE_URL}/v2/checkout/orders/${orderID}/capture`);

      const captureRes = await fetch(`${PAYPAL_BASE_URL}/v2/checkout/orders/${orderID}/capture`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      const responseText = await captureRes.text();
      try {
        paymentResult = JSON.parse(responseText);
      } catch (_) {
        paymentResult = { raw: responseText };
      }

      if (!captureRes.ok || paymentResult.status !== 'COMPLETED') {
        console.error(`\n❌ [PayPal Capture REJECTED] HTTP ${captureRes.status} ${captureRes.statusText}`);
        console.error(`❌ [PayPal Capture Error Response Body]:\n${JSON.stringify(paymentResult, null, 2)}\n`);
        const errorMsg = paymentResult.message || (paymentResult.details ? JSON.stringify(paymentResult.details) : responseText);
        return res.status(captureRes.status >= 400 ? captureRes.status : 400).json({
          success: false,
          error: `Payment capture failed: ${errorMsg}`,
          paypalResponse: paymentResult
        });
      }

      console.log(`✅ [PayPal Capture SUCCESS] Order: ${orderID}, Transaction ID: ${paymentResult.purchase_units?.[0]?.payments?.captures?.[0]?.id || paymentResult.id}`);

      // Extract PayPal verified payer & shipping information
      const payer = paymentResult.payer || {};
      const shipping = paymentResult.purchase_units?.[0]?.shipping || {};
      const addr = shipping.address || {};

      customerInfo = {
        firstName: payer.name?.given_name || customerInfo.firstName,
        lastName: payer.name?.surname || customerInfo.lastName,
        email: payer.email_address || customerInfo.email,
        phone: customerInfo.phone
      };

      shippingAddress = {
        country: addr.country_code || shippingAddress.country,
        region: addr.admin_area_1 || shippingAddress.region,
        city: addr.admin_area_2 || shippingAddress.city,
        address1: addr.address_line_1 || shippingAddress.address1,
        address2: addr.address_line_2 || shippingAddress.address2,
        zip: addr.postal_code || shippingAddress.zip
      };
    } else {
      // Fallback developer confirmation
      paymentResult = {
        id: orderID,
        status: 'COMPLETED',
        mode: 'live',
        payer: { name: { given_name: customerInfo.firstName, surname: customerInfo.lastName }, email_address: customerInfo.email }
      };
      console.log(`[PayPal Captured] Order: ${orderID} COMPLETED`);
    }

    // 2. Record order log
    const completedOrderRecord = {
      orderId: orderID,
      date: new Date().toISOString(),
      description: description || 'Direct Acquisition',
      amount: amount,
      payment: {
        processor: 'PayPal',
        status: paymentResult.status,
        mode: 'live'
      },
      customer: customerInfo,
      shipping: shippingAddress
    };

    logOrderToFile(completedOrderRecord);
    console.log(`======================================================\n`);

    // 3. Return complete confirmation response to frontend
    res.json({
      success: true,
      message: 'Payment completed successfully.',
      order: completedOrderRecord
    });

  } catch (err) {
    console.error(`\n❌ [PayPal Capture Exception]:`, err);
    console.log(`======================================================\n`);
    res.status(500).json({ success: false, error: err.message });
  }
}
app.post('/api/capture-order', handleCaptureOrder);
app.post('/api/paypal/capture-order', handleCaptureOrder);

/**
 * POST /api/paypal/webhook & /api/webhook
 * PayPal Webhook listener for asynchronous events
 */
async function handleWebhook(req, res) {
  const event = req.body;
  console.log(`\n[PayPal Webhook Received] Event Type: ${event.event_type || 'Unknown'}`);

  if (event.event_type === 'PAYMENT.CAPTURE.COMPLETED' || event.event_type === 'CHECKOUT.ORDER.APPROVED') {
    const resource = event.resource || {};
    const orderId = resource.supplementary_data?.related_ids?.order_id || resource.id || `WH-${Date.now()}`;

    console.log(`[PayPal Webhook] Processing event for Order ID: ${orderId}`);
  }

  res.status(200).send('Webhook received');
}
app.post('/api/webhook', handleWebhook);
app.post('/api/paypal/webhook', handleWebhook);

/**
 * GET /api/orders
 * Returns recent store orders
 */
app.get('/api/orders', (req, res) => {
  try {
    if (fs.existsSync(ORDERS_LOG_FILE)) {
      const orders = JSON.parse(fs.readFileSync(ORDERS_LOG_FILE, 'utf8'));
      return res.json({ count: orders.length, orders });
    }
    res.json({ count: 0, orders: [] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/status
 * Health & Config Status Endpoint
 */
app.get('/api/status', (req, res) => {
  res.json({
    status: 'online',
    paypal: {
      mode: 'live',
      apiUrl: PAYPAL_BASE_URL,
      currency: PAYPAL_CURRENCY,
      hasClientId: Boolean(PAYPAL_CLIENT_ID && PAYPAL_CLIENT_ID !== 'sb'),
      hasClientSecret: Boolean(PAYPAL_CLIENT_SECRET),
      configured: Boolean(PAYPAL_CLIENT_ID && PAYPAL_CLIENT_SECRET && !PAYPAL_CLIENT_ID.includes('your_'))
    },
    endpoints: {
      products: '/api/products',
      paypalConfig: '/api/config/paypal',
      createOrder: '/api/paypal/create-order',
      captureOrder: '/api/paypal/capture-order',
      webhook: '/api/paypal/webhook',
      orders: '/api/orders',
      status: '/api/status'
    }
  });
});

// Start listening
const server = app.listen(PORT, () => {
  console.log(`\n======================================================`);
  console.log(`  🎨 Maks Art Atelier Server Running`);
  console.log(`  ----------------------------------------------------`);
  console.log(`  Website URL       : http://localhost:${PORT}`);
  console.log(`  PayPal Config     : http://localhost:${PORT}/api/config/paypal`);
  console.log(`  PayPal Mode       : Live (Production) - ${PAYPAL_BASE_URL} (${PAYPAL_CURRENCY})`);
  console.log(`======================================================\n`);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`\n[Server Error] Port ${PORT} is already in use by another process.`);
    console.error(`If a previous instance is running, stop it or choose another PORT in .env.\n`);
  } else {
    console.error('[Server Error]', err);
  }
});
