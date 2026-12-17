import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowDown,
  Layout,
  Server,
  Database,
  GraduationCap,
  ExternalLink,
  Award,
  Trophy,
  GitPullRequest,
  Mail,
  Phone,
  Globe,
  Code2,
  Upload,
} from 'lucide-react';
import { usePortfolio } from '../context/usePortfolio';

function GitHubIcon({ className = 'w-4 h-4' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
      <path d="M9 18c-4.51 2-5-2-7-2" />
    </svg>
  );
}

function LinkedInIcon({ className = 'w-4 h-4' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect width="4" height="12" x="2" y="9" />
      <circle cx="4" cy="4" r="2" />
    </svg>
  );
}

function LinkKindIcon({ kind, className = 'w-4 h-4' }) {
  if (kind === 'github') return <GitHubIcon className={className} />;
  if (kind === 'linkedin') return <LinkedInIcon className={className} />;
  if (kind === 'leetcode') return <Code2 className={className} strokeWidth={1.75} />;
  return <Globe className={className} strokeWidth={1.75} />;
}

const SKILL_ICONS = {
  layout: Layout,
  server: Server,
  database: Database,
};

const ACHIEVEMENT_ICONS = {
  award: Award,
  trophy: Trophy,
  'git-pull-request': GitPullRequest,
};

export default function GeneratedPortfolio() {
  const { portfolio, selectedTemplate, visibleSections } = usePortfolio();
  const location = useLocation();

  useEffect(() => {
    if (location.hash) {
      const target = document.getElementById(location.hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
      }
    } else {
      window.scrollTo(0, 0);
    }
  }, [location.hash]);

  if (!portfolio) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-light-surface text-light-on-surface px-page-margin">
        <div className="max-w-md w-full bg-light-surface-container-lowest border border-light-outline-variant/70 rounded-xl p-8 shadow-sm text-center flex flex-col items-center gap-4">
          <h1 className="font-headline text-headline-md text-light-on-surface">
            No portfolio generated yet
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Upload a PDF resume to preview your full-page developer portfolio.
          </p>
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-DEFAULT bg-gradient-to-r from-light-primary to-accent-blue text-light-on-primary font-label text-label-lg"
          >
            <Upload className="w-4 h-4" strokeWidth={1.75} />
            <span>Upload Resume PDF</span>
          </Link>
        </div>
      </div>
    );
  }

  const isEditorial = selectedTemplate === 'editorial';
  const isBento = selectedTemplate === 'bento';

  const cardSurfaceClass = isBento
    ? 'bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-xl shadow-sm'
    : isEditorial
    ? 'bg-light-surface-container-lowest border border-light-outline-variant rounded-DEFAULT shadow-sm'
    : 'bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-lg shadow-sm';

  const initials = (portfolio.name || 'P')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join('');

  const educations =
    portfolio.educations?.length > 0
      ? portfolio.educations
      : portfolio.education
      ? [portfolio.education]
      : [];

  const allLinks =
    portfolio.links?.length > 0
      ? portfolio.links
      : [
          ...(portfolio.githubUrl
            ? [{ label: 'GitHub', url: portfolio.githubUrl, kind: 'github' }]
            : []),
          ...(portfolio.linkedinUrl
            ? [{ label: 'LinkedIn', url: portfolio.linkedinUrl, kind: 'linkedin' }]
            : []),
        ];

  return (
    <div
      className={`min-h-screen flex flex-col text-light-on-surface ${
        isBento ? 'bg-light-surface-container-low/60' : 'bg-light-surface'
      }`}
    >
      {/* Portfolio Header */}
      <header className="sticky top-0 z-40 bg-light-surface/95 backdrop-blur-sm border-b border-light-outline-variant/50">
        <div className="max-w-5xl mx-auto px-page-margin h-16 flex items-center justify-between gap-4">
          <a href="#top" className="inline-flex items-center gap-2.5">
            {portfolio.avatarUrl ? (
              <img
                src={portfolio.avatarUrl}
                alt={portfolio.name}
                className="w-8 h-8 rounded-full object-cover border border-light-outline-variant/60"
              />
            ) : (
              <span className="w-8 h-8 rounded-full bg-light-surface-container-low border border-light-outline-variant/60 text-light-primary font-headline text-label-sm flex items-center justify-center">
                {initials}
              </span>
            )}
            <span className="font-headline text-title-md text-light-on-surface">
              {portfolio.name}
            </span>
          </a>

          <nav aria-label="Portfolio sections" className="hidden md:flex items-center gap-6">
            {portfolio.about.length > 0 && (
              <a
                href="#about"
                className="font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface"
              >
                About
              </a>
            )}
            {visibleSections.skills && portfolio.skillGroups.length > 0 && (
              <a
                href="#skills"
                className="font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface"
              >
                Skills
              </a>
            )}
            {visibleSections.experience && portfolio.experience.length > 0 && (
              <a
                href="#experience"
                className="font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface"
              >
                Experience
              </a>
            )}
            {educations.length > 0 && (
              <a
                href="#education"
                className="font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface"
              >
                Education
              </a>
            )}
            {portfolio.projects.length > 0 && (
              <a
                href="#projects"
                className="font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface"
              >
                Projects
              </a>
            )}
            <a
              href="#contact"
              className="font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface"
            >
              Contact
            </a>
          </nav>

          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-DEFAULT bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low transition-colors duration-state-change"
          >
            <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
            <span className="font-label text-label-sm">Dashboard</span>
          </Link>
        </div>
      </header>

      <main
        id="top"
        className="flex-1 max-w-5xl mx-auto w-full px-page-margin py-12 md:py-20 flex flex-col gap-20"
      >
        {/* Hero Section */}
        <section className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-8 flex flex-col gap-5">
            {portfolio.availability && (
              <div className="inline-flex items-center gap-2 self-start px-3 py-1 rounded-full bg-light-surface-container-low border border-light-outline-variant/60">
                <span className="w-2 h-2 rounded-full bg-success" />
                <span className="font-label text-label-sm text-light-on-surface">
                  {portfolio.availability}
                </span>
              </div>
            )}

            <div className="flex flex-col gap-2">
              <h1 className="font-headline text-display-lg-mobile md:text-display-lg text-light-on-surface">
                {portfolio.name}
              </h1>
              {portfolio.role && (
                <p
                  className={`text-light-primary ${
                    isEditorial
                      ? 'font-mono text-title-lg'
                      : 'font-headline text-headline-md'
                  }`}
                >
                  {portfolio.role}
                </p>
              )}
            </div>

            {portfolio.tagline && (
              <p className="font-body text-body-lg text-light-on-surface-variant max-w-prose">
                {portfolio.tagline}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              {portfolio.projects.length > 0 && (
                <a
                  href="#projects"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-DEFAULT bg-gradient-to-r from-light-primary to-accent-blue text-light-on-primary shadow-sm hover:opacity-95 transition-opacity duration-state-change"
                >
                  <span className="font-label text-label-lg">View Projects</span>
                  <ArrowDown className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                </a>
              )}
              <a
                href="#contact"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-DEFAULT bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low transition-colors duration-state-change"
              >
                <span className="font-label text-label-lg">Contact Me</span>
              </a>

              {allLinks.length > 0 && (
                <div className="flex items-center gap-2 pl-1">
                  {allLinks.slice(0, 4).map((link) => (
                    <a
                      key={link.url}
                      href={link.url}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={link.label}
                      title={link.label}
                      className="inline-flex items-center justify-center w-10 h-10 rounded-DEFAULT bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface-variant hover:text-light-on-surface transition-colors duration-state-change"
                    >
                      <LinkKindIcon kind={link.kind} className="w-4 h-4" />
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="md:col-span-4 flex justify-start md:justify-end">
            {portfolio.avatarUrl ? (
              <div className="w-48 h-48 md:w-56 md:h-56 rounded-xl overflow-hidden border border-light-outline-variant/60 shadow-sm bg-light-surface-container-lowest p-1.5">
                <img
                  src={portfolio.avatarUrl}
                  alt={`${portfolio.name} portrait`}
                  className="w-full h-full object-cover rounded-lg"
                />
              </div>
            ) : (
              <div className="w-40 h-40 md:w-48 md:h-48 rounded-xl border border-light-outline-variant/60 shadow-sm bg-light-surface-container-lowest flex items-center justify-center">
                <span className="font-headline text-display-lg text-light-primary">
                  {initials}
                </span>
              </div>
            )}
          </div>
        </section>

        {/* About Me */}
        {portfolio.about.length > 0 && (
          <section
            id="about"
            className="border-t border-light-outline-variant/50 pt-12 grid grid-cols-1 md:grid-cols-12 gap-6"
          >
            <div className="md:col-span-4">
              {isEditorial && (
                <span className="block font-mono text-mono-sm text-light-primary mb-1">
                  01 / ABOUT
                </span>
              )}
              <h2 className="font-headline text-headline-md text-light-on-surface">
                About Me
              </h2>
            </div>
            <div className="md:col-span-8 flex flex-col gap-4">
              {portfolio.about.map((para, idx) => (
                <p key={idx} className="font-body text-body-lg text-light-on-surface-variant">
                  {para}
                </p>
              ))}
            </div>
          </section>
        )}

        {/* Technical Skills */}
        {visibleSections.skills && portfolio.skillGroups.length > 0 && (
          <section
            id="skills"
            className="border-t border-light-outline-variant/50 pt-12 flex flex-col gap-8"
          >
            <div>
              {isEditorial && (
                <span className="block font-mono text-mono-sm text-light-primary mb-1">
                  02 / STACK
                </span>
              )}
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Technical Skills
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant mt-1">
                Core languages, frameworks, and data systems.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
              {portfolio.skillGroups.map((group) => {
                const Icon = SKILL_ICONS[group.icon] || Layout;
                return (
                  <article
                    key={group.category}
                    className={`${cardSurfaceClass} p-gutter-lg flex flex-col gap-4 h-full`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="w-8 h-8 rounded-DEFAULT bg-light-surface-container-low text-light-primary flex items-center justify-center">
                        <Icon className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                      </span>
                      <h3 className="font-title text-title-md text-light-on-surface">
                        {group.category}
                      </h3>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {group.skills.map((skill) => (
                        <span
                          key={skill}
                          className="px-3 py-1 rounded-full bg-light-surface-container-low border border-light-outline-variant/50 font-mono text-mono-sm text-light-on-surface"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* Experience Timeline */}
        {visibleSections.experience && portfolio.experience.length > 0 && (
          <section
            id="experience"
            className="border-t border-light-outline-variant/50 pt-12 flex flex-col gap-8"
          >
            <div>
              {isEditorial && (
                <span className="block font-mono text-mono-sm text-light-primary mb-1">
                  03 / TIMELINE
                </span>
              )}
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Experience
              </h2>
            </div>

            <div className="flex flex-col gap-6 border-l-2 border-light-outline-variant/60 pl-6">
              {portfolio.experience.map((exp, idx) => (
                <article
                  key={`${exp.title}-${exp.company}-${idx}`}
                  className={`relative ${cardSurfaceClass} p-gutter-lg flex flex-col gap-3`}
                >
                  <span
                    className={`absolute -left-[31px] top-6 w-3 h-3 rounded-full ring-4 ring-light-surface ${
                      exp.isCurrent ? 'bg-light-primary' : 'bg-light-outline-variant'
                    }`}
                  />
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h3 className="font-title text-title-lg text-light-on-surface">
                        {exp.title}
                      </h3>
                      <p className="font-label text-label-lg text-light-primary">
                        {exp.company}
                      </p>
                    </div>
                    {exp.period && (
                      <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                        {exp.period}
                      </span>
                    )}
                  </div>
                  {exp.bullets?.length > 0 && (
                    <ul className="list-disc pl-5 flex flex-col gap-1.5 text-body-md text-light-on-surface-variant">
                      {exp.bullets.map((bullet) => (
                        <li key={bullet}>{bullet}</li>
                      ))}
                    </ul>
                  )}
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Education (supports multiple degrees/institutions) */}
        {educations.length > 0 && (
          <section
            id="education"
            className="border-t border-light-outline-variant/50 pt-12 flex flex-col gap-6"
          >
            <div>
              {isEditorial && (
                <span className="block font-mono text-mono-sm text-light-primary mb-1">
                  04 / EDUCATION
                </span>
              )}
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Education
              </h2>
            </div>

            <div className="flex flex-col gap-4">
              {educations.map((edu, idx) => (
                <article
                  key={`${edu.institution}-${idx}`}
                  className={`${cardSurfaceClass} p-gutter-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4`}
                >
                  <div className="flex items-start gap-4">
                    <span className="w-10 h-10 rounded-DEFAULT bg-light-surface-container-low text-light-primary flex items-center justify-center shrink-0">
                      <GraduationCap className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="font-title text-title-lg text-light-on-surface">
                        {edu.degree}
                      </h3>
                      <p className="font-body text-body-md text-light-on-surface-variant">
                        {edu.institution}
                      </p>
                      {edu.details && (
                        <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
                          {edu.details}
                        </p>
                      )}
                    </div>
                  </div>
                  {edu.period && (
                    <span className="font-mono text-mono-md text-light-on-surface-variant tabular-nums shrink-0">
                      {edu.period}
                    </span>
                  )}
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Featured Projects */}
        {portfolio.projects.length > 0 && (
          <section
            id="projects"
            className="border-t border-light-outline-variant/50 pt-12 flex flex-col gap-8"
          >
            <div>
              {isEditorial && (
                <span className="block font-mono text-mono-sm text-light-primary mb-1">
                  05 / PROJECTS
                </span>
              )}
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Featured Projects
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant mt-1">
                Selected applications and technical work.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
              {portfolio.projects.map((proj) => (
                <article
                  key={proj.id}
                  className={`${cardSurfaceClass} overflow-hidden flex flex-col justify-between h-full`}
                >
                  <div>
                    {proj.image && (
                      <img
                        src={proj.image}
                        alt={`${proj.title} preview`}
                        className="w-full aspect-video object-cover border-b border-light-outline-variant/50"
                      />
                    )}
                    <div className="p-gutter-lg flex flex-col gap-3">
                      <h3 className="font-title text-title-lg text-light-on-surface">
                        {proj.title}
                      </h3>
                      {proj.description && (
                        <p className="font-body text-body-md text-light-on-surface-variant">
                          {proj.description}
                        </p>
                      )}
                      {proj.highlights?.length > 0 && proj.highlights[0] !== proj.description && (
                        <ul className="list-disc pl-5 flex flex-col gap-1 text-body-sm text-light-on-surface-variant">
                          {proj.highlights.map((h) => (
                            <li key={h}>{h}</li>
                          ))}
                        </ul>
                      )}
                      {proj.stack?.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          {proj.stack.map((tech) => (
                            <span
                              key={tech}
                              className="px-2.5 py-0.5 rounded-full bg-light-surface-container-low font-mono text-mono-sm text-light-on-surface"
                            >
                              {tech}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                  {(proj.demoHref || proj.githubUrl) && (
                    <footer className="px-gutter-lg py-4 border-t border-light-outline-variant/40 flex items-center gap-5">
                      {proj.demoHref && (
                        <a
                          href={proj.demoHref}
                          target={proj.demoHref.startsWith('http') ? '_blank' : undefined}
                          rel={proj.demoHref.startsWith('http') ? 'noreferrer' : undefined}
                          className="inline-flex items-center gap-1.5 font-label text-label-md text-light-primary hover:underline"
                        >
                          <ExternalLink className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                          <span>Live Demo</span>
                        </a>
                      )}
                      {proj.githubUrl && (
                        <a
                          href={proj.githubUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface"
                        >
                          <GitHubIcon className="w-4 h-4" />
                          <span>GitHub</span>
                        </a>
                      )}
                    </footer>
                  )}
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Positions of Responsibility */}
        {portfolio.positions?.length > 0 && (
          <section
            id="positions"
            className="border-t border-light-outline-variant/50 pt-12 flex flex-col gap-6"
          >
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Positions of Responsibility
            </h2>
            <div className="flex flex-col gap-4">
              {portfolio.positions.map((pos, idx) => (
                <article
                  key={`${pos.title}-${idx}`}
                  className={`${cardSurfaceClass} p-gutter-lg flex flex-col gap-2`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h3 className="font-title text-title-lg text-light-on-surface">
                        {pos.title}
                      </h3>
                      {pos.organization && (
                        <p className="font-label text-label-md text-light-primary">
                          {pos.organization}
                        </p>
                      )}
                    </div>
                    {pos.period && (
                      <span className="font-mono text-mono-sm text-light-on-surface-variant">
                        {pos.period}
                      </span>
                    )}
                  </div>
                  {pos.bullets?.length > 0 && (
                    <ul className="list-disc pl-5 flex flex-col gap-1 text-body-md text-light-on-surface-variant">
                      {pos.bullets.map((b) => (
                        <li key={b}>{b}</li>
                      ))}
                    </ul>
                  )}
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Achievements & Certifications */}
        {visibleSections.achievements && portfolio.achievements.length > 0 && (
          <section
            id="achievements"
            className="border-t border-light-outline-variant/50 pt-12 flex flex-col gap-6"
          >
            <div>
              {isEditorial && (
                <span className="block font-mono text-mono-sm text-light-primary mb-1">
                  06 / RECOGNITION
                </span>
              )}
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Achievements &amp; Certifications
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
              {portfolio.achievements.map((item, idx) => {
                const Icon = ACHIEVEMENT_ICONS[item.icon] || Award;
                return (
                  <article
                    key={`${item.title}-${idx}`}
                    className={`${cardSurfaceClass} p-gutter-lg flex flex-col gap-2.5 h-full`}
                  >
                    <span className="w-9 h-9 rounded-DEFAULT bg-light-surface-container-low text-light-primary flex items-center justify-center">
                      <Icon className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                    </span>
                    <h3 className="font-title text-title-md text-light-on-surface">
                      {item.title}
                    </h3>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      {item.description}
                    </p>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* Contact Section (renders email, phone, and all links) */}
        <section id="contact" className="border-t border-light-outline-variant/50 pt-12 pb-8">
          <div className="bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-xl p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-sm">
            <div className="flex flex-col gap-2">
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Let&#39;s build something together
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                {portfolio.location
                  ? `Based in ${portfolio.location} · Open to engineering roles and collaboration.`
                  : 'Open to engineering roles and technical collaboration.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {portfolio.email && (
                <a
                  href={`mailto:${portfolio.email}`}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-DEFAULT bg-gradient-to-r from-light-primary to-accent-blue text-light-on-primary shadow-sm hover:opacity-95 transition-opacity duration-state-change"
                >
                  <Mail className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                  <span className="font-label text-label-md">{portfolio.email}</span>
                </a>
              )}
              {portfolio.phone && (
                <a
                  href={`tel:${portfolio.phone.replace(/\s+/g, '')}`}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-DEFAULT border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low transition-colors duration-state-change"
                >
                  <Phone className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                  <span className="font-label text-label-md">{portfolio.phone}</span>
                </a>
              )}
              {allLinks.map((link) => (
                <a
                  key={link.url}
                  href={link.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-DEFAULT border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low transition-colors duration-state-change"
                >
                  <LinkKindIcon kind={link.kind} className="w-4 h-4" />
                  <span className="font-label text-label-md">{link.label}</span>
                </a>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-light-outline-variant/50 py-6">
        <div className="max-w-5xl mx-auto px-page-margin flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="font-body text-body-sm text-light-on-surface-variant">
            © 2026 {portfolio.name}. All rights reserved.
          </p>
          <Link to="/" className="font-label text-label-sm text-light-primary hover:underline">
            Built with Portfolify
          </Link>
        </div>
      </footer>
    </div>
  );
}
