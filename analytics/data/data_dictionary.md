# Data Dictionary: EduAxis Academic Success & Risk Warehouse

| Table | Column Name | Type | Description |
| :--- | :--- | :--- | :--- |
| `dim_student` | `student_id` | TEXT | Primary Key for student profile |
| `dim_student` | `name` | TEXT | Full student name |
| `dim_student` | `email` | TEXT | Institutional email address |
| `dim_student` | `cohort` | TEXT | Academic cohort (Grade 9, 10, 11, 12) |
| `dim_student` | `school_id` | TEXT | Multi-tenant school identifier (`SCH001`) |
| `dim_course` | `course_id` | TEXT | Unique course code identifier |
| `dim_course` | `course_name` | TEXT | Official course title |
| `dim_course` | `dept` | TEXT | Academic department |
| `dim_course` | `teacher` | TEXT | Assigned faculty member |
| `dim_course` | `credits` | INTEGER | Course unit credits |
| `fact_enrollment` | `enrollment_id` | TEXT | Unique enrollment identifier |
| `fact_enrollment` | `course_grade` | REAL | Numerical course overall grade (0.0–100.0) |
| `fact_enrollment` | `attendance_pct` | REAL | Semester attendance percentage (0.0–100.0) |
| `fact_enrollment` | `quiz_average` | REAL | Mean percentage across course quizzes |
| `fact_enrollment` | `late_submissions_count` | INTEGER | Number of assignments submitted after deadline |
| `fact_enrollment` | `risk_score` | REAL | Formula: `0.40*(100-Grade) + 0.35*(100-Attendance) + 0.25*(LateRate*100)` |
| `fact_enrollment` | `risk_level` | TEXT | Qualitative tier: low (<30), medium (30-45), high (45-60), critical (>=60) |
| `fact_enrollment` | `is_at_risk` | INTEGER | 1 if high or critical; 0 otherwise |
| `fact_assessment` | `result_id` | TEXT | Unique assessment attempt ID |
| `fact_assessment` | `assessment_type` | TEXT | Quiz or Assignment |
| `fact_assessment` | `score` | REAL | Score achieved out of 100 |
| `fact_assessment` | `is_late` | INTEGER | 1 if submission was past due |
| `fact_assessment` | `is_passed` | INTEGER | 1 if score >= 50.0 |
