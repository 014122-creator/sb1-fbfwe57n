export const PRICING = {
  boosts: {
    '7-day': 19.99,
    '14-day': 34.99,
    '30-day': 59.99,
  },
  postCredits: {
    3: 8.97,    // $2.99 per credit
    10: 27.90,  // $2.79 per credit (7% savings)
    25: 64.75,  // $2.59 per credit (13% savings)
    50: 119.50, // $2.39 per credit (20% savings)
  }
};

export function getBoostPrice(tier: '7-day' | '14-day' | '30-day'): number {
  return PRICING.boosts[tier];
}

export function getPostCreditPrice(quantity: number): number {
  const available = [3, 10, 25, 50];
  const closest = available.find(q => q >= quantity) || 50;
  return PRICING.postCredits[closest as keyof typeof PRICING.postCredits];
}

export function calculateBoostExpiry(tier: '7-day' | '14-day' | '30-day'): Date {
  const days = parseInt(tier.split('-')[0]);
  const expiry = new Date();
  expiry.setDate(expiry.getDate() + days);
  return expiry;
}

export async function createStripeCheckout(
  type: 'boost' | 'post_credit',
  quantity: number,
  tier?: string
) {
  let amount: number;
  let description: string;

  if (type === 'boost' && tier) {
    amount = getBoostPrice(tier as any);
    description = `${tier} Job Boost`;
  } else if (type === 'post_credit') {
    amount = getPostCreditPrice(quantity);
    description = `${quantity} Post Credits`;
  } else {
    throw new Error('Invalid payment parameters');
  }

  return {
    amount: Math.round(amount * 100),
    currency: 'usd',
    description,
    quantity
  };
}
