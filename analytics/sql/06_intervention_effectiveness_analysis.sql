-- 06_intervention_effectiveness_analysis.sql
-- Evaluates academic recovery rate by intervention modality and compliance tier.

SELECT 
    i.intervention_type,
    CASE 
        WHEN i.compliance_rate >= 0.70 THEN 'High Compliance (>=70%)'
        ELSE 'Low Compliance (<70%)'
    END AS compliance_bracket,
    COUNT(*) AS total_students_assigned,
    ROUND(AVG(e.final_grade), 1) AS mean_final_grade,
    ROUND(100.0 * SUM(i.outcome_improved) / COUNT(*), 1) AS recovery_rate_pct,
    ROUND(100.0 * SUM(e.is_failed) / COUNT(*), 1) AS final_failure_rate_pct
FROM fact_interventions i
JOIN fact_enrollments e 
    ON i.school_id = e.school_id 
    AND i.student_id = e.student_id 
    AND i.course_id = e.course_id 
    AND i.term = e.term
GROUP BY i.intervention_type, compliance_bracket
ORDER BY i.intervention_type, compliance_bracket DESC;
