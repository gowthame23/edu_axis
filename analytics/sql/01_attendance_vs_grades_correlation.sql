-- 01_attendance_vs_grades_correlation.sql
-- Evaluates the relationship between attendance tiers and academic failure rates across 20,000 enrollments.

WITH decile_tiers AS (
    SELECT 
        enrollment_id,
        final_grade,
        total_attendance_pct,
        CASE 
            WHEN total_attendance_pct >= 90.0 THEN '90% - 100%'
            WHEN total_attendance_pct >= 80.0 THEN '80% - 89.9%'
            WHEN total_attendance_pct >= 70.0 THEN '70% - 79.9%'
            WHEN total_attendance_pct >= 60.0 THEN '60% - 69.9%'
            WHEN total_attendance_pct >= 50.0 THEN '50% - 59.9%'
            ELSE 'Below 50%'
        END AS attendance_decile,
        is_failed,
        CASE WHEN risk_level IN ('high', 'critical') THEN 1 ELSE 0 END AS is_at_risk
    FROM fact_enrollments
)
SELECT 
    attendance_decile,
    COUNT(*) AS total_enrollments,
    ROUND(AVG(final_grade), 1) AS mean_final_grade,
    ROUND(MIN(final_grade), 1) AS min_grade,
    ROUND(MAX(final_grade), 1) AS max_grade,
    SUM(is_failed) AS failing_count,
    ROUND(100.0 * SUM(is_failed) / COUNT(*), 1) AS failure_rate_pct,
    ROUND(100.0 * SUM(is_at_risk) / COUNT(*), 1) AS at_risk_rate_pct
FROM decile_tiers
GROUP BY attendance_decile
ORDER BY mean_final_grade DESC;
