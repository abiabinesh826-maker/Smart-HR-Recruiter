// SmartHR Mock Data - Jobs & Candidates
export const INITIAL_JOBS = [
  {
    id: 'job-1',
    title: 'Senior Full Stack Engineer',
    department: 'Engineering',
    location: 'Madhurai, India',
    salaryRange: '30k–65k',
    status: 'Active',
    experience: '5+ years',
    skillsRequired: ['React', 'Node.js', 'TypeScript', 'PostgreSQL', 'AWS'],
    description: 'Build scalable, production-grade web applications in a fast-paced AI startup environment.',
    postedDate: '2026-10-10',
    applicants: 24
  },
  {
    id: 'job-2',
    title: 'Machine Learning Engineer',
    department: 'AI/ML',
    location: 'Coimbatore, India',
    salaryRange: '55k–95k',
    status: 'Active',
    experience: '4+ years',
    skillsRequired: ['Python', 'TensorFlow', 'PyTorch', 'MLOps', 'LLMs'],
    description: 'Design and deploy large-scale ML models for talent intelligence and resume scoring.',
    postedDate: '2026-10-14',
    applicants: 18
  },
  {
    id: 'job-3',
    title: 'Product Designer (UX/UI)',
    department: 'Design',
    location: 'Dindigul, India',
    salaryRange: '40k–70k',
    status: 'Active',
    experience: '3+ years',
    skillsRequired: ['Figma', 'Design Systems', 'Prototyping', 'User Research'],
    description: 'Create intuitive, beautiful interfaces for our AI-powered recruitment platform.',
    postedDate: '2026-10-20',
    applicants: 31
  },
  {
    id: 'job-4',
    title: 'DevOps / Platform Engineer',
    department: 'Infrastructure',
    location: 'Nagapattinam, India',
    salaryRange: '45k–75k',
    status: 'Active',
    experience: '4+ years',
    skillsRequired: ['Kubernetes', 'Docker', 'CI/CD', 'Terraform', 'GCP'],
    description: 'Build and maintain the cloud infrastructure powering our AI platform.',
    postedDate: '2026-10-25',
    applicants: 12
  }
];

export const INITIAL_CANDIDATES = [
  {
    id: 'cand-1',
    name: 'Abinesh',
    email: 'abinesh@gmail.com',
    role: 'Senior Full Stack Engineer',
    location: 'Theni, India',
    stage: 'offer',
    targetJobId: 'job-1',
    matchScore: 94,
    experience: '6 years',
    education: 'BS Computer Science, MIT',
    notes: 'Exceptional candidate — strong architectural thinking and excellent communication.',
    appliedDate: '2026-10-18',
    matchDetails: {
      matchedSkills: ['React', 'Node.js', 'TypeScript', 'PostgreSQL'],
      missingSkills: ['AWS'],
      summary: 'Excellent match across all primary requirements.'
    }
  },
  {
    id: 'cand-2',
    name: 'Ajith Kumar',
    email: 'ajith@gmail.com',
    role: 'Machine Learning Engineer',
    location: 'Chennai, India',
    stage: 'technical_interview',
    targetJobId: 'job-2',
    matchScore: 89,
    experience: '5 years',
    education: 'MS Machine Learning, Stanford',
    notes: 'Strong ML fundamentals. Needs to demonstrate LLM production experience.',
    appliedDate: '2026-10-20',
    matchDetails: {
      matchedSkills: ['Python', 'TensorFlow', 'PyTorch', 'MLOps'],
      missingSkills: ['LLMs'],
      summary: 'Very strong match with minor gaps in LLM production deployment.'
    }
  },
  {
    id: 'cand-3',
    name: 'Murugan',
    email: 'murugan@gmail.com',
    role: 'Product Designer',
    location: 'Thanjavur, India',
    stage: 'screen',
    targetJobId: 'job-3',
    matchScore: 76,
    experience: '4 years',
    education: 'BFA Design, Parsons',
    notes: 'Great portfolio. Research skills need deeper evaluation.',
    appliedDate: '2026-10-22',
    matchDetails: {
      matchedSkills: ['Figma', 'Design Systems', 'Prototyping'],
      missingSkills: ['User Research'],
      summary: 'Good match for creative role, research experience to verify.'
    }
  },
  {
    id: 'cand-4',
    name: 'Bharathi',
    email: 'bharathi@gmail.com',
    role: 'DevOps Engineer',
    location: 'Vellore, India',
    stage: 'applied',
    targetJobId: 'job-4',
    matchScore: 82,
    experience: '5 years',
    education: 'BS Software Engineering, Georgia Tech',
    notes: 'Solid infra experience. GCP certification would strengthen fit.',
    appliedDate: '2026-10-28',
    matchDetails: {
      matchedSkills: ['Kubernetes', 'Docker', 'CI/CD', 'Terraform'],
      missingSkills: ['GCP'],
      summary: 'Strong devops skillset, verify GCP depth.'
    }
  }
];
