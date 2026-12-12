// SmartHR Rule-Based Intelligence Service
// Provides rule-based resume scoring, interview kits, email drafting & recruiter copilot

function hasWholeWord(text, term) {
  if (!text || !term) return false;
  const escaped = term.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (!escaped) return false;
  const regex = new RegExp(`(?<![a-z0-9])${escaped}(?![a-z0-9])`, 'i');
  return regex.test(text);
}

function findBestMatchingJob(message, jobs) {
  if (!message || !Array.isArray(jobs) || jobs.length === 0) return null;

  // Exact full title match first
  const exact = jobs.find(j => j.title && hasWholeWord(message, j.title));
  if (exact) return exact;

  // Best overlap by title words
  let bestJob = null;
  let bestScore = 0;
  for (const job of jobs) {
    const words = (job.title || '')
      .split(/[^a-z0-9]+/i)
      .map(w => w.trim())
      .filter(w => w.length >= 2);
    let hits = 0;
    for (const word of words) {
      if (hasWholeWord(message, word)) hits += 1;
    }
    if (hits > bestScore) {
      bestScore = hits;
      bestJob = job;
    }
  }
  return bestScore > 0 ? bestJob : null;
}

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
      extractedEmail = emailMatch ? emailMatch[0] : '';
    }

    // 3. Extract Experience
    let experience = 'Not specified';
    const expRegex = /(\d+)\+?\s*(?:years?|yrs?)(?:\s+of)?(?:\s+experience)?/i;
    const expMatch = text.match(expRegex);
    if (expMatch) {
      experience = `${expMatch[1]}+ years`;
    }

    // 4. Rule-Based Skill Extraction & Match Analysis
    const jobSkills = (job.skillsRequired || []).filter(s => s && s.trim());
    const matchedSkills = [];
    const missingSkills = [];

    // Technical skill dictionary for whole-word matching
    const skillAliases = {
      'react': ['react', 'react.js', 'reactjs', 'next.js', 'nextjs', 'redux'],
      'node.js': ['node', 'nodejs', 'node.js', 'express', 'nestjs', 'nest.js'],
      'typescript': ['typescript', 'ts'],
      'javascript': ['javascript', 'js', 'es6'],
      'postgresql': ['postgres', 'postgresql', 'sql', 'rdbms'],
      'aws': ['aws', 'amazon web services', 'ec2', 's3', 'lambda'],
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
      const hasMatch = aliases.some(alias => hasWholeWord(text, alias));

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

      // Add bonus points only when at least one required skill matched
      if (matchedSkills.length > 0) {
        if (expMatch && parseInt(expMatch[1], 10) >= 3) matchScore += 12;
        if (hasWholeWord(text, 'senior') || hasWholeWord(text, 'lead') || hasWholeWord(text, 'architect')) matchScore += 8;
        if (hasWholeWord(text, 'production') || hasWholeWord(text, 'scale')) matchScore += 5;
      }
      matchScore = Math.min(Math.max(matchScore, 0), 98);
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
   * Recruiter Copilot (Rule-Based)
   */
  static async copilotChat({ message, jobs = [], candidates = [] }) {
    const cleanMsg = (message || '').trim();

    if (!cleanMsg) {
      return {
        reply: "I am ready to help. You can ask me about a candidate by name, top matches for a job, candidates in a stage, open jobs, interview questions, or email drafts."
      };
    }

    const findMatchingCandidates = (text) => {
      const lowerText = text.toLowerCase();
      // 1. Full name whole-word match
      const exactMatches = candidates.filter(c => c.name && hasWholeWord(text, c.name));
      if (exactMatches.length > 0) return exactMatches;

      // 2. If user typed a short name / partial full name (e.g. "janani m")
      if (lowerText.length >= 3) {
        const partialMatches = candidates.filter(c => {
          const candName = (c.name || '').toLowerCase().trim();
          return candName && (candName === lowerText || candName.includes(lowerText) || hasWholeWord(candName, lowerText));
        });
        if (partialMatches.length > 0) return partialMatches;
      }

      // 3. First name whole-word match inside a longer sentence
      return candidates.filter(c => {
        const firstPart = (c.name || '').trim().split(/\s+/)[0];
        return firstPart && firstPart.length >= 3 && hasWholeWord(text, firstPart);
      });
    };

    const formatCandidateDetails = (c) => {
      const skills = (c.matchDetails?.matchedSkills || []).join(', ') || 'None listed yet';
      const applied = c.appliedDate || 'Not recorded';
      return [
        `**${c.name}**`,
        `• Role: ${c.role || 'Candidate'}`,
        `• Stage: ${(c.stage || 'applied').replace('_', ' ')}`,
        `• Match Score: ${c.matchScore ?? 0}%`,
        `• Matched Skills: ${skills}`,
        `• Applied Date: ${applied}`
      ].join('\n');
    };

    // 1) Offer letter or email draft for a named candidate
    const wantsEmail = ['offer', 'letter', 'email', 'draft', 'invite'].some(w => hasWholeWord(cleanMsg, w));
    if (wantsEmail && !['stage', 'candidates', 'in'].every(w => hasWholeWord(cleanMsg, w))) {
      const matchedList = findMatchingCandidates(cleanMsg);
      if (matchedList.length > 0) {
        const matchedCandidate = matchedList[0];
        const templateType = (hasWholeWord(cleanMsg, 'offer') || hasWholeWord(cleanMsg, 'letter'))
          ? 'offer_letter'
          : (hasWholeWord(cleanMsg, 'invite') || hasWholeWord(cleanMsg, 'interview'))
            ? 'interview_invite'
            : 'rejection';
        const candJob = jobs.find(j => j.id === matchedCandidate.targetJobId) || null;
        const email = AiAgentService.generateEmail({
          templateType,
          candidate: matchedCandidate,
          job: candJob
        });
        return {
          reply: `**Subject:** ${email.subject}\n\n${email.body}`
        };
      }
      if (!hasWholeWord(cleanMsg, 'stage') && !hasWholeWord(cleanMsg, 'candidates')) {
        return {
          reply: "I could not find a candidate with that name in the pipeline. Please check the candidate's full name and try again."
        };
      }
    }

    // 2) Interview questions for a role
    const wantsQuestions = ['interview', 'question', 'questions', 'rubric', 'star', 'system design'].some(w => hasWholeWord(cleanMsg, w));
    if (wantsQuestions && !hasWholeWord(cleanMsg, 'stage') && !hasWholeWord(cleanMsg, 'candidates')) {
      const matchedJob = findBestMatchingJob(cleanMsg, jobs);
      if (!matchedJob) {
        return {
          reply: "I could not find a matching job role for interview questions. Please specify an active job title or open the **AI Interview Kits** tab."
        };
      }
      const kit = AiAgentService.generateInterviewKit(matchedJob);
      const list = kit.map((item, idx) => `${idx + 1}. **${item.category}:** ${item.q}`).join('\n');
      return {
        reply: `Interview questions for **${matchedJob.title}**:\n\n${list}`
      };
    }

    // 3) How to support or help a candidate
    const wantsSupport = ['support', 'help', 'guide', 'coach', 'prepare', 'tips'].some(w => hasWholeWord(cleanMsg, w));
    if (wantsSupport && (hasWholeWord(cleanMsg, 'candidate') || hasWholeWord(cleanMsg, 'applicant') || findMatchingCandidates(cleanMsg).length > 0)) {
      return {
        reply: [
          '**Practical ways to support a candidate:**',
          '1. **Share clear expectations:** Send the role skills and interview format ahead of time.',
          '2. **Highlight skill gaps early:** Point out missing required skills so they can prepare relevant examples.',
          '3. **Keep timelines transparent:** Update their pipeline stage promptly so their Candidate Portal reflects progress.',
          '4. **Give structured feedback:** Use the Interview Kit rubrics to share actionable next steps.'
        ].join('\n')
      };
    }

    // 4) Best / top match
    const wantsMatch = ['top', 'best', 'match', 'rank', 'highest'].some(w => hasWholeWord(cleanMsg, w));
    if (wantsMatch) {
      const matchedJob = findBestMatchingJob(cleanMsg, jobs);
      if (matchedJob) {
        const jobCandidates = candidates
          .filter(c => c.targetJobId === matchedJob.id || (c.role || '').toLowerCase() === (matchedJob.title || '').toLowerCase())
          .sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0));

        if (jobCandidates.length === 0) {
          return {
            reply: `No candidates were found for **${matchedJob.title}** yet.`
          };
        }

        const topList = jobCandidates.slice(0, 3).map(c => `• **${c.name}** (${c.matchScore}% skill match)`).join('\n');
        const topCand = jobCandidates[0];
        return {
          reply: `Top candidates for **${matchedJob.title}**:\n\n${topList}\n\n**${topCand.name}** leads with a **${topCand.matchScore}% skill match** (${(topCand.matchDetails?.matchedSkills || []).join(', ') || 'core skills'}).`
        };
      }

      if (hasWholeWord(cleanMsg, 'for')) {
        return {
          reply: "I could not find a matching job requisition in your active jobs list. Please check the job title and try again."
        };
      }

      const sorted = [...candidates].sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0));
      if (sorted.length === 0) {
        return { reply: "There are no candidates in the pipeline yet." };
      }
      const topCand = sorted[0];
      const topThree = sorted.slice(0, 3).map(c => `• **${c.name}** (${c.matchScore}% match for *${c.role}*)`).join('\n');
      return {
        reply: `Here are your top-ranking candidates across the current talent pool:\n\n${topThree}\n\n**${topCand?.name}** leads the pipeline with a **${topCand?.matchScore}% skill match**, verified strengths in ${(topCand?.matchDetails?.matchedSkills || []).join(', ')}, and ${topCand?.experience || 'deep experience'}.`
      };
    }

    // 5) Who applied for a given job
    const wantsApplicants = ['applied', 'applicants', 'applicant', 'who'].some(w => hasWholeWord(cleanMsg, w));
    if (wantsApplicants && !hasWholeWord(cleanMsg, 'stage')) {
      const matchedJob = findBestMatchingJob(cleanMsg, jobs);
      if (matchedJob) {
        const jobCandidates = candidates.filter(
          c => c.targetJobId === matchedJob.id || (c.role || '').toLowerCase() === (matchedJob.title || '').toLowerCase()
        );
        if (jobCandidates.length === 0) {
          return { reply: `No candidates have applied for **${matchedJob.title}** yet.` };
        }
        const list = jobCandidates.map(
          (c, idx) => `${idx + 1}. **${c.name}** — ${(c.stage || 'applied').replace('_', ' ')} (${c.matchScore ?? 0}% match)`
        ).join('\n');
        return {
          reply: `Candidates who applied for **${matchedJob.title}** (${jobCandidates.length}):\n\n${list}`
        };
      }
    }

    // 6) Candidates in a given stage
    const stageMap = [
      { words: ['hired'], id: 'hired', label: 'Hired' },
      { words: ['offer'], id: 'offer', label: 'Offer Extended' },
      { words: ['technical', 'interview'], id: 'technical_interview', label: 'Technical Interview' },
      { words: ['screen', 'screened', 'screening'], id: 'screen', label: 'Screened' },
      { words: ['applied'], id: 'applied', label: 'Applied' }
    ];
    const matchedStage = stageMap.find(s => s.words.some(w => hasWholeWord(cleanMsg, w)));
    if (matchedStage && (hasWholeWord(cleanMsg, 'stage') || hasWholeWord(cleanMsg, 'candidates') || hasWholeWord(cleanMsg, 'candidate') || hasWholeWord(cleanMsg, 'who') || hasWholeWord(cleanMsg, 'in'))) {
      const inStage = candidates.filter(c => c.stage === matchedStage.id);
      if (inStage.length === 0) {
        return { reply: `There are currently no candidates in the **${matchedStage.label}** stage.` };
      }
      const list = inStage.map(
        (c, idx) => `${idx + 1}. **${c.name}** — ${c.role || 'Candidate'} (${c.matchScore ?? 0}% match)`
      ).join('\n');
      return {
        reply: `Candidates in **${matchedStage.label}** stage (${inStage.length}):\n\n${list}`
      };
    }

    // 7) Pipeline summary
    const wantsPipeline = ['pipeline', 'funnel', 'summary', 'stages'].some(w => hasWholeWord(cleanMsg, w));
    if (wantsPipeline) {
      const offers = candidates.filter(c => c.stage === 'offer' || c.stage === 'hired').length;
      const tech = candidates.filter(c => c.stage === 'technical_interview').length;
      const screened = candidates.filter(c => c.stage === 'screen').length;
      return {
        reply: `**Current Pipeline Distribution:**\n• **${screened}** candidates in Screening stage\n• **${tech}** candidates in Technical Interview loops\n• **${offers}** candidates in Offer / Hired status\n\nConversion efficiency is high for engineering roles. Let me know if you want to advance any specific candidate.`
      };
    }

    // 8) Number of open jobs / Jobs list
    const wantsJobs = ['job', 'jobs', 'requisition', 'requisitions', 'opening', 'openings', 'role', 'roles', 'open', 'positions'].some(w => hasWholeWord(cleanMsg, w));
    if (wantsJobs) {
      const active = jobs.filter(j => j.status === 'Active');
      const jobsList = active.map(j => `• **${j.title}** (${j.department} · ${j.applicants || 0} applicants)`).join('\n');
      return {
        reply: `You currently have **${active.length} open jobs** (active requisitions):\n\n${jobsList}\n\nTotal applicants processed across all pipelines: **${jobs.reduce((s, j) => s + (j.applicants || 0), 0)} candidates**.`
      };
    }

    // 9) Named candidate lookup (details of a candidate by name)
    const namedCandidates = findMatchingCandidates(cleanMsg);
    if (namedCandidates.length > 0) {
      if (namedCandidates.length === 1) {
        return { reply: formatCandidateDetails(namedCandidates[0]) };
      }
      const blocks = namedCandidates.map(formatCandidateDetails).join('\n\n');
      return {
        reply: `Found **${namedCandidates.length}** matching candidates:\n\n${blocks}`
      };
    }

    // 10) Default reply with list of supported questions
    return {
      reply: `I could not match that question yet. Here is what I can answer for you across **${candidates.length} candidates** and **${jobs.length} jobs**:\n\n1. **Candidate Details** — Type a candidate name (e.g., "Priya Dharshini")\n2. **Best Match for a Role** — "Who is the best match for Machine Learning Engineer?"\n3. **Stage Lookup** — "Show candidates in screen stage"\n4. **Job Applicants** — "Who applied for Senior Full Stack Engineer?"\n5. **Open Jobs Count** — "How many open jobs are there?"\n6. **Interview Prep** — "Give me system design questions for senior full stack."\n7. **Outreach Letters** — "Draft an offer letter for Priya Dharshini."\n8. **Support Tips & Pipeline** — "How to support a candidate?" or "Show pipeline summary."`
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
  static generateEmail({ templateType, candidate, job, senderName }) {
    const candName = candidate?.name || 'Candidate';
    const role = job?.title || candidate?.role || 'Software Engineer';
    const signer = (senderName && senderName.trim()) ? senderName.trim() : 'SmartHR Talent Acquisition Team';

    if (templateType === 'interview_invite') {
      return {
        subject: `Invitation to Interview: ${role} at SmartHR`,
        body: `Hi ${candName},\n\nWe were very impressed by your background and your strong alignment with our ${role} requisition.\n\nOur hiring team would love to invite you for a 45-minute technical conversation to discuss your recent projects and share more about what we are building.\n\nPlease let us know if any of the following slots work for you:\n• Tuesday, 2:00 PM - 2:45 PM IST\n• Wednesday, 11:00 AM - 11:45 AM IST\n• Thursday, 3:30 PM - 4:15 PM IST\n\nLooking forward to speaking with you!\n\nBest regards,\n${signer}`
      };
    }

    if (templateType === 'offer_letter') {
      return {
        subject: `Offer of Employment: ${role} at SmartHR`,
        body: `Dear ${candName},\n\nOn behalf of the entire team at SmartHR, we are thrilled to extend an official offer of employment for the position of ${role}!\n\nThroughout our interview loops, our engineering leaders were exceptionally impressed by your problem-solving depth and collaborative mindset.\n\nKey Offer Details:\n• Position: ${role}\n• Location: Remote (India)\n• Compensation & Benefits: Competitive LPA package with health coverage\n\nWe look forward to welcoming you aboard!\n\nWarm regards,\n${signer}\nSmartHR`
      };
    }

    return {
      subject: `Update regarding your application for ${role} at SmartHR`,
      body: `Hi ${candName},\n\nThank you for taking the time to share your background with us for the ${role} role.\n\nOur screening and hiring team reviewed your profile thoroughly. While we are moving forward with candidates whose experience more closely mirrors our immediate needs, we were impressed by your skills and would love to stay in touch for future openings.\n\nWe wish you the very best in your search!\n\nSincerely,\n${signer}`
    };
  }
}
