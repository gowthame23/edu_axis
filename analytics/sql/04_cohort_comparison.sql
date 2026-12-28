-- 04_cohort_comparison.sql
-- Academic achievement and failure rate benchmark across schools and student demographic cohorts.

SELECT 
    s.school_name,
    st.demographic_group,
    COUNT(e.enrollment_id) AS total_enrollments,
    ROUND(AVG(e.final_grade), 1) AS mean_final_grade,
    ROUND(AVG(e.total_attendance_pct), 1) AS mean_attendance_pct,
    ROUND(100.0 * SUM(e.is_failed) / COUNT(e.enrollment_id), 1) AS failure_rate_pct
FROM fact_enrollments e
JOIN dim_schools s ON e.school_id = s.school_id
JOIN dim_students st ON e.student_id = st.student_id
GROUP BY s.school_name, st.demographic_group
ORDER BY s.school_name, st.demographic_group;
