// src/components/chat/chatbotEngine.js
// All chatbot conversation logic — no external API needed

const BOT_ID   = "__bot__";
const BOT_NAME = "TrialNest Assistant";

// ── Intent detection ──────────────────────────────────────────────────────────
function detectIntent(text) {
  const t = text.toLowerCase().trim();
  if (/\b(hi|hello|hey|hii|helo|namaste|sup|good\s*(morning|afternoon|evening))\b/.test(t)) return "greeting";
  if (/\b(bye|goodbye|exit|quit|close|thanks|thank you|thx|done)\b/.test(t))               return "farewell";
  if (/\b(slot|book|schedule|call|talk|speak|meet|appointment|available|availability|connect|when)\b/.test(t)) return "book_slot";
  if (/\b(product|item|sell|offer|available|what.*have|catalog|list)\b/.test(t))            return "products";
  if (/\b(trial|try|test|demo|sample|experience)\b/.test(t))                               return "trial_info";
  if (/\b(price|cost|how much|₹|rs\.|inr|rate|charge)\b/.test(t))                         return "pricing";
  if (/\b(deliver|shipping|location|address|home|store|pickup)\b/.test(t))                 return "delivery";
  if (/\b(return|refund|cancel|exchange|policy)\b/.test(t))                                return "returns";
  if (/\b(payment|pay|upi|gpay|phonepay|cash|cod|online)\b/.test(t))                       return "payment";
  if (/\b(help|support|issue|problem|complain|contact)\b/.test(t))                         return "help";
  if (/\b(yes|yeah|yep|ok|okay|sure|correct|right|haan|ha)\b/.test(t))                     return "affirm";
  if (/\b(no|nope|nahi|nope|not)\b/.test(t))                                               return "deny";
  return "unknown";
}

// ── Response generator ────────────────────────────────────────────────────────
export function getBotResponse(userMessage, context) {
  const { sellerName, products = [], awaitingSlot } = context;
  const intent = detectIntent(userMessage);

  // If we were waiting to book a slot
  if (awaitingSlot) {
    return {
      text: null,
      action: "show_slots",
      intent,
    };
  }

  switch (intent) {
    case "greeting":
      return {
        text: `Hi there! 👋 I'm the TrialNest Assistant, helping out for **${sellerName}** right now.\n\nThe seller is currently **offline** but I'm here to help! You can:\n• Ask me about products or trials\n• Book a time slot to talk with the seller\n\nWhat can I help you with?`,
        suggestions: ["📅 Book a call slot", "📦 See products", "🧪 How do trials work?", "💳 Payment options"],
      };

    case "farewell":
      return {
        text: `Thanks for reaching out! 😊 If you'd like to speak with **${sellerName}** directly, feel free to **book a call slot** anytime.\n\nHave a great day! 🌟`,
        suggestions: ["📅 Book a call slot"],
      };

    case "book_slot":
      return {
        text: `Great idea! Let me show you **${sellerName}'s** available time slots. You can book a convenient time for a call or meeting.\n\nClick below to see available slots:`,
        action: "show_slots",
        suggestions: [],
      };

    case "products":
      if (products.length === 0) {
        return { text: `${sellerName} hasn't listed any products yet. Please check back later or book a slot to ask directly.`, suggestions: ["📅 Book a call slot"] };
      }
      const inStock = products.filter(p => p.inStock);
      const list = inStock.slice(0, 4).map(p => `• **${p.name}** — ₹${Number(p.price).toLocaleString("en-IN")}`).join("\n");
      return {
        text: `Here are some products from **${sellerName}**:\n\n${list}${inStock.length > 4 ? `\n…and ${inStock.length - 4} more.` : ""}\n\nWant to try any of them? I can help you book a trial! 🧪`,
        suggestions: ["🧪 Book a trial", "📅 Book a call slot", "💳 Payment options"],
      };

    case "trial_info":
      return {
        text: `**TrialNest trials are completely free!** 🎉\n\nHere's how it works:\n1. Browse a product in the Shop\n2. Click **"Book Trial"**\n3. Choose 🏠 **Home Trial** or 🏪 **Store Visit**\n4. Pick a date & time slot\n5. Seller confirms — you try it out\n6. Buy only if you love it!\n\nNo obligations. No charges for the trial itself.`,
        suggestions: ["📦 See products", "📅 Book a call slot", "💳 Payment options"],
      };

    case "pricing":
      return {
        text: `Product prices vary — you can see them on the **Shop** page. Here's a quick overview:\n\n${products.slice(0, 3).map(p => `• ${p.emoji || "📦"} ${p.name}: **₹${Number(p.price).toLocaleString("en-IN")}**`).join("\n") || "• Visit the shop to see all prices."}\n\nFor a detailed quote or bulk pricing, **book a call** with ${sellerName}!`,
        suggestions: ["📅 Book a call slot", "📦 See all products"],
      };

    case "delivery":
      return {
        text: `**${sellerName}** offers two trial options:\n\n🏠 **Home Trial** — Product delivered to your door. Try it in your own space for the agreed duration.\n\n🏪 **Store Visit** — Visit the seller's location and try the product there.\n\nFor exact delivery areas, **book a call** with the seller!`,
        suggestions: ["📅 Book a call slot", "🧪 How trials work"],
      };

    case "returns":
      return {
        text: `Since TrialNest is a **try-before-you-buy** platform, returns work differently:\n\n✅ If you **love it** → purchase it through the platform\n❌ If you **don't** → simply return at the end of the trial. No questions asked!\n\nFor specific return/refund policies, please **book a call** with **${sellerName}**.`,
        suggestions: ["📅 Book a call slot", "🧪 How trials work"],
      };

    case "payment":
      return {
        text: `**${sellerName}** accepts multiple payment methods:\n\n💳 **UPI** (GPay, PhonePe, Paytm)\n🏦 **Net Banking / NEFT**\n💵 **Cash on Delivery**\n\nPayment is only needed if you decide to **buy** after the trial — the trial itself is free!`,
        suggestions: ["📅 Book a call slot", "🧪 How trials work"],
      };

    case "help":
      return {
        text: `I'm here to help! 🤝 Here's what I can do:\n\n• Answer questions about products & trials\n• Explain pricing & payment\n• Help you **book a call slot** with ${sellerName}\n• Guide you through the trial process\n\nWhat do you need?`,
        suggestions: ["📦 See products", "🧪 How trials work", "📅 Book a call slot", "💳 Payment options"],
      };

    case "affirm":
      return {
        text: `Great! 😊 What would you like to do next?`,
        suggestions: ["📅 Book a call slot", "📦 See products", "🧪 Book a trial"],
      };

    case "deny":
      return {
        text: `No problem! Is there anything else I can help you with?`,
        suggestions: ["📦 See products", "🧪 How trials work", "📅 Book a call slot"],
      };

    default:
      return {
        text: `I'm not sure I understood that, but I'm here to help! 😊\n\n**${sellerName}** is currently offline. Would you like to:\n• Book a **call slot** to speak with them directly?\n• Or ask me something about **products or trials**?`,
        suggestions: ["📅 Book a call slot", "📦 See products", "🧪 How trials work", "💬 Payment options"],
      };
  }
}

export { BOT_ID, BOT_NAME };
