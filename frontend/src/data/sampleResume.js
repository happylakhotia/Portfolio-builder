export const SAMPLE_RESUME_FILE = {
  name: 'Alex_Sharma_Resume.pdf',
  sizeBytes: 1468006,
  sizeLabel: '1.4 MB',
};

export const TEMPLATE_OPTIONS = [
  {
    id: 'linear',
    name: 'Linear Minimal',
    tag: 'Default',
    dashTag: 'Active',
    landingDescription:
      'Clean editorial hierarchy, crisp hairline dividers, and generous whitespace.',
    dashDescription:
      'Crisp white surfaces, structured hierarchy, and subtle indigo accents.',
  },
  {
    id: 'editorial',
    name: 'Editorial Mono',
    tag: 'Developer',
    dashTag: 'Mono',
    landingDescription:
      'Monospace metadata accents, structured timeline rails, and high-contrast cards.',
    dashDescription:
      'Technical monospace labels paired with clean editorial spacing.',
  },
  {
    id: 'bento',
    name: 'Modern Bento',
    tag: 'Showcase',
    dashTag: 'Grid',
    landingDescription:
      'Modular grid tiles highlighting featured projects, metrics, and core stack.',
    dashDescription:
      'Modular bento cards showcasing project screenshots and skills.',
  },
];

export const SAMPLE_PORTFOLIO = {
  name: 'Alex Sharma',
  role: 'Full Stack Developer',
  availability: 'Available for Staff & Senior Full Stack roles',
  tagline: 'Building meaningful digital experiences through technology.',
  email: 'alex.sharma@devmail.io',
  phone: '',
  location: 'Bengaluru, India',
  githubUrl: 'https://github.com',
  linkedinUrl: 'https://linkedin.com',
  links: [
    { label: 'GitHub', url: 'https://github.com', kind: 'github' },
    { label: 'LinkedIn', url: 'https://linkedin.com', kind: 'linkedin' },
  ],
  avatarUrl: '/images/alex_avatar.jpg',
  slug: 'alex-sharma',
  about: [
    'I am a Full Stack Developer with 5+ years of experience designing and shipping high-throughput web applications, developer tools, and real-time analytics platforms.',
    'My focus spans clean React architectures, resilient Node.js and Python microservices, and thoughtful product interfaces that feel effortless to use.',
  ],
  coreSkills: ['React', 'JavaScript', 'Python', 'Node.js', 'MongoDB', 'SQL'],
  skillGroups: [
    {
      category: 'Frontend',
      icon: 'layout',
      skills: ['React', 'JavaScript', 'Tailwind CSS'],
    },
    {
      category: 'Backend',
      icon: 'server',
      skills: ['Node.js', 'Python', 'Express', 'FastAPI'],
    },
    {
      category: 'Data & Storage',
      icon: 'database',
      skills: ['MongoDB', 'SQL', 'PostgreSQL', 'Redis'],
    },
  ],
  experience: [
    {
      title: 'Senior Full Stack Engineer',
      company: 'Vernal Cloud',
      period: '2022 — Present',
      location: 'Bengaluru / Remote',
      isCurrent: true,
      bullets: [
        'Architected a real-time observability dashboard in React and Node.js serving 45k+ daily active engineers.',
        'Reduced SQL query latency by 62% through composite indexing and Redis read-through caching.',
      ],
    },
    {
      title: 'Software Engineer',
      company: 'StackGrid Labs',
      period: '2020 — 2022',
      location: 'Bengaluru',
      isCurrent: false,
      bullets: [
        'Built Python and MongoDB data pipelines automating candidate skill matching across 120k+ profiles.',
        'Led migration to a shared component library, cutting UI delivery time by 35%.',
      ],
    },
  ],
  education: {
    degree: 'B.Tech in Computer Science & Engineering',
    institution: 'Indian Institute of Technology, Roorkee',
    details: "GPA 8.9 / 10.0 · Dean's Academic Merit List · Distributed Systems & HCI",
    period: 'Class of 2019',
  },
  educations: [
    {
      degree: 'B.Tech in Computer Science & Engineering',
      institution: 'Indian Institute of Technology, Roorkee',
      details: "GPA 8.9 / 10.0 · Dean's Academic Merit List · Distributed Systems & HCI",
      period: 'Class of 2019',
      highlights: [],
    },
  ],
  projects: [
    {
      id: 'analytics',
      title: 'Analytics Dashboard',
      image: '/images/project_analytics.jpg',
      shortDescription:
        'Real-time product telemetry & funnel metrics built with React, Node.js, and SQL.',
      description:
        'Real-time product telemetry platform tracking retention cohorts, conversion funnels, and API latency with sub-second filtering.',
      stack: ['React', 'Node.js', 'SQL'],
      demoHref: '#demo-analytics',
      githubUrl: 'https://github.com',
    },
    {
      id: 'career',
      title: 'Career Platform',
      image: '/images/project_career.jpg',
      shortDescription:
        'AI-assisted job matching & candidate tracking powered by Python, React, and MongoDB.',
      description:
        'Intelligent talent discovery and skill-matching portal connecting software engineers with verified engineering teams.',
      stack: ['Python', 'React', 'MongoDB'],
      demoHref: '#demo-career',
      githubUrl: 'https://github.com',
    },
  ],
  achievements: [
    {
      icon: 'award',
      title: 'AWS Solutions Architect',
      description: 'Certified Associate · Cloud Infrastructure & Serverless',
    },
    {
      icon: 'trophy',
      title: 'FinTech Hack Winner',
      description: '1st Place among 140+ teams for real-time fraud scoring API',
    },
    {
      icon: 'git-pull-request',
      title: 'Open Source Maintainer',
      description: '1.8k+ GitHub stars across React tooling',
    },
  ],
  positions: [],
};

export function formatFileSize(bytes) {
  const mb = bytes / (1024 * 1024);
  if (mb >= 0.1) {
    return `${mb.toFixed(1)} MB`;
  }
  const kb = Math.max(1, Math.round(bytes / 1024));
  return `${kb} KB`;
}

/**
 * Maps a backend `portfolios` row (validated ProfileSchema) strictly to the frontend view model
 * without substituting any hardcoded sample data for missing sections.
 */
export function mapBackendPortfolioToView(row) {
  const data = row?.data || {};
  const links = Array.isArray(data.contact?.links) ? data.contact.links : [];
  const githubLink = links.find((l) => l.kind === 'github')?.url || '';
  const linkedinLink = links.find((l) => l.kind === 'linkedin')?.url || '';

  const allSkills = (data.skills || []).flatMap((g) => g.items || []);
  const skillGroups = (data.skills || []).map((g, idx) => ({
    category: g.category || 'Skills',
    icon: idx === 0 ? 'layout' : idx === 1 ? 'server' : 'database',
    skills: g.items || [],
  }));

  const experience = (data.experience || []).map((exp) => ({
    title: exp.role || '',
    company: exp.organization || '',
    period:
      exp.startDate && exp.endDate
        ? `${exp.startDate} — ${exp.endDate}`
        : exp.startDate
        ? `${exp.startDate} — Present`
        : exp.endDate || '',
    location: exp.location || '',
    isCurrent: !exp.endDate || /present|current/i.test(exp.endDate),
    bullets: exp.highlights || [],
  }));

  const educations = (data.education || []).map((edu) => ({
    degree: [edu.degree, edu.field].filter(Boolean).join(' in ') || edu.institution,
    institution: edu.institution,
    details: [edu.grade, ...(edu.highlights || [])].filter(Boolean).join(' · '),
    period: [edu.startDate, edu.endDate].filter(Boolean).join(' — '),
    highlights: edu.highlights || [],
  }));
  const education = educations[0] || null;

  const projects = (data.projects || []).map((p, idx) => ({
    id: `proj-${idx}`,
    title: p.name,
    image: null,
    shortDescription: p.description || (p.highlights && p.highlights[0]) || '',
    description: p.description || (p.highlights && p.highlights[0]) || '',
    stack: p.techStack || [],
    demoHref: p.link || '',
    githubUrl: p.repo || '',
    highlights: p.highlights || [],
  }));

  const achievements = [
    ...(data.certifications || []).map((c) => ({
      icon: 'award',
      title: c.name,
      description: [c.issuer, c.date].filter(Boolean).join(' · ') || 'Certification',
    })),
    ...(data.achievements || []).map((a) => ({
      icon: 'trophy',
      title: a,
      description: 'Achievement',
    })),
  ];

  const positions = (data.positions || []).map((pos) => ({
    title: pos.title,
    organization: pos.organization || '',
    period:
      pos.startDate && pos.endDate
        ? `${pos.startDate} — ${pos.endDate}`
        : pos.startDate || pos.endDate || '',
    bullets: pos.highlights || [],
  }));

  const derivedSlug = (data.name || 'portfolio')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);

  return {
    name: data.name || 'Portfolio',
    role: data.headline || '',
    availability: data.contact?.location ? `Based in ${data.contact.location}` : '',
    tagline: data.about || data.headline || '',
    email: data.contact?.email || '',
    phone: data.contact?.phone || '',
    location: data.contact?.location || '',
    githubUrl: githubLink,
    linkedinUrl: linkedinLink,
    links,
    avatarUrl: '',
    slug: row.slug || (derivedSlug.length >= 3 ? derivedSlug : 'my-portfolio'),
    about: data.about ? [data.about] : [],
    coreSkills: allSkills.slice(0, 12),
    skillGroups,
    experience,
    education,
    educations,
    projects,
    achievements,
    positions,
    rawProfile: data,
    meta: row.meta || {},
    isPublished: Boolean(row.is_published),
    viewCount: row.view_count || 0,
  };
}

export function mapFrontendThemeToBackend(themeId) {
  if (themeId === 'editorial') return 'editorial';
  if (themeId === 'bento' || themeId === 'developer') return 'developer';
  return 'minimal';
}

export function mapBackendThemeToFrontend(themeId) {
  if (themeId === 'editorial') return 'editorial';
  if (themeId === 'developer') return 'bento';
  return 'linear';
}
