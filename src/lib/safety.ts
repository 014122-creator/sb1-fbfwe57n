// Content Moderation & Safety Utilities

const RISKY_KEYWORDS = [
  'meet alone',
  'private address',
  'come to my house',
  'no experience needed',
  'cash only',
  'under the table',
  'off the books',
  'bring a friend',
  'after hours',
  'meet in person first',
  'contact me privately',
  'whatsapp',
  'telegram',
  'snapchat',
  'direct message',
  'dm me',
  'text me',
  'call me',
  'unpaid',
  'volunteer position',
  'modeling opportunity',
  'acting opportunity',
  'must be attractive',
  'must be fit',
  'must be willing',
];

const HIGH_RISK_PHRASES = [
  'meet alone',
  'private address',
  'come to my house',
  'after hours',
  'cash only',
  'under the table',
  'must be willing',
];

export interface ModerationResult {
  flagged: boolean;
  riskLevel: 'low' | 'medium' | 'high';
  flaggedKeywords: string[];
  reason: string;
  shouldBlock: boolean;
}

export function moderateJobContent(title: string, description: string): ModerationResult {
  const combinedText = `${title} ${description}`.toLowerCase();
  const flaggedKeywords: string[] = [];

  for (const keyword of RISKY_KEYWORDS) {
    if (combinedText.includes(keyword.toLowerCase())) {
      flaggedKeywords.push(keyword);
    }
  }

  const hasHighRisk = HIGH_RISK_PHRASES.some(phrase =>
    combinedText.includes(phrase.toLowerCase())
  );

  const flagged = flaggedKeywords.length > 0;
  const riskLevel = hasHighRisk ? 'high' :
    flaggedKeywords.length >= 3 ? 'medium' : 'low';

  const shouldBlock = hasHighRisk || flaggedKeywords.length >= 3;

  let reason = '';
  if (shouldBlock) {
    reason = 'Job posting contains potentially unsafe content that requires admin review.';
  } else if (flagged) {
    reason = 'Job posting flagged for review due to potentially concerning language.';
  }

  return {
    flagged,
    riskLevel,
    flaggedKeywords,
    reason,
    shouldBlock
  };
}

export function validateABN(abn: string): boolean {
  // Remove spaces and validate format
  const cleaned = abn.replace(/\s/g, '');

  // Must be 11 digits
  if (!/^\d{11}$/.test(cleaned)) {
    return false;
  }

  // ABN checksum validation
  const weights = [10, 1, 3, 5, 7, 9, 11, 13, 15, 17, 19];
  const digits = cleaned.split('').map(Number);

  // Subtract 1 from first digit
  digits[0] = digits[0] - 1;

  // Calculate weighted sum
  const sum = digits.reduce((acc, digit, index) =>
    acc + (digit * weights[index]), 0
  );

  // Must be divisible by 89
  return sum % 89 === 0;
}

export function sanitizeJobDescription(description: string): string {
  // Remove any potential HTML/script tags
  return description
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<[^>]+>/g, '')
    .trim();
}

export interface AddressValidationResult {
  valid: boolean;
  formatted: string;
  suburb: string;
  state: string;
  postcode: string;
  latitude?: number;
  longitude?: number;
}

export function parseAustralianAddress(address: string): AddressValidationResult | null {
  // Simple Australian address parser
  const postcodeRegex = /\b\d{4}\b/;
  const stateRegex = /\b(NSW|VIC|QLD|SA|WA|TAS|NT|ACT)\b/i;

  const postcodeMatch = address.match(postcodeRegex);
  const stateMatch = address.match(stateRegex);

  if (!postcodeMatch || !stateMatch) {
    return null;
  }

  const parts = address.split(',').map(p => p.trim());
  const suburb = parts[parts.length - 2] || '';

  return {
    valid: true,
    formatted: address,
    suburb,
    state: stateMatch[0].toUpperCase(),
    postcode: postcodeMatch[0],
  };
}

export function getSuburbOnly(address: string): string {
  // Extract just suburb for unverified employers
  const parts = address.split(',').map(p => p.trim());
  if (parts.length >= 2) {
    return `${parts[parts.length - 2]}, ${parts[parts.length - 1]}`;
  }
  return address;
}

export const REPORT_REASONS = [
  'Fake Business',
  'Unsafe Job Description',
  'Inappropriate Message',
  'Scam or Fraud',
  'Discriminatory Content',
  'Misleading Information',
  'Other'
] as const;

export type ReportReason = typeof REPORT_REASONS[number];
