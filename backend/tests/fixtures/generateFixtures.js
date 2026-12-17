import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PDFDocument, StandardFonts, PDFName, PDFString } from 'pdf-lib';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function addUriAnnotation(pdfDoc, page, rect, url) {
  const linkAnnot = pdfDoc.context.obj({
    Type: 'Annot',
    Subtype: 'Link',
    Rect: rect,
    Border: [0, 0, 0],
    A: {
      Type: 'Action',
      S: 'URI',
      URI: PDFString.of(url),
    },
  });
  const ref = pdfDoc.context.register(linkAnnot);
  const existing = page.node.get(PDFName.of('Annots'));
  if (existing) {
    existing.push(ref);
  } else {
    page.node.set(PDFName.of('Annots'), pdfDoc.context.obj([ref]));
  }
}

async function createSimpleTextPdf(lines, links = []) {
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const page = pdfDoc.addPage([612, 792]);
  let y = 740;

  for (const line of lines) {
    page.drawText(line, { x: 50, y, size: 11, font });
    y -= 18;
  }

  for (const link of links) {
    page.drawText(link.label, { x: link.x, y: link.y, size: 11, font });
    addUriAnnotation(pdfDoc, page, [link.x, link.y - 2, link.x + 80, link.y + 12], link.url);
  }

  return Buffer.from(await pdfDoc.save());
}

async function createTwoColumnPdf() {
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const page = pdfDoc.addPage([612, 792]);

  page.drawText('PRIYA NAIR', { x: 50, y: 740, size: 16, font });
  page.drawText('Backend Systems Engineer', { x: 50, y: 720, size: 11, font });

  const leftCol = [
    'SKILLS',
    'Languages: Go, Python, JavaScript',
    'Databases: PostgreSQL, Redis',
    'EDUCATION',
    'NIT Surathkal - B.Tech IT',
    '2017 - 2021',
  ];
  let ly = 680;
  for (const line of leftCol) {
    page.drawText(line, { x: 50, y: ly, size: 10, font });
    ly -= 18;
  }

  const rightCol = [
    'EXPERIENCE',
    'Senior Engineer - FinScale Tech | 2022 - Present',
    '- Built distributed payment ledger handling 5k req/s',
    'PROJECTS',
    'QueryPulse | Go, Postgres',
    '- Low-latency SQL query analyzer',
  ];
  let ry = 680;
  for (const line of rightCol) {
    page.drawText(line, { x: 310, y: ry, size: 10, font });
    ry -= 18;
  }

  page.drawText('GitHub', { x: 50, y: 700, size: 10, font });
  addUriAnnotation(pdfDoc, page, [50, 698, 95, 712], 'https://github.com/priyanair-dev');

  return Buffer.from(await pdfDoc.save());
}

async function createImageOnlyPdf() {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.addPage([612, 792]);
  return Buffer.from(await pdfDoc.save());
}

async function createTooManyPagesPdf() {
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  for (let i = 1; i <= 7; i += 1) {
    const page = pdfDoc.addPage([612, 792]);
    page.drawText(`Synthetic Resume Page ${i} - Experience and Projects`, {
      x: 50,
      y: 720,
      size: 12,
      font,
    });
  }
  return Buffer.from(await pdfDoc.save());
}

export async function ensureFixtures() {
  const fresherBuf = await createSimpleTextPdf(
    [
      'AARAV MEHTA',
      'Computer Science Undergraduate | Full Stack Developer',
      'aarav.mehta@example.edu | +91 98765 43210',
      'SUMMARY',
      'Final-year CS student building developer tools and web applications.',
      'EDUCATION',
      'IIT Roorkee | B.Tech | Computer Science | 2022 - 2026 | CGPA 8.9/10',
      'PROJECTS',
      'CodeSync | React, Node.js, WebSockets',
      '- Real-time collaborative code editor for interview practice.',
      'CampusEvents | Python, FastAPI, PostgreSQL',
      '- Event discovery portal used by 2,400 students.',
      'TECHNICAL SKILLS',
      'Languages: JavaScript, Python, C++',
      'Frameworks: React, Express, FastAPI',
      'POSITIONS OF RESPONSIBILITY',
      'Technical Lead | ACM Student Chapter | 2024 - 2025',
      '- Organized annual 36-hour hackathon with 400 participants.',
      'ACHIEVEMENTS',
      '- Winner, Smart India Hackathon 2024 Regional Finals',
    ],
    [
      { label: 'GitHub', x: 50, y: 704, url: 'https://github.com/aarav-mehta-synthetic' },
      { label: 'LinkedIn', x: 140, y: 704, url: 'https://linkedin.com/in/aarav-mehta-synthetic' },
    ]
  );

  const experiencedBuf = await createSimpleTextPdf(
    [
      'ROHAN KAPOOR',
      'Staff Software Engineer',
      'rohan.kapoor@example.com | +1 415 555 0192',
      'EXPERIENCE',
      'Staff Software Engineer - CloudPulse Inc | Jan 2022 - Present',
      '- Led migration to event-driven telemetry pipeline reducing p99 latency by 48%.',
      'Software Engineer - GridWorks Labs | Jun 2019 - Dec 2021',
      '- Built multi-tenant billing service in Node.js and PostgreSQL.',
      'SKILLS',
      'Backend: Node.js, Go, PostgreSQL, Redis, Kafka',
      'Frontend: React, Tailwind CSS',
      'CERTIFICATIONS',
      'AWS Solutions Architect Associate | Amazon Web Services | 2023',
      'EDUCATION',
      'Delhi Technological University | B.Tech Software Engineering | 2015 - 2019',
    ],
    [{ label: 'GitHub', x: 50, y: 704, url: 'https://github.com/rohan-kapoor-synthetic' }]
  );

  const twoColBuf = await createTwoColumnPdf();
  const imageOnlyBuf = await createImageOnlyPdf();
  const tooManyPagesBuf = await createTooManyPagesPdf();

  fs.writeFileSync(path.join(__dirname, 'fresher-resume.pdf'), fresherBuf);
  fs.writeFileSync(path.join(__dirname, 'experienced-resume.pdf'), experiencedBuf);
  fs.writeFileSync(path.join(__dirname, 'two-column-resume.pdf'), twoColBuf);
  fs.writeFileSync(path.join(__dirname, 'image-only.pdf'), imageOnlyBuf);
  fs.writeFileSync(path.join(__dirname, 'too-many-pages.pdf'), tooManyPagesBuf);
  fs.writeFileSync(
    path.join(__dirname, 'not-a-pdf.pdf'),
    Buffer.from('This is plain text pretending to be a PDF.')
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await ensureFixtures();
  console.log('Generated synthetic test fixtures in', __dirname);
}

