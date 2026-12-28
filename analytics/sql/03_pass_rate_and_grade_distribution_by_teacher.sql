-- 03_pass_rate_and_grade_distribution_by_teacher.sql
-- Compares raw student pass rates with true teacher value-add (reveals Dr. Thorne vs Prof. Chen grading bias).

SELECT 
    t.teacher_name,
    t.department,
    t.raw_leniency AS planted_grading_leniency,
    t.true_value_add AS planted_true_value_add,
    COUNT(e.enrollment_id) AS total_students_taught,
    ROUND(AVG(e.final_grade), 1) AS mean_student_grade,
    ROUND(100.0 * SUM(CASE WHEN e.is_failed = 0 THEN 1 ELSE 0 END) / COUNT(e.enrollment_id), 1) AS raw_pass_rate_pct,
    ROUND(100.0 * SUM(e.is_failed) / COUNT(e.enrollment_id), 1) AS raw_failure_rate_pct
FROM fact_enrollments e
JOIN dim_courses c ON e.course_id = c.course_id
JOIN dim_teachers t ON c.teacher_id = t.teacher_id
GROUP BY t.teacher_name, t.department, t.raw_leniency, t.true_value_add
ORDER BY raw_pass_rate_pct DESC;
