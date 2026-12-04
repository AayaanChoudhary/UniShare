const CART_KEY = "unishare_cart";

export const ALLOWED_DURATIONS_HOURS = [2, 4, 6, 24, 48];

export function computeBookingPrice(item, durationHours) {
  const hours = Number(durationHours) || 24;
  const basePrice = Math.max(1, Number(item?.price ?? item?.dailyRate ?? 1));
  const depositAmount = Math.max(0, Number(item?.securityDeposit || 0));

  let rentalAmount = 0;
  if (item?.pricingType === "HOURLY") {
    rentalAmount = Math.round(basePrice * hours);
  } else {
    rentalAmount =
      hours >= 24
        ? Math.round((basePrice * hours) / 24)
        : Math.max(5, Math.round((basePrice * hours) / 24));
  }

  const commissionAmount = Math.round(rentalAmount * 0.1);
  return {
    durationHours: hours,
    rentalAmount,
    commissionAmount,
    totalAmount: rentalAmount + commissionAmount,
    depositAmount,
  };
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
    // ignore storage errors
  }
}

export function addToCart({ item, startTime, durationHours }) {
  const cart = getCart();
  const entry = {
    cartId: `cart-${item.id}-${Date.now()}`,
    itemId: item.id,
    title: item.title,
    imageUrl: item.images?.[0] || item.imageUrl || "",
    owner: item.owner?.fullName || item.owner || "SGT Peer",
    pickupLocation: item.pickupLocation || item.location || "SGT Campus",
    pricingType: item.pricingType || "DAILY",
    price: Number(item.price ?? item.dailyRate ?? 0),
    securityDeposit: Number(item.securityDeposit || 0),
    startTime,
    durationHours: Number(durationHours) || 24,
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
