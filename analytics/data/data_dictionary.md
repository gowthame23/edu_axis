# Data dictionary

All data here is made up (synthetic). `scripts/seed_academic_data.py` creates it in `data/academic_analytics.db` (SQLite) and copies each table to `dashboard/bi_exports/` as a CSV.

## Lookup tables

| Table | Column | Meaning |
|---|---|---|
| `dim_schools` | `school_id`, `school_name` | The 3 schools (`SCH_A`, `SCH_B`, `SCH_C`) |
| `dim_teachers` | `teacher_id`, `teacher_name`, `department` | Who the teacher is |
| `dim_teachers` | `raw_leniency` | Planted grading bias: plus means an easy grader |
| `dim_teachers` | `true_value_add` | Planted real effect on learning. Used only to check the result, never as an input |
| `dim_courses` | `course_id`, `course_code`, `course_name`, `department`, `teacher_id` | The course and who teaches it |
| `dim_courses` | `difficulty` | How hard the course is |
| `dim_students` | `student_id`, `school_id`, `full_name`, `cohort` | Who the student is |
| `dim_students` | `demographic_group`, `is_first_gen`, `financial_aid` | Groups used for the fairness check |
| `dim_students` | `latent_ability` | Planted hidden skill level that drives grades. Not used as a model input |
| `dim_term` | `term_id`, `term_name`, `start_date`, `end_date`, `academic_year` | The 4 terms |
| `dim_department` | `department_id`, `department_name`, `faculty_dean` | Departments |

## Event tables

| Table | Column | Meaning |
|---|---|---|
| `fact_enrollments` | `enrollment_id`, `student_id`, `school_id`, `course_id`, `term` | One student in one course in one term |
| `fact_enrollments` | `early_attendance_pct`, `early_quiz_avg`, `early_late_submission_rate` | First weeks only. These are the only early-warning model inputs |
| `fact_enrollments` | `total_attendance_pct` | Attendance for the whole term |
| `fact_enrollments` | `final_assignment_score`, `final_exam_score`, `final_grade` | End-of-term scores (0 to 100) |
| `fact_enrollments` | `is_failed` | 1 if the final grade is below 50 |
| `fact_enrollments` | `risk_level` | low, high or critical, from the first-weeks numbers |
| `fact_daily_attendance` | `class_date`, `week_number`, `status` | One row per class per student |
| `fact_quiz_item_responses` | `quiz_id`, `question_id`, `is_correct`, `time_spent_seconds` | One answer to one quiz question |
| `fact_quiz_item_responses` | `is_broken_item` | 1 for the planted broken questions |
| `fact_assignment_submissions` | `assignment_id`, `week_number`, `hours_late`, `score` | One handed-in assignment |
| `fact_interventions` | `intervention_type`, `week_initiated` | Extra help given to a student |
| `fact_interventions` | `compliance_rate`, `outcome_improved` | How much of the help the student followed, and whether they improved |

What was planted, and what the analysis should find, is in [GROUND_TRUTH.md](GROUND_TRUTH.md).
