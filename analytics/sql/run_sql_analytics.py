"""
run_sql_analytics.py
--------------------
Executes all SQL queries against EduAxis academic warehouse and exports outputs.
"""

import os
import sqlite3
import pandas as pd


def run_all_queries():
    base_dir = os.path.dirname(os.path.abspath(__file__))
    project_root = os.path.abspath(os.path.join(base_dir, ".."))
    db_path = os.path.join(project_root, "data", "academic_analytics.db")
    output_dir = os.path.join(base_dir, "outputs")
    os.makedirs(output_dir, exist_ok=True)

    conn = sqlite3.connect(db_path)

    query_files = [
        "01_attendance_vs_grades_correlation.sql",
        "02_quiz_item_difficulty_analysis.sql",
        "03_pass_rate_and_grade_distribution_by_teacher.sql",
        "04_cohort_comparison.sql",
        "05_late_submission_penalty_impact.sql",
        "06_intervention_effectiveness_analysis.sql",
    ]

    print(f"Connecting to database at {db_path}...")
    for qf in query_files:
        filepath = os.path.join(base_dir, qf)
        with open(filepath, "r", encoding="utf-8") as f:
            query = f.read()

        print("\n=======================================================")
        print(f"EXECUTING: {qf}")
        print("=======================================================")
        df = pd.read_sql_query(query, conn)
        print(df.to_string(index=False))

        base_name = os.path.splitext(qf)[0]
        csv_out = os.path.join(output_dir, f"{base_name}.csv")
        df.to_csv(csv_out, index=False)

    conn.close()
    print("\nAll EduAxis SQL analyses executed and exported successfully.")


if __name__ == "__main__":
    run_all_queries()
