-- 02_quiz_item_difficulty_analysis.sql
-- Computes Item Difficulty (Facility Index P-value) and flags planted flawed questions across 25,000 item responses.

SELECT 
    question_id,
    COUNT(*) AS total_attempts,
    SUM(is_correct) AS correct_attempts,
    ROUND(1.0 * SUM(is_correct) / COUNT(*), 3) AS item_difficulty_p_val,
    ROUND(AVG(time_spent_seconds), 1) AS avg_time_spent_sec,
    is_broken_item,
    CASE 
        WHEN (1.0 * SUM(is_correct) / COUNT(*)) < 0.15 THEN 'FLAW: Extreme Difficulty (P < 0.15)'
        WHEN is_broken_item = 1 THEN 'FLAW: Suspected Keying Error / Negative Discrimination'
        WHEN (1.0 * SUM(is_correct) / COUNT(*)) >= 0.75 THEN 'Easy Item'
        WHEN (1.0 * SUM(is_correct) / COUNT(*)) >= 0.50 THEN 'Moderate Item'
        ELSE 'Challenging Item'
    END AS psychometric_classification
FROM fact_quiz_item_responses
GROUP BY question_id
ORDER BY item_difficulty_p_val ASC;
