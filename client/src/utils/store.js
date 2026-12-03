const ORDERS_KEY = "unishare_orders";
const CART_KEY = "unishare_cart";

const DEFAULT_ORDERS = [
  {
    id: "ord-101",
    type: "borrowing",
    itemId: "2",
    title: "Casio fx-991EX calculator",
    visual: "calculator",
    peerLabel: "Owner",
    peerName: "Riya Verma",
    location: "Central Library",
    scheduleText: "04 Dec, 10:00 AM to 01:00 PM",
    status: "Approved",
    totalAmount: 0,
    depositAmount: 0,
    pinLabel: "Pickup PIN",
    pinCode: "5521",
    timeLeft: null,
  },
  {
    id: "ord-102",
    type: "borrowing",
    itemId: "book-1",
    title: "Physics textbook",
    visual: "book",
    peerLabel: "Owner",
    peerName: "Aman Gupta",
    location: "Library Gate 1",
    scheduleText: "03 Dec, 02:00 PM to 05:00 PM",
    status: "In use",
    totalAmount: 60,
    depositAmount: 200,
    pinLabel: "Return PIN",
    pinCode: "4410",
    timeLeft: "3h 0m left",
  },
  {
    id: "ord-201",
    type: "lending",
    itemId: "1",
    title: "Canon EOS 1500D DSLR Kit",
    visual: "camera",
    peerLabel: "Borrower",
    peerName: "Ananya Singh",
    location: "Girls Hostel Block B",
    scheduleText: "04 Dec, 09:00 AM to 06:00 PM",
    status: "Requested",
    totalAmount: 250,
    depositAmount: 500,
    pinLabel: "Pickup PIN",
    pinCode: "8193",
    timeLeft: null,
  },
  {
    id: "ord-202",
    type: "lending",
    itemId: "3",
    title: "White Lab Coat (Size L)",
    visual: "backpack",
    peerLabel: "Borrower",
    peerName: "Kabir Mehta",
    location: "Medical Block C",
    scheduleText: "03 Dec, 11:00 AM to 04:00 PM",
    status: "Returned",
    totalAmount: 40,
    depositAmount: 100,
    pinLabel: "Return PIN",
    pinCode: "6024",
    timeLeft: null,
  },
];

export function getOrders() {
  try {
    const raw = localStorage.getItem(ORDERS_KEY);
    if (!raw) {
      localStorage.setItem(ORDERS_KEY, JSON.stringify(DEFAULT_ORDERS));
      return DEFAULT_ORDERS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_ORDERS;
  } catch {
    return DEFAULT_ORDERS;
  }
}

export function saveOrders(orders) {
  try {
    localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
  } catch {
    // Ignore storage errors
  }
}

export function addBorrowOrder({ item, pickupDateTime, durationDays }) {
  const existing = getOrders();
  const start = new Date(pickupDateTime);
  const validStart = Number.isNaN(start.getTime()) ? new Date() : start;
  const end = new Date(validStart.getTime() + durationDays * 24 * 60 * 60 * 1000);

  const fmtDate = (d) =>
    d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
  const fmtTime = (d) =>
    d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });

  const newOrder = {
    id: `ord-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    type: "borrowing",
    itemId: item.id,
    title: item.fullTitle || item.title,
    visual: item.visual,
    peerLabel: "Owner",
    peerName: item.owner,
    location: item.shortLocation || item.location,
    scheduleText: `${fmtDate(validStart)}, ${fmtTime(validStart)} to ${fmtDate(end)}, ${fmtTime(end)}`,
    status: "Requested",
    totalAmount: item.dailyRate * durationDays,
    depositAmount: item.deposit,
    pinLabel: "Pickup PIN",
    pinCode: String(Math.floor(1000 + Math.random() * 9000)),
    timeLeft: null,
  };

  const updated = [newOrder, ...existing];
  saveOrders(updated);
  return newOrder;
}

export function getCart() {
  try {
    const raw = localStorage.getItem(CART_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCart(cart) {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  } catch {
    // Ignore storage errors
  }
}

export function addToCart({ item, pickupDateTime, durationDays }) {
  const cart = getCart();
  const entry = {
    cartId: `cart-${item.id}-${Date.now()}`,
    itemId: item.id,
    title: item.fullTitle || item.title,
    visual: item.visual,
    owner: item.owner,
    location: item.location,
    shortLocation: item.shortLocation || item.location,
    dailyRate: item.dailyRate,
    deposit: item.deposit,
    isFree: item.isFree,
    pickupDateTime,
    durationDays,
  };
  const updated = [...cart, entry];
  saveCart(updated);
  return updated;
}

export function removeFromCart(cartId) {
  const updated = getCart().filter((c) => c.cartId !== cartId);
  saveCart(updated);
  return updated;
}

export function clearCart() {
  saveCart([]);
  return [];
}

const LISTINGS_KEY = "unishare_my_listings";

export function getMyListings() {
  try {
    const raw = localStorage.getItem(LISTINGS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveMyListings(listings) {
  try {
    localStorage.setItem(LISTINGS_KEY, JSON.stringify(listings));
  } catch {
    // Ignore storage errors
  }
}

export function addMyListing(payload) {
  const existing = getMyListings();
  const ownerName = (() => {
    try {
      return localStorage.getItem("unishare_user_name") || "Priya";
    } catch {
      return "Priya";
    }
  })();

  const dailyRate = payload.isFree ? 0 : Number(payload.dailyRate) || 0;
  const deposit = Number(payload.deposit) || 0;
  const maxDays = Number(payload.maxDays) || 2;

  const newListing = {
    id: `custom-${Date.now()}`,
    title: payload.title.trim(),
    fullTitle: payload.title.trim(),
    category: payload.category,
    condition: payload.condition,
    priceLabel: payload.isFree || dailyRate === 0 ? "Free" : `₹${dailyRate}/day`,
    dailyRate,
    deposit,
    maxDays,
    maxHours: maxDays * 24,
    isFree: payload.isFree || dailyRate === 0,
    rating: "5.0",
    reviews: 0,
    cta: payload.isFree || dailyRate === 0 ? "Borrow" : "Rent Now",
    location: payload.location.trim(),
    shortLocation: payload.location.split(",")[0].trim(),
    description: payload.description.trim(),
    owner: ownerName,
    ownerInitials: ownerName.slice(0, 2).toUpperCase(),
    ownerMeta: "SGT University • Verified Student",
    rentalsCount: 0,
    onTimePercent: 100,
    visual: "custom",
    imageUrl: payload.imageUrl || "",
    isAvailable: true,
    createdAt: new Date().toISOString(),
  };

  const updated = [newListing, ...existing];
  saveMyListings(updated);
  return updated;
}

export function deleteMyListing(listingId) {
  const updated = getMyListings().filter((item) => item.id !== listingId);
  saveMyListings(updated);
  return updated;
}

export function toggleListingAvailability(listingId) {
  const updated = getMyListings().map((item) =>
    item.id === listingId ? { ...item, isAvailable: !item.isAvailable } : item
  );
  saveMyListings(updated);
  return updated;
}
