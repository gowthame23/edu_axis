-- 05_late_submission_penalty_impact.sql
-- Analyzes early late-submission behavior (Weeks 1-4) on subsequent academic failure probability.

SELECT 
    CASE 
        WHEN early_late_submission_rate = 0.0 THEN '0% Late (On-Time Submissions)'
        WHEN early_late_submission_rate = 0.5 THEN '50% Late Submissions'
        ELSE '100% Late Submissions'
    END AS submission_discipline_tier,
    COUNT(*) AS total_enrollments,
    ROUND(AVG(final_assignment_score), 1) AS mean_assignment_score,
    ROUND(AVG(final_exam_score), 1) AS mean_exam_score,
    ROUND(AVG(final_grade), 1) AS mean_final_grade,
    ROUND(100.0 * SUM(is_failed) / COUNT(*), 1) AS failure_rate_pct
FROM fact_enrollments
GROUP BY submission_discipline_tier
ORDER BY failure_rate_pct ASC;
