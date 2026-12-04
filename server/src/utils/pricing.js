export const ALLOWED_DURATIONS_HOURS = [2, 4, 6, 24, 48];

/**
 * Compute consistent rental, platform commission (10%), and total amounts
 * for supported campus durations (2, 4, 6, 24, 48 hours).
 */
export function calculateBookingPricing(item, durationHours) {
    const hours = Number(durationHours);
    if (!ALLOWED_DURATIONS_HOURS.includes(hours)) {
        throw new Error(`Duration must be one of ${ALLOWED_DURATIONS_HOURS.join(", ")} hours.`);
    }

    const basePrice = Math.max(1, Number(item?.price || 1));
    const depositAmount = Math.max(0, Number(item?.securityDeposit || 0));

    let rentalAmount = 0;
    if (item?.pricingType === "HOURLY") {
        rentalAmount = Math.round(basePrice * hours);
    } else {
        rentalAmount = hours >= 24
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

/**
 * Check if two time windows [aStart, aEnd) and [bStart, bEnd) overlap.
 */
export function intervalsOverlap(aStart, aEnd, bStart, bEnd) {
    return aStart < bEnd && bStart < aEnd;
}
