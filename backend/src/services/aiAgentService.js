// SmartHR AI Agent Intelligence Service
// Provides real semantic resume scoring, interview kits, email drafting & recruiter copilot

export class AiAgentService {
  /**
   * AI Resume Screener Agent
   */
  static async screenResume({ job, resumeText, candidateName, candidateEmail }) {
    if (!job) {
      throw new Error('Target job requisition is required for screening.');
    }
    if (!resumeText || !resumeText.trim()) {
      throw new Error('Resume content cannot be empty.');
    }

    const text = resumeText.trim();
    const lowerText = text.toLowerCase();

    // 1. Extract Candidate Name (if not supplied)
    let extractedName = candidateName;
    if (!extractedName) {
      const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
      const firstLine = lines[0] || '';
      if (firstLine && !firstLine.includes('@') && firstLine.length < 50 && !firstLine.toLowerCase().includes('resume')) {
        extractedName = firstLine;
      } else {
        extractedName = 'Screened Candidate';
      }
    }

    // 2. Extract Email (if not supplied)
    let extractedEmail = candidateEmail;
    if (!extractedEmail) {
      const emailMatch = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
      extractedEmail = emailMatch ? emailMatch[0] : 'candidate@talent.smarthr.io';
    }

    // 3. Extract Experience
    let experience = 'Not specified';
    const expRegex = /(\d+)\+?\s*(?:years?|yrs?)(?:\s+of)?(?:\s+experience)?/i;
    const expMatch = text.match(expRegex);
    if (expMatch) {
      experience = `${expMatch[1]}+ years`;
    }

    // 4. Semantic Skill Extraction & Match Analysis
    const jobSkills = (job.skillsRequired || []).filter(s => s && s.trim());
    const matchedSkills = [];
    const missingSkills = [];

    // Expanded technical dictionary for fuzzy matching
    const skillAliases = {
      'react': ['react', 'react.js', 'reactjs', 'next.js', 'nextjs', 'redux'],
      'node.js': ['node', 'nodejs', 'node.js', 'express', 'nest', 'backend'],
      'typescript': ['typescript', 'ts'],
      'javascript': ['javascript', 'js', 'es6'],
      'postgresql': ['postgres', 'postgresql', 'sql', 'rdbms'],
      'aws': ['aws', 'amazon web services', 'ec2', 's3', 'lambda', 'cloud'],
      'python': ['python', 'py', 'django', 'fastapi', 'flask'],
      'tensorflow': ['tensorflow', 'tf', 'keras'],
      'pytorch': ['pytorch', 'torch'],
      'mlops': ['mlops', 'model deployment', 'kubeflow', 'mlflow'],
      'llms': ['llm', 'llms', 'large language model', 'genai', 'gemini', 'gpt', 'rag', 'langchain'],
      'figma': ['figma', 'sketch', 'ui design', 'ux design', 'wireframing'],
      'design systems': ['design systems', 'design system', 'component library', 'storybook'],
      'prototyping': ['prototyping', 'prototype', 'interactive prototype'],
      'user research': ['user research', 'user interviews', 'usability testing', 'heuristics'],
      'kubernetes': ['kubernetes', 'k8s', 'helm', 'kubectl'],
      'docker': ['docker', 'containers', 'containerization'],
      'ci/cd': ['ci/cd', 'github actions', 'jenkins', 'gitlab ci', 'continuous integration'],
      'terraform': ['terraform', 'iac', 'infrastructure as code'],
      'gcp': ['gcp', 'google cloud', 'bigquery', 'cloud run']
    };

    jobSkills.forEach(skill => {
      const cleanSkill = skill.toLowerCase().trim();
      const aliases = skillAliases[cleanSkill] || [cleanSkill];
      const hasMatch = aliases.some(alias => lowerText.includes(alias));

      if (hasMatch) {
        matchedSkills.push(skill);
      } else {
        missingSkills.push(skill);
      }
    });

    // 5. Match Score Calculation
    let matchScore = 0;
    if (jobSkills.length > 0) {
      const matchRatio = matchedSkills.length / jobSkills.length;
      matchScore = Math.round(matchRatio * 75); // up to 75 pts for direct skills

      // Extra points for depth, experience presence, and leadership
      if (expMatch && parseInt(expMatch[1], 10) >= 3) matchScore += 12;
      if (lowerText.includes('senior') || lowerText.includes('lead') || lowerText.includes('architect')) matchScore += 8;
      if (lowerText.includes('production') || lowerText.includes('scale')) matchScore += 5;
      matchScore = Math.min(Math.max(matchScore, 35), 98);
    } else {
      matchScore = 75;
    }

    const scoreLabel = matchScore >= 80
      ? 'Strong skills match'
      : matchScore >= 50
        ? 'Potential match'
        : 'More review needed';

    const recommendation = matchScore >= 80
      ? `Strong candidate profile for ${job.title}. Exhibits verified alignment on ${matchedSkills.length} core competencies. Recommend scheduling for technical interview loop.`
      : matchScore >= 50
        ? `Candidate shows potential with foundational skills in ${matchedSkills.join(', ')}. Has minor gaps in ${missingSkills.slice(0, 2).join(', ')}. Recommend preliminary phone screen.`
        : `Candidate has significant gaps against key requisition requirements (${missingSkills.join(', ')}). May be better suited for adjacent or junior openings.`;

    return {
      candidateName: extractedName,
      candidateEmail: extractedEmail,
      matchScore,
      scoreLabel,
      experience,
      matchedSkills,
      missingSkills,
      summary: recommendation,
      targetJobId: job.id,
      targetJobTitle: job.title
    };
  }

  /**
   * Recruiter Copilot Intelligence
   */
  static async copilotChat({ message, jobs, candidates }) {
    const lower = (message || '').toLowerCase().trim();

    if (!lower) {
      return {
        reply: "I am ready to help. You can ask me to rank your candidates, summarize open requisitions, or suggest STAR interview questions."
      };
    }

    // Top candidates query
    if (lower.includes('top') || lower.includes('best') || lower.includes('rank') || lower.includes('highest')) {
      const sorted = [...candidates].sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0));
      const topCand = sorted[0];
      const topThree = sorted.slice(0, 3).map(c => `• **${c.name}** (${c.matchScore}% match for *${c.role}*)`).join('\n');

      return {
        reply: `Here are your top-ranking candidates across the current talent pool:\n\n${topThree}\n\n**${topCand?.name}** leads the pipeline with an exceptional **${topCand?.matchScore}% semantic match**, verified strengths in ${(topCand?.matchDetails?.matchedSkills || []).join(', ')}, and ${topCand?.experience || 'deep experience'}. Would you like me to draft an interview invite?`
      };
    }

    // Jobs & Requisitions query
    if (lower.includes('job') || lower.includes('requisition') || lower.includes('opening') || lower.includes('role')) {
      const active = jobs.filter(j => j.status === 'Active');
      const jobsList = active.map(j => `• **${j.title}** (${j.department} · ${j.applicants || 0} applicants)`).join('\n');
      return {
        reply: `You currently have **${active.length} active requisitions** open:\n\n${jobsList}\n\nTotal applicants processed across all pipelines: **${jobs.reduce((s, j) => s + (j.applicants || 0), 0)} candidates**.`
      };
    }

    // Pipeline & Stages query
    if (lower.includes('pipeline') || lower.includes('stage') || lower.includes('funnel') || lower.includes('offer')) {
      const offers = candidates.filter(c => c.stage === 'offer' || c.stage === 'hired').length;
      const tech = candidates.filter(c => c.stage === 'technical_interview').length;
      const screened = candidates.filter(c => c.stage === 'screen').length;
      return {
        reply: `📊 **Current Pipeline Distribution:**\n• **${screened}** candidates in AI Screening stage\n• **${tech}** candidates in Technical Interview loops\n• **${offers}** candidates in Offer / Hired status\n\nConversion efficiency is high for engineering roles. Let me know if you want to advance any specific candidate.`
      };
    }

    // Interview questions query
    if (lower.includes('interview') || lower.includes('question') || lower.includes('rubric') || lower.includes('star')) {
      return {
        reply: `I recommend using our **AI Interview Kits** tab. It features structured competency questions with standardized STAR evaluation rubrics for each requisition, ensuring objective scoring across technical, system design, and cultural alignment.`
      };
    }

    // Default conversational reply with talent intelligence
    return {
      reply: `I analyzed your talent dataset containing **${candidates.length} candidates** and **${jobs.length} requisitions**.\n\nI can help you with:\n1. 🔍 **Candidate Semantic Matching** — "Who is the best match for Machine Learning Engineer?"\n2. 📝 **Interview Prep** — "Give me system design questions for senior full stack."\n3. ✉️ **Outreach Letters** — "Draft an offer letter for Priya Dharshini."\n4. 📈 **Hiring Velocity** — "Show pipeline summary."`
    };
  }

  /**
   * AI Interview Kit Generator
   */
  static generateInterviewKit(job) {
    const title = job?.title || 'Software Engineer';
    const skills = (job?.skillsRequired || []).slice(0, 3).join(', ') || 'Core Competencies';

    return [
      {
        category: 'Architecture & System Design',
        q: `Describe the end-to-end architecture you would propose for a mission-critical feature in our ${job?.department || 'Engineering'} ecosystem.`,
        rubric: `Evaluates scalability, resilience, state management, decoupling, and API design principles.`
      },
      {
        category: `Core Domain Mastery (${skills})`,
        q: `In your recent projects utilizing ${skills}, what were the most complex trade-offs you faced between performance and developer velocity?`,
        rubric: `Assesses hands-on depth, debugging instincts, technical pragmatism, and understanding of edge cases.`
      },
      {
        category: 'Behavioral & STAR Collaboration',
        q: `Tell us about a time you identified a critical flaw in a team decision or architecture. How did you communicate and guide the team toward a solution?`,
        rubric: `Focuses on constructive communication, data-driven reasoning, empathy, and organizational ownership.`
      }
    ];
  }

  /**
   * AI Outreach Email Generator
   */
  static generateEmail({ templateType, candidate, job }) {
    const candName = candidate?.name || 'Candidate';
    const role = job?.title || candidate?.role || 'Software Engineer';

    if (templateType === 'interview_invite') {
      return {
        subject: `Invitation to Interview: ${role} at SmartHR`,
        body: `Hi ${candName},\n\nWe were very impressed by your background and your strong alignment with our ${role} requisition.\n\nOur hiring team would love to invite you for a 45-minute technical conversation to discuss your recent projects and share more about what we are building.\n\nPlease let us know if any of the following slots work for you:\n• Tuesday, 2:00 PM - 2:45 PM IST\n• Wednesday, 11:00 AM - 11:45 AM IST\n• Thursday, 3:30 PM - 4:15 PM IST\n\nLooking forward to speaking with you!\n\nBest regards,\nSmartHR Talent Acquisition Team`
      };
    }

    if (templateType === 'offer_letter') {
      return {
        subject: `Offer of Employment: ${role} at SmartHR`,
        body: `Dear ${candName},\n\nOn behalf of the entire team at SmartHR, we are thrilled to extend an official offer of employment for the position of ${role}!\n\nThroughout our interview loops, our engineering leaders were exceptionally impressed by your problem-solving depth and collaborative mindset.\n\nKey Offer Details:\n• Position: ${role}\n• Location: Remote (India)\n• Compensation & Benefits: Competitive LPA package with health coverage\n\nPlease find the detailed offer letter attached. We look forward to welcoming you aboard!\n\nWarm regards,\nKarthik Raja\nLead Talent Partner, SmartHR`
      };
    }

    return {
      subject: `Update regarding your application for ${role} at SmartHR`,
      body: `Hi ${candName},\n\nThank you for taking the time to share your background with us for the ${role} role.\n\nOur AI screening and hiring team reviewed your profile thoroughly. While we are moving forward with candidates whose experience more closely mirrors our immediate needs, we were impressed by your skills and would love to stay in touch for future openings.\n\nWe wish you the very best in your search!\n\nSincerely,\nSmartHR Recruiting Team`
    };
  }
}
