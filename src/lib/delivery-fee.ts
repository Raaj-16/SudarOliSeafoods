export type DeliveryQuoteInput = {
  distanceKm: number;
  orderAmount: number;
  weightKg: number;
  isSundayMorningPeak?: boolean;
  isRaining?: boolean;
};

export type DeliveryQuote = {
  serviceable: boolean;
  distanceKm: number;
  baseAndDistanceFee: number;
  discountApplied: number;
  finalDeliveryFee: number;
  message?: string;
};

export function calculateFishDeliveryFee({
  distanceKm,
  orderAmount,
  weightKg = 1,
  isSundayMorningPeak = false,
  isRaining = false,
  maxRadiusKm = 12,
}: DeliveryQuoteInput & { maxRadiusKm?: number }): DeliveryQuote {
  if (!Number.isFinite(distanceKm) || distanceKm < 0 || distanceKm > maxRadiusKm) {
    return {
      serviceable: false,
      distanceKm: Number.isFinite(distanceKm) ? distanceKm : 0,
      baseAndDistanceFee: 0,
      discountApplied: 0,
      finalDeliveryFee: 0,
      message: `Delivery unavailable beyond ${maxRadiusKm} km`,
    };
  }

  const extraDistance = Math.max(0, distanceKm - 2);
  let rawFee = 40 + extraDistance * 10;

  if (weightKg > 5) rawFee += 15;

  const surgeMultiplier = isRaining ? 1.3 : isSundayMorningPeak ? 1.2 : 1;
  rawFee *= surgeMultiplier;

  let discount = 0;
  if (orderAmount >= 1000) discount = 60;
  else if (orderAmount >= 600) discount = 40;

  const finalFee = Math.max(0, Math.round(rawFee - discount));

  return {
    serviceable: true,
    distanceKm,
    baseAndDistanceFee: Math.round(rawFee),
    discountApplied: discount,
    finalDeliveryFee: finalFee,
  };
}
