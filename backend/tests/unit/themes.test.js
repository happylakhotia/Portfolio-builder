import { describe, it, expect } from 'vitest';
import { renderPortfolioHtml } from '../../src/shared/themes/index.js';

const sampleProfile = {
  name: 'Aarav Mehta',
  headline: 'Full Stack Developer',
  about: 'Building developer tools and reliable backend systems.',
  contact: {
    email: 'aarav@example.edu',
    phone: '+91 98765 43210',
    location: 'Roorkee, India',
    links: [{ label: 'GitHub', url: 'https://github.com/aarav', kind: 'github' }],
  },
  education: [
    {
      institution: 'IIT Roorkee',
      degree: 'B.Tech',
      field: 'Computer Science',
      startDate: '2022',
      endDate: '2026',
      grade: '8.9/10',
      highlights: [],
    },
  ],
  experience: [
    {
      organization: 'CloudPulse',
      role: 'Software Engineer Intern',
      type: 'internship',
      location: 'Remote',
      startDate: 'May 2024',
      endDate: 'Aug 2024',
      highlights: ['Built real-time dashboard components in React.'],
    },
  ],
  projects: [
    {
      name: 'CodeSync',
      description: 'Collaborative code editor',
      techStack: ['React', 'Node.js'],
      link: 'https://codesync.example.com',
      repo: 'https://github.com/aarav/codesync',
      highlights: [],
    },
  ],
  skills: [{ category: 'Languages', items: ['JavaScript', 'Python'] }],
  certifications: [],
  achievements: ['Winner, Smart India Hackathon 2024'],
  positions: [],
};

describe('shared HTML themes', () => {
  it.each(['minimal', 'developer', 'editorial'])(
    'renders %s theme with SEO, JSON-LD, sticky nav, and no empty sections',
    (theme) => {
      const html = renderPortfolioHtml(sampleProfile, {
        theme,
        accent_color: '#3525cd',
        canonicalUrl: 'http://localhost:5000/p/aarav-mehta',
      });

      expect(html).toContain('<!DOCTYPE html>');
      expect(html).toContain('Aarav Mehta');
      expect(html).toContain('application/ld+json');
      expect(html).toContain('prefers-color-scheme');
      expect(html).toContain('@media print');
      expect(html).toContain('href="#top"');
      // Empty sections (certifications, positions) must not render
      expect(html).not.toContain('id="certifications"');
      expect(html).not.toContain('id="positions"');
    }
  );

  it('escapes XSS payloads in profile text and blocks unsafe URL protocols', () => {
    const malicious = {
      ...sampleProfile,
      name: '<script>alert(1)</script>',
      about: '<img src=x onerror=alert(2)>',
      contact: {
        email: 'safe@example.com',
        phone: null,
        location: null,
        links: [{ label: 'Evil', url: 'javascript:alert(3)', kind: 'other' }],
      },
      projects: [
        {
          name: 'XSS Project',
          description: 'Desc',
          techStack: [],
          link: 'javascript:alert(4)',
          repo: 'data:text/html,<script>alert(5)</script>',
          highlights: [],
        },
      ],
    };

    const html = renderPortfolioHtml(malicious, { theme: 'minimal' });

    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).not.toContain('javascript:alert');
    expect(html).not.toContain('data:text/html');
  });
});

