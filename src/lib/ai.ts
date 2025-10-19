import type { Job, TeenProfile } from './supabase';

export function calculateJobMatch(teen: TeenProfile, job: Job): number {
  let matchScore = 0;
  const maxScore = 100;

  if (teen.skills && job.skill_tags) {
    const matchingSkills = teen.skills.filter(skill =>
      job.skill_tags.some(tag =>
        tag.toLowerCase().includes(skill.toLowerCase()) ||
        skill.toLowerCase().includes(tag.toLowerCase())
      )
    );
    matchScore += (matchingSkills.length / Math.max(job.skill_tags.length, 1)) * 40;
  }

  if (teen.experience_years !== undefined) {
    if (job.job_type === 'casual' && teen.experience_years >= 0) {
      matchScore += 20;
    } else if (job.job_type === 'part-time' && teen.experience_years >= 0.5) {
      matchScore += 20;
    } else if (job.job_type === 'online' && teen.experience_years >= 1) {
      matchScore += 20;
    }
  }

  if (teen.location && job.location) {
    if (teen.location.toLowerCase().includes(job.location.split(',')[0].toLowerCase()) ||
        job.location.toLowerCase().includes(teen.location.split(',')[0].toLowerCase())) {
      matchScore += 20;
    }
  }

  if (teen.interests && job.description) {
    const matchingInterests = teen.interests.filter(interest =>
      job.description.toLowerCase().includes(interest.toLowerCase()) ||
      job.title.toLowerCase().includes(interest.toLowerCase())
    );
    matchScore += (matchingInterests.length / Math.max(teen.interests.length, 1)) * 20;
  }

  return Math.min(Math.round(matchScore), maxScore);
}

export function generateCoverNote(teen: TeenProfile, job: Job): string {
  const hasSkills = teen.skills && teen.skills.length > 0;
  const hasExperience = teen.experience_years && teen.experience_years > 0;
  const hasInterests = teen.interests && teen.interests.length > 0;
  const matchingSkills = hasSkills ? teen.skills.slice(0, 2).join(' and ') : '';
  const matchingInterests = hasInterests ? teen.interests.slice(0, 2).join(' and ') : '';

  const openings = [
    `Hi! I'm ${teen.full_name}, and I'm excited to apply for the ${job.title} role at ${job.company_name}.`,
    `Hello! My name is ${teen.full_name}. I recently came across your ${job.title} position and I'm very interested.`,
    `Dear ${job.company_name} team, I'm ${teen.full_name} and I'd love to be considered for your ${job.title} opening.`,
    `Hi there! I'm ${teen.full_name}, reaching out about the ${job.title} position you have available.`,
    `Good day! ${teen.full_name} here. I'm writing to express my strong interest in the ${job.title} role.`,
    `Hello! I'm ${teen.full_name}, and I believe I'd be a great fit for your ${job.title} position at ${job.company_name}.`
  ];

  const qualifications = [];

  if (hasExperience) {
    qualifications.push(
      `I bring ${teen.experience_years} year${teen.experience_years !== 1 ? 's' : ''} of hands-on experience to this role.`,
      `With ${teen.experience_years} year${teen.experience_years !== 1 ? 's' : ''} of work experience, I'm ready to hit the ground running.`,
      `My ${teen.experience_years} year${teen.experience_years !== 1 ? 's' : ''} of experience has prepared me well for this opportunity.`
    );
  } else {
    qualifications.push(
      `While I'm new to the workforce, I'm eager to learn and develop my skills.`,
      `I'm enthusiastic about starting my career journey and learning from experienced professionals.`,
      `Though this would be my first job, I'm a quick learner and highly motivated.`,
      `I may be early in my career, but I'm dedicated and ready to prove myself.`
    );
  }

  if (hasSkills) {
    qualifications.push(
      `My skills in ${matchingSkills} would be valuable assets to your team.`,
      `I've developed strong abilities in ${matchingSkills}, which align perfectly with this role.`,
      `My expertise in ${matchingSkills} makes me well-suited for this position.`,
      `I'm confident my ${matchingSkills} skills would contribute to ${job.company_name}'s success.`
    );
  }

  if (hasInterests) {
    qualifications.push(
      `My passion for ${matchingInterests} makes this opportunity particularly exciting for me.`,
      `I'm genuinely interested in ${matchingInterests}, which aligns with this role.`,
      `My enthusiasm for ${matchingInterests} drives my desire to excel in this position.`
    );
  }

  if (teen.bio) {
    qualifications.push(teen.bio);
  }

  const closings = [
    `I'm available to start immediately and would love to discuss how I can contribute to your team. Looking forward to hearing from you!`,
    `I'd welcome the chance to speak with you about this opportunity. Thank you for your consideration!`,
    `I'm excited about the possibility of joining ${job.company_name} and would be happy to discuss my qualifications further.`,
    `I believe I'd be a great addition to your team and I'm eager to learn more about this opportunity.`,
    `Thank you for considering my application. I'm enthusiastic about the prospect of working with ${job.company_name}.`,
    `I'd be thrilled to bring my energy and dedication to this role. Hope to connect with you soon!`,
    `I'm ready to start contributing and would appreciate the opportunity to discuss this position with you.`,
    `Looking forward to the possibility of joining your team and making a positive impact!`
  ];

  const selectedOpening = openings[Math.floor(Math.random() * openings.length)];
  const selectedQuals = [];
  const numQuals = Math.min(2 + Math.floor(Math.random() * 2), qualifications.length);
  const usedIndices = new Set();

  while (selectedQuals.length < numQuals && usedIndices.size < qualifications.length) {
    const index = Math.floor(Math.random() * qualifications.length);
    if (!usedIndices.has(index)) {
      usedIndices.add(index);
      selectedQuals.push(qualifications[index]);
    }
  }

  const selectedClosing = closings[Math.floor(Math.random() * closings.length)];

  return `${selectedOpening} ${selectedQuals.join(' ')} ${selectedClosing}`;
}

export function getJobRecommendations(teen: TeenProfile, jobs: Job[]): (Job & { matchScore: number })[] {
  return jobs
    .map(job => ({
      ...job,
      matchScore: calculateJobMatch(teen, job)
    }))
    .filter(job => job.matchScore >= 40)
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, 10);
}

export function parseResume(resumeText: string): {
  skills: string[];
  experience: number;
  interests: string[];
} {
  const commonSkills = [
    'customer service', 'communication', 'teamwork', 'leadership', 'time management',
    'problem solving', 'organization', 'microsoft office', 'social media', 'retail',
    'food service', 'cash handling', 'cleaning', 'computer skills', 'tutoring'
  ];

  const skills: string[] = [];
  const lowerText = resumeText.toLowerCase();

  commonSkills.forEach(skill => {
    if (lowerText.includes(skill)) {
      skills.push(skill);
    }
  });

  const experienceMatch = resumeText.match(/(\d+)\s*(year|yr|month|mo)/gi);
  let experience = 0;
  if (experienceMatch) {
    experienceMatch.forEach(match => {
      const num = parseInt(match);
      if (match.toLowerCase().includes('year') || match.toLowerCase().includes('yr')) {
        experience += num;
      } else {
        experience += num / 12;
      }
    });
  }

  return {
    skills: skills.slice(0, 10),
    experience: Math.round(experience * 10) / 10,
    interests: []
  };
}

export async function moderateJobContent(title: string, description: string, companyName: string): Promise<{
  approved: boolean;
  reason?: string;
  score: number;
  flags: string[];
}> {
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
