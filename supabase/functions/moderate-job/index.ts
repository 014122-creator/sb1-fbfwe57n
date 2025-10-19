import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

interface ModerationResult {
  approved: boolean;
  reason?: string;
  score: number;
  flags: string[];
}

function moderateJobContent(title: string, description: string, companyName: string): ModerationResult {
  const inappropriatePatterns = [
    { pattern: /\b(nude|naked|adult|18\+|xxx|porn|escort|massage)\b/i, flag: 'Adult content' },
    { pattern: /\b(drug|cocaine|marijuana|weed|cannabis|heroin|meth)\b/i, flag: 'Drug-related' },
    { pattern: /\b(weapon|gun|firearm|ammunition|explosive)\b/i, flag: 'Weapons' },
    { pattern: /\b(gambling|casino|lottery|betting|poker)\b/i, flag: 'Gambling' },
    { pattern: /\b(scam|fraud|pyramid|ponzi|mlm|multi-level)\b/i, flag: 'Potential scam' },
    { pattern: /\b(illegal|unlawful|black market|under the table)\b/i, flag: 'Illegal activity' }
  ];

  const suspiciousPatterns = [
    { pattern: /\b(easy money|get rich quick|earn \$\$\$|make money fast)\b/i, flag: 'Suspicious income claims' },
    { pattern: /\b(no experience.*\$\d{3,}|work from home.*guaranteed)\b/i, flag: 'Unrealistic promises' },
    { pattern: /\b(wire transfer|western union|bitcoin|cryptocurrency payment)\b/i, flag: 'Suspicious payment method' },
    { pattern: /\b(upfront.*fee|registration.*cost|starter.*kit)\b/i, flag: 'Requires upfront payment' }
  ];

  const combined = `${title} ${description} ${companyName}`.toLowerCase();
  const flags: string[] = [];
  let score = 100;
  let reason = '';

  for (const { pattern, flag } of inappropriatePatterns) {
    if (pattern.test(combined)) {
      score = 0;
      flags.push(flag);
      reason = `Content flagged: ${flag}`;
      break;
    }
  }

  if (score > 0) {
    for (const { pattern, flag } of suspiciousPatterns) {
      if (pattern.test(combined)) {
        score -= 35;
        flags.push(flag);
      }
    }

    if (title.length < 5) {
      score -= 25;
      flags.push('Title too short');
    }

    if (description.length < 50) {
      score -= 30;
      flags.push('Description too short');
    }

    const urlCount = (combined.match(/https?:\/\//g) || []).length;
    if (urlCount > 2) {
      score -= 20;
      flags.push('Multiple external links');
    }

    if (!/\b(apply|contact|email|phone|call)\b/i.test(combined)) {
      score -= 15;
      flags.push('No clear application method');
    }

    if (companyName.length < 2) {
      score -= 20;
      flags.push('Invalid company name');
    }

    if (flags.length > 0) {
      reason = flags.join('; ');
    }
  }

  const approved = score >= 65;

  return {
    approved,
    reason: approved ? undefined : reason,
    score: Math.max(0, Math.round(score)),
    flags
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const { title, description, companyName } = await req.json();

    if (!title || !description || !companyName) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const result = moderateJobContent(title, description, companyName);

    return new Response(
      JSON.stringify(result),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});