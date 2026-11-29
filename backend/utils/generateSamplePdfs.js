const fs = require('fs');
const path = require('path');

const escapePdfText = (text) => {
  return String(text)
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
};

/**
 * Generates a valid single-page PDF 1.4 document with clean academic notes layout.
 */
const buildPdfBuffer = ({ title, subject, department, semester, author, lines }) => {
  const streamCommands = [];

  // Header banner
  streamCommands.push('0.11 0.31 0.85 rg');
  streamCommands.push('48 730 516 52 re f');

  streamCommands.push('BT');
  streamCommands.push('/F2 16 Tf');
  streamCommands.push('1 1 1 rg');
  streamCommands.push('62 758 Td');
  streamCommands.push(`(${escapePdfText(title)}) Tj`);
  streamCommands.push('0 -18 Td');
  streamCommands.push('/F1 10 Tf');
  streamCommands.push(
    `(${escapePdfText(`StudyShare Academic Notes  |  ${subject}  |  ${department} (Sem ${semester})`)}) Tj`
  );
  streamCommands.push('ET');

  // Author metadata line
  streamCommands.push('BT');
  streamCommands.push('/F1 10 Tf');
  streamCommands.push('0.35 0.40 0.48 rg');
  streamCommands.push('48 708 Td');
  streamCommands.push(`(${escapePdfText(`Prepared by: ${author}  |  Verified Study Material`)}) Tj`);
  streamCommands.push('ET');

  // Divider line
  streamCommands.push('0.85 0.88 0.93 RG');
  streamCommands.push('1 w');
  streamCommands.push('48 698 m 564 698 l S');

  // Body lines
  streamCommands.push('BT');
  streamCommands.push('0.12 0.16 0.24 rg');
  let y = 674;
  for (const line of lines) {
    if (y < 70) break;
    if (line.startsWith('## ')) {
      streamCommands.push('/F2 12 Tf');
      streamCommands.push('0.11 0.31 0.85 rg');
      streamCommands.push(`1 0 0 1 48 ${y} Tm`);
      streamCommands.push(`(${escapePdfText(line.slice(3))}) Tj`);
      y -= 20;
    } else if (line.trim() === '') {
      y -= 10;
    } else {
      streamCommands.push('/F1 10.5 Tf');
      streamCommands.push('0.15 0.20 0.28 rg');
      streamCommands.push(`1 0 0 1 48 ${y} Tm`);
      streamCommands.push(`(${escapePdfText(line)}) Tj`);
      y -= 16;
    }
  }
  streamCommands.push('ET');

  // Footer
  streamCommands.push('BT');
  streamCommands.push('/F1 9 Tf');
  streamCommands.push('0.45 0.50 0.58 rg');
  streamCommands.push('48 36 Td');
  streamCommands.push('(Generated for StudyShare - Student Notes Sharing Platform) Tj');
  streamCommands.push('ET');

  const contentStream = streamCommands.join('\n');
  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
    `6 0 obj\n<< /Length ${Buffer.byteLength(contentStream, 'utf8')} >>\nstream\n${contentStream}\nendstream\nendobj\n`,
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [0];

  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += obj;
  }

  const xrefStart = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;

  return Buffer.from(pdf, 'utf8');
};

const writeSamplePdfFile = (uploadsDir, filename, noteMeta) => {
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  const buffer = buildPdfBuffer(noteMeta);
  const fullPath = path.join(uploadsDir, filename);
  fs.writeFileSync(fullPath, buffer);
  return {
    fileUrl: `/uploads/${filename}`,
    fileSize: buffer.length,
    fileName: filename,
  };
};

module.exports = {
  buildPdfBuffer,
  writeSamplePdfFile,
};
