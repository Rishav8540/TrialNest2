const router      = require('express').Router();
const protect     = require('../middleware/auth');
const Product     = require('../models/Product');
const ChatbotSlot = require('../models/ChatbotSlot');
const Notif       = require('../models/Notif');
const Conversation= require('../models/Conversation');

// ─── Smart rule-based chatbot reply ─────────────────────────────────────────
function generateBotReply(message, product, sellerName) {
  const msg  = message.toLowerCase().trim();
  const name = product?.name     || 'this product';
  const price= product?.price    ? `₹${Number(product.price).toLocaleString('en-IN')}` : 'the listed price';
  const desc = product?.description || '';
  const cond = product?.condition   || 'New';
  const dur  = product?.trialDuration || '1 hour';
  const cat  = product?.category    || '';
  const stock= product?.inStock ? 'Yes, it is currently in stock.' : 'It is currently out of stock — please check back soon.';

  // Price / cost
  if (/price|cost|how much|rate|₹|rs\.?|rupee/i.test(msg))
    return `The price of **${name}** is **${price}**. This is the final selling price. Would you like to book a home trial before purchasing? 😊`;

  // Stock / availability
  if (/stock|available|availability|in stock|out of stock/i.test(msg))
    return `${stock} ${product?.inStock ? `Stock available: ${product.stockCount || 'limited'} units.` : ''} You can book a trial to experience it first!`;

  // Condition
  if (/condition|new|used|old|refurbished|second hand/i.test(msg))
    return `The condition of **${name}** is **${cond}**. ${cond === 'New' ? 'It is brand new, never used!' : `It is in ${cond} condition — all details are verified by the seller.`}`;

  // Trial / demo
  if (/trial|demo|try|test|home trial|store visit/i.test(msg))
    return `Great news! 🎉 **${name}** supports a **${dur} trial**. You can choose:\n\n🏠 **Home Trial** — we deliver it to your door\n🏪 **Store Visit** — visit the seller's location\n\nGo to the Shop page and click **"Book Trial"** to schedule!`;

  // Delivery
  if (/deliver|shipping|dispatch|send|courier|days/i.test(msg))
    return `${sellerName} handles delivery directly. For home trials, the product is delivered to your address on your chosen date. For purchases, delivery is arranged after your trial. You can ask ${sellerName} about exact delivery timelines when they come online.`;

  // Warranty / guarantee
  if (/warrant|guarantee|return|refund|replacement/i.test(msg))
    return `Warranty and return details depend on the seller's policy. I recommend booking a trial first to verify the product condition. You can also leave a note for **${sellerName}** and they will confirm warranty details when they are back online. 📝`;

  // Payment
  if (/pay|payment|upi|gpay|phonepe|paytm|cod|cash/i.test(msg))
    return `**${sellerName}** accepts UPI, GPay, PhonePe, Paytm, and bank transfer. Payment details are shown at checkout after you add the product to cart. You pay directly to the seller — no platform fees! 💳`;

  // Category / type
  if (/categor|type|brand|model|specification|spec|feature/i.test(msg))
    return `**${name}** is listed under the **${cat}** category. ${desc ? `Here's what the seller says: "${desc.substring(0, 120)}${desc.length > 120 ? '…' : ''}"` : ''}\n\nFor detailed specifications, you can leave a note for ${sellerName} — they'll reply when back online!`;

  // Discount / offer / negotiate
  if (/discount|offer|deal|negotiate|bargain|less|reduce/i.test(msg))
    return `I can't confirm discounts on behalf of ${sellerName}, but you can leave a note and they'll respond when available! Many sellers are open to offers for serious buyers. 🤝`;

  // Seller / contact
  if (/seller|contact|call|phone|number|reach|when.*online|available/i.test(msg))
    return `**${sellerName}** is currently offline 🔴. You can:\n\n1. **Book a callback slot** — I'll notify ${sellerName} to reach out at your preferred time\n2. **Leave a message** — they'll reply as soon as they come online\n\nWould you like to book a slot? Just say **"book slot"** or click the button below!`;

  // Book slot intent
  if (/book.*slot|schedule|callback|call back|slot|appointment|when can|remind/i.test(msg))
    return `__SHOW_SLOT_BOOKING__`;

  // Greeting
  if (/^(hi|hello|hey|namaste|hlo|hii|good morning|good evening|good afternoon)/.test(msg))
    return `Hello! 👋 I'm the TrialNest Assistant. **${sellerName}** is currently offline, but I'm here to help!\n\nI can answer questions about **${name}** — price, stock, trial options, delivery, and more. Or I can help you **book a callback slot** so ${sellerName} contacts you at a convenient time.\n\nWhat would you like to know? 😊`;

  // Thank you
  if (/thank|thanks|thx|ty|great|awesome|nice|good|perfect|ok|okay/i.test(msg))
    return `You're welcome! 😊 If you have more questions about **${name}**, feel free to ask. You can also book a trial from the Shop page or schedule a callback with **${sellerName}**!`;

  // Default
  return `I'm the TrialNest Assistant 🤖 — **${sellerName}** is offline right now.\n\nI can help you with:\n• 💰 Price & availability\n• 📦 Product condition & details\n• 🏠 Trial booking (home or store)\n• 💳 Payment methods\n• 📅 Book a callback slot with ${sellerName}\n\nWhat would you like to know about **${name}**?`;
}

// POST /api/chatbot/reply — get bot reply for buyer message
router.post('/reply', protect, async (req, res) => {
  try {
    const { message, productId, sellerName, conversationId } = req.body;
    if (!message?.trim()) return res.status(400).json({ message: 'Message required' });

    // Fetch product for context
    const product = productId ? await Product.findById(productId) : null;

    const reply = generateBotReply(message, product, sellerName || 'the seller');
    res.json({ reply, showSlotBooking: reply === '__SHOW_SLOT_BOOKING__' });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// POST /api/chatbot/book-slot — buyer books a callback slot
router.post('/book-slot', protect, async (req, res) => {
  try {
    const {
      conversationId, sellerId, sellerName,
      productId, productName,
      date, slot, note, buyerPhone,
    } = req.body;

    if (!date || !slot) return res.status(400).json({ message: 'Date and slot required' });

    const booking = await ChatbotSlot.create({
      conversationId,
      buyerId:    req.user._id,
      buyerName:  req.user.name,
      buyerPhone: buyerPhone || '',
      sellerId,   sellerName,
      productId,  productName,
      date, slot,
      note: note || '',
    });

    // Notify seller
    await Notif.create({
      userId: sellerId,
      title:  '📅 Callback Slot Booked!',
      body:   `${req.user.name} wants to talk about "${productName}" on ${date} at ${slot}. Check your chat!`,
    });

    res.status(201).json(booking);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// GET /api/chatbot/slots/seller — seller sees all callback bookings
router.get('/slots/seller', protect, async (req, res) => {
  try {
    const slots = await ChatbotSlot.find({ sellerId: req.user._id }).sort({ createdAt: -1 });
    res.json(slots);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// PATCH /api/chatbot/slots/:id/confirm — seller confirms a slot
router.patch('/slots/:id/confirm', protect, async (req, res) => {
  try {
    const slot = await ChatbotSlot.findOneAndUpdate(
      { _id: req.params.id, sellerId: req.user._id },
      { status: 'confirmed' },
      { new: true }
    );
    if (!slot) return res.status(404).json({ message: 'Slot not found' });

    await Notif.create({
      userId: slot.buyerId,
      title:  '✅ Callback Confirmed!',
      body:   `${req.user.name} confirmed your callback for "${slot.productName}" on ${slot.date} at ${slot.slot}!`,
    });

    res.json(slot);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

module.exports = router;
