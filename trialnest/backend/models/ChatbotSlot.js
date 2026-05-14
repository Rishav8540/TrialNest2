const mongoose = require('mongoose');

const chatbotSlotSchema = new mongoose.Schema({
  conversationId: { type: String, required: true },
  buyerId:        { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  buyerName:      { type: String, required: true },
  buyerPhone:     { type: String, default: '' },
  sellerId:       { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  sellerName:     { type: String, required: true },
  productId:      { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
  productName:    { type: String },
  date:           { type: String, required: true },
  slot:           { type: String, required: true },
  note:           { type: String, default: '' },
  status:         { type: String, enum: ['pending', 'confirmed', 'cancelled'], default: 'pending' },
}, { timestamps: true });

module.exports = mongoose.model('ChatbotSlot', chatbotSlotSchema);
