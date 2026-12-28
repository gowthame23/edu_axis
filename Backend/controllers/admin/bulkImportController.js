import User from '../../models/User.js';
import Course from '../../models/Course.js';

const parseCSVLine = (line) => {
  const values = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    const nextChar = line[i + 1];

    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (char === ',' && !inQuotes) {
      values.push(current.trim());
      current = '';
      continue;
    }

    current += char;
  }

  values.push(current.trim());
  return values;
};

const parseCSVBuffer = (buffer) => {
  const csvText = buffer.toString('utf8').replace(/^\uFEFF/, '');
  const lines = csvText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    return [];
  }

  const headers = parseCSVLine(lines[0]).map((h) => h.toLowerCase().trim());
  const records = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCSVLine(lines[i]);
    const row = {};
    headers.forEach((header, idx) => {
      row[header] = (cols[idx] || '').trim();
    });
    records.push(row);
  }

  return records;
};

export const bulkImportCSV = async (req, res) => {
  try {
    const { type = 'students' } = req.body;
    const importType = String(type).toLowerCase();

    if (!['students', 'teachers', 'courses'].includes(importType)) {
      return res
        .status(400)
        .json({ success: false, message: 'Invalid import type' });
    }

    if (!req.file || !req.file.buffer) {
      return res
        .status(400)
        .json({ success: false, message: 'CSV file is required' });
    }

    const records = parseCSVBuffer(req.file.buffer);
    if (records.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'CSV is empty or has invalid format',
      });
    }

    const summary = {
      type: importType,
      totalRows: records.length,
      created: 0,
      skipped: 0,
      errors: [],
    };

    for (let index = 0; index < records.length; index++) {
      const row = records[index];
      const rowNumber = index + 2;

      try {
        if (importType === 'courses') {
          const name = row.name;
          const code = (row.code || '').toUpperCase();
          const grade = Number(row.grade);

          if (!name || !code || !Number.isFinite(grade)) {
            summary.skipped += 1;
            summary.errors.push({
              row: rowNumber,
              reason: 'Course requires name, code, and numeric grade',
            });
            continue;
          }

          const exists = await Course.findOne({ schoolId: req.schoolId, code });
          if (exists) {
            summary.skipped += 1;
            summary.errors.push({
              row: rowNumber,
              reason: `Course code ${code} already exists`,
            });
            continue;
          }

          let teacherId = row.teacherid || '';
          let teacherName = row.teacher || 'TBD';

          if (!teacherId && row.teacheremail) {
            const teacherUser = await User.findOne({
              schoolId: req.schoolId,
              role: 'teacher',
              email: row.teacheremail.toLowerCase(),
            });
            if (teacherUser) {
              teacherId = teacherUser._id;
              teacherName = teacherUser.name;
            }
          }

          await Course.create({
            schoolId: req.schoolId,
            name,
            code,
            description: row.description || '',
            teacher: teacherName,
            teacherId: teacherId || undefined,
            credits: Number(row.credits) || 3,
            grade,
            semester: row.semester || 'Annual',
          });

          summary.created += 1;
          continue;
        }

        const role = importType === 'students' ? 'student' : 'teacher';
        const name = row.name;
        const email = (row.email || '').toLowerCase();
        const password = row.password || 'ChangeMe123';

        if (!name || !email) {
          summary.skipped += 1;
          summary.errors.push({
            row: rowNumber,
            reason: 'User requires name and email',
          });
          continue;
        }

        if (role === 'student' && !row.grade) {
          summary.skipped += 1;
          summary.errors.push({
            row: rowNumber,
            reason: 'Student requires grade',
          });
          continue;
        }

        const exists = await User.findOne({ email });
        if (exists) {
          summary.skipped += 1;
          summary.errors.push({
            row: rowNumber,
            reason: `Email ${email} already exists`,
          });
          continue;
        }

        const userData = {
          name,
          email,
          password,
          role,
          schoolId: req.schoolId,
          phone: row.phone || undefined,
          dateOfBirth: row.dateofbirth ? new Date(row.dateofbirth) : undefined,
          grade: role === 'student' ? String(row.grade) : undefined,
          subject: role === 'teacher' ? row.subject || undefined : undefined,
          gradesTeaching:
            role === 'teacher' && row.gradesteaching
              ? row.gradesteaching
                  .split('|')
                  .map((g) => g.trim())
                  .filter(Boolean)
              : undefined,
        };

        await User.create(userData);
        summary.created += 1;
      } catch (error) {
        summary.skipped += 1;
        summary.errors.push({ row: rowNumber, reason: error.message });
      }
    }

    res.status(200).json({
      success: true,
      message: `Import completed: ${summary.created} created, ${summary.skipped} skipped`,
      summary,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Bulk import failed',
      error: error.message,
    });
  }
};
