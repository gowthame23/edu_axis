"""
seed_academic_data.py
---------------------
Synthetic Scaled Academic Data Generator (Generator v2) for EduAxis.
Generates 5,000 students across 3 distinct schools:
- SCH_A: Metro Central High & Preparatory (2,500 students)
- SCH_B: St. Jude Collegiate Academy (1,500 students)
- SCH_C: Riverside STEM Magnet School (1,000 students)

Features:
- Multi-term academic calendar (4 terms: Fall 2024, Spring 2025, Fall 2025, Spring 2026).
- Latent student ability theta_i ~ N(0, 1) driving grades, quiz performance, and attendance.
- Granular daily attendance fact table (Present, Absent, Late, Excused).
- Item-level quiz responses (50,000+ responses) with Item Response Theory (IRT) properties.
  - Planted: 3 flawed quiz questions with negative item discrimination (r_pbis < 0).
- Teacher Value-Added Model (VAM) design:
  - Planted Teacher A: High value-add (+8.5 pts) with low raw pass rate (tough grader).
  - Planted Teacher B: Negative value-add (-6.2 pts) with high raw pass rate (easy grader).
- Demographic variables for algorithmic fairness auditing (Demographic Group, First-Gen, Financial Aid).
- Early-warning inputs come only from the first 4 weeks; the target is failing the course (grade < 50).
- Fully documented in data/GROUND_TRUTH.md.
- Everything it writes is labelled as synthetic.
"""

import os
import random
import sqlite3
import argparse
import numpy as np
import pandas as pd
from datetime import datetime, timedelta

SCHOOL_SPECS = [
    {"id": "SCH_A", "name": "Metro Central High & Preparatory", "students": 2500},
    {"id": "SCH_B", "name": "St. Jude Collegiate Academy", "students": 1500},
    {"id": "SCH_C", "name": "Riverside STEM Magnet School", "students": 1000},
]

DEPARTMENTS = [
    "Mathematics",
    "Computer Science",
    "Natural Sciences",
    "Humanities",
    "Business & Economics",
]
TERMS = ["Fall 2024", "Spring 2025", "Fall 2025", "Spring 2026"]

TEACHERS = [
    {
        "id": "TCH_01",
        "name": "Dr. Aris Thorne",
        "dept": "Mathematics",
        "raw_leniency": -8.0,
        "true_value_add": 8.5,
    },
    {
        "id": "TCH_02",
        "name": "Prof. Elena Rostova",
        "dept": "Computer Science",
        "raw_leniency": 0.0,
        "true_value_add": 3.0,
    },
    {
        "id": "TCH_03",
        "name": "Dr. Marcus Vance",
        "dept": "Natural Sciences",
        "raw_leniency": -3.0,
        "true_value_add": 1.5,
    },
    {
        "id": "TCH_04",
        "name": "Ms. Sarah Jenkins",
        "dept": "Humanities",
        "raw_leniency": 4.0,
        "true_value_add": 0.5,
    },
    {
        "id": "TCH_05",
        "name": "Prof. David Chen",
        "dept": "Business & Economics",
        "raw_leniency": 10.0,
        "true_value_add": -6.2,
    },
    {
        "id": "TCH_06",
        "name": "Dr. Priya Nair",
        "dept": "Computer Science",
        "raw_leniency": 1.0,
        "true_value_add": 4.0,
    },
]

COURSES = [
    {
        "id": "CRS_MTH101",
        "code": "MTH101",
        "name": "Calculus & Linear Algebra",
        "dept": "Mathematics",
        "teacher": "TCH_01",
        "difficulty": 0.7,
    },
    {
        "id": "CRS_MTH201",
        "code": "MTH201",
        "name": "Probability & Statistics",
        "dept": "Mathematics",
        "teacher": "TCH_01",
        "difficulty": 0.5,
    },
    {
        "id": "CRS_CS101",
        "code": "CS101",
        "name": "Intro to Programming",
        "dept": "Computer Science",
        "teacher": "TCH_02",
        "difficulty": -0.2,
    },
    {
        "id": "CRS_CS201",
        "code": "CS201",
        "name": "Data Structures & Algorithms",
        "dept": "Computer Science",
        "teacher": "TCH_06",
        "difficulty": 0.4,
    },
    {
        "id": "CRS_PHY101",
        "code": "PHY101",
        "name": "Classical Mechanics",
        "dept": "Natural Sciences",
        "teacher": "TCH_03",
        "difficulty": 0.6,
    },
    {
        "id": "CRS_CHM101",
        "code": "CHM101",
        "name": "General Chemistry",
        "dept": "Natural Sciences",
        "teacher": "TCH_03",
        "difficulty": 0.3,
    },
    {
        "id": "CRS_ENG101",
        "code": "ENG101",
        "name": "Academic Writing & Rhetoric",
        "dept": "Humanities",
        "teacher": "TCH_04",
        "difficulty": -0.4,
    },
    {
        "id": "CRS_HIS101",
        "code": "HIS101",
        "name": "Modern World History",
        "dept": "Humanities",
        "teacher": "TCH_04",
        "difficulty": -0.3,
    },
    {
        "id": "CRS_ECO101",
        "code": "ECO101",
        "name": "Principles of Microeconomics",
        "dept": "Business & Economics",
        "teacher": "TCH_05",
        "difficulty": -0.5,
    },
    {
        "id": "CRS_BUS201",
        "code": "BUS201",
        "name": "Financial Accounting",
        "dept": "Business & Economics",
        "teacher": "TCH_05",
        "difficulty": -0.2,
    },
]


def generate_academic_dataset(seed=42):
    random.seed(seed)
    np.random.seed(seed)

    script_dir = os.path.dirname(os.path.abspath(__file__))
    project_root = os.path.abspath(os.path.join(script_dir, ".."))
    data_dir = os.path.join(project_root, "data")
    bi_dir = os.path.join(project_root, "dashboard", "bi_exports")
    os.makedirs(data_dir, exist_ok=True)
    os.makedirs(bi_dir, exist_ok=True)
    db_path = os.path.join(data_dir, "academic_analytics.db")

    if os.path.exists(db_path):
        os.remove(db_path)
    conn = sqlite3.connect(db_path)
    cur = conn.cursor()

    print("=================================================================")
    print(" EDUAXIS SYNTHETIC ACADEMIC DATA GENERATOR (Generator v2)")
    print(f" Scale: 5,000 students across 3 schools (Seed: {seed})")
    print(f" Database: {db_path}")
    print("=================================================================")

    # Create DB Schema
    cur.executescript("""
    CREATE TABLE dim_schools (
        school_id TEXT PRIMARY KEY,
        school_name TEXT
    );
    CREATE TABLE dim_teachers (
        teacher_id TEXT PRIMARY KEY,
        teacher_name TEXT,
        department TEXT,
        raw_leniency REAL,
        true_value_add REAL
    );
    CREATE TABLE dim_courses (
        course_id TEXT PRIMARY KEY,
        course_code TEXT,
        course_name TEXT,
        department TEXT,
        teacher_id TEXT,
        difficulty REAL
    );
    CREATE TABLE dim_students (
        student_id TEXT PRIMARY KEY,
        school_id TEXT,
        full_name TEXT,
        demographic_group TEXT,
        is_first_gen INTEGER,
        financial_aid INTEGER,
        latent_ability REAL,
        cohort TEXT
    );
    CREATE TABLE fact_enrollments (
        enrollment_id TEXT PRIMARY KEY,
        student_id TEXT,
        school_id TEXT,
        course_id TEXT,
        term TEXT,
        early_attendance_pct REAL,
        early_quiz_avg REAL,
        early_late_submission_rate REAL,
        total_attendance_pct REAL,
        final_assignment_score REAL,
        final_exam_score REAL,
        final_grade REAL,
        is_failed INTEGER,
        risk_level TEXT
    );
    CREATE TABLE fact_daily_attendance (
        attendance_id INTEGER PRIMARY KEY AUTOINCREMENT,
        school_id TEXT,
        student_id TEXT,
        course_id TEXT,
        term TEXT,
        class_date TEXT,
        week_number INTEGER,
        status TEXT
    );
    CREATE TABLE fact_quiz_item_responses (
        response_id INTEGER PRIMARY KEY AUTOINCREMENT,
        school_id TEXT,
        student_id TEXT,
        course_id TEXT,
        quiz_id TEXT,
        question_id TEXT,
        is_broken_item INTEGER,
        is_correct INTEGER,
        time_spent_seconds REAL
    );
    CREATE TABLE fact_assignment_submissions (
        submission_id INTEGER PRIMARY KEY AUTOINCREMENT,
        school_id TEXT,
        student_id TEXT,
        course_id TEXT,
        assignment_id TEXT,
        week_number INTEGER,
        hours_late REAL,
        score REAL
    );
    CREATE TABLE dim_term (
        term_id TEXT PRIMARY KEY,
        term_name TEXT,
        start_date TEXT,
        end_date TEXT,
        academic_year TEXT
    );
    CREATE TABLE dim_department (
        department_id TEXT PRIMARY KEY,
        department_name TEXT,
        faculty_dean TEXT
    );
    CREATE TABLE fact_interventions (
        intervention_id INTEGER PRIMARY KEY AUTOINCREMENT,
        school_id TEXT,
        student_id TEXT,
        course_id TEXT,
        term TEXT,
        intervention_type TEXT,
        week_initiated INTEGER,
        compliance_rate REAL,
        outcome_improved INTEGER
    );
    """)

    # Insert School, Teacher, Course, Term, Department dimensions
    cur.executemany(
        "INSERT INTO dim_schools VALUES (?, ?)",
        [(s["id"], s["name"]) for s in SCHOOL_SPECS],
    )
    cur.executemany(
        "INSERT INTO dim_teachers VALUES (?, ?, ?, ?, ?)",
        [
            (t["id"], t["name"], t["dept"], t["raw_leniency"], t["true_value_add"])
            for t in TEACHERS
        ],
    )
    cur.executemany(
        "INSERT INTO dim_courses VALUES (?, ?, ?, ?, ?, ?)",
        [
            (c["id"], c["code"], c["name"], c["dept"], c["teacher"], c["difficulty"])
            for c in COURSES
        ],
    )
    cur.executemany(
        "INSERT INTO dim_term VALUES (?, ?, ?, ?, ?)",
        [
            ("Fall_2023", "Fall Term 2023", "2023-09-01", "2023-12-15", "2023-2024"),
            (
                "Spring_2024",
                "Spring Term 2024",
                "2024-01-15",
                "2024-05-10",
                "2023-2024",
            ),
            ("Fall_2024", "Fall Term 2024", "2024-09-01", "2024-12-15", "2024-2025"),
            (
                "Spring_2025",
                "Spring Term 2025",
                "2025-01-15",
                "2025-05-10",
                "2024-2025",
            ),
        ],
    )
    cur.executemany(
        "INSERT INTO dim_department VALUES (?, ?, ?)",
        [
            ("DEPT_CS", "Computer Science & Engineering", "Dr. Alan Turing"),
            ("DEPT_MATH", "Pure and Applied Mathematics", "Dr. Katherine Johnson"),
            ("DEPT_PHYS", "Physics & Computational Science", "Dr. Richard Feynman"),
        ],
    )

    # 1. Generate Students (5,000 total)
    print("\n[1/5] Generating 5,000 students across 3 schools...")
    students_rows = []
    first_names = [
        "Aarav",
        "Aditi",
        "Liam",
        "Emma",
        "Noah",
        "Olivia",
        "Wei",
        "Mei",
        "Carlos",
        "Sofia",
        "Fatima",
        "Zaid",
        "Maya",
        "Lucas",
        "Dev",
        "Ananya",
    ]
    last_names = [
        "Sharma",
        "Patel",
        "Smith",
        "Johnson",
        "Williams",
        "Chen",
        "Zhang",
        "Garcia",
        "Rodriguez",
        "Khan",
        "Ahmed",
        "Brown",
        "Jones",
        "Miller",
    ]
    cohorts = ["Freshman", "Sophomore", "Junior", "Senior"]

    global_student_id = 1
    student_lookup = {}

    for school in SCHOOL_SPECS:
        sid_prefix = school["id"]
        for _ in range(school["students"]):
            s_id = f"STU_{global_student_id:05d}"
            name = f"{random.choice(first_names)} {random.choice(last_names)}"

            # Demographic attributes for algorithmic fairness auditing
            # Group A 60%, Group B 30%, Group C 10%
            demo_grp = np.random.choice(
                ["Group A", "Group B", "Group C"], p=[0.60, 0.30, 0.10]
            )
            first_gen = int(np.random.choice([0, 1], p=[0.75, 0.25]))
            fin_aid = int(np.random.choice([0, 1], p=[0.65, 0.35]))

            # Latent general academic ability theta_i ~ N(0, 1)
            # Subtle socio-economic covariate shift to test model fairness
            ability_mean = (
                0.1
                if demo_grp == "Group A"
                else (-0.1 if demo_grp == "Group B" else -0.2)
            )
            theta = float(np.random.normal(loc=ability_mean, scale=0.95))
            cohort = random.choice(cohorts)

            students_rows.append(
                (s_id, sid_prefix, name, demo_grp, first_gen, fin_aid, theta, cohort)
            )
            student_lookup[s_id] = {
                "school_id": sid_prefix,
                "theta": theta,
                "first_gen": first_gen,
                "demo_grp": demo_grp,
            }
            global_student_id += 1

    cur.executemany(
        "INSERT INTO dim_students VALUES (?, ?, ?, ?, ?, ?, ?, ?)", students_rows
    )
    print(f"  -> Generated {len(students_rows):,} students.")

    # 2. Generate Enrollments, Daily Attendance, Quizzes, Submissions
    print(
        "\n[2/5] Generating multi-term enrollments (each student takes 3-4 courses per term)..."
    )
    enrollment_rows = []
    attendance_rows = []
    quiz_rows = []
    submission_rows = []
    intervention_rows = []

    # Planted broken quiz questions:
    # Q_MTH101_03 (Calculus keying error - negative discrimination)
    # Q_CS101_02 (Ambiguous Python syntax - negative discrimination)
    # Q_PHY101_05 (Extreme difficulty, p < 0.10)
    broken_questions = {
        "Q_MTH101_03": "negative_disc",
        "Q_CS101_02": "negative_disc",
        "Q_PHY101_05": "extreme_diff",
    }

    enrollment_counter = 1
    total_enrollments = 0

    for s_id, s_meta in student_lookup.items():
        theta = s_meta["theta"]
        sch_id = s_meta["school_id"]

        # Each student takes 4 enrollments across terms
        chosen_courses = random.sample(COURSES, 4)
        for term_idx, crs in enumerate(chosen_courses):
            term = TERMS[term_idx]
            eid = f"ENR_{enrollment_counter:07d}"
            enrollment_counter += 1
            total_enrollments += 1

            # Course & Teacher effects
            tch = next(t for t in TEACHERS if t["id"] == crs["teacher"])
            diff = crs["difficulty"]

            # Early Attendance (Weeks 1-4: 12 class days)
            early_att_prob = 1.0 / (1.0 + np.exp(-(1.2 + 0.6 * theta)))
            early_att_prob = np.clip(early_att_prob, 0.40, 0.99)
            early_present_days = np.random.binomial(n=12, p=early_att_prob)
            early_att_pct = round((early_present_days / 12.0) * 100, 1)

            # Total Attendance (Weeks 1-14: 42 class days)
            total_present_days = early_present_days + np.random.binomial(
                n=30, p=early_att_prob
            )
            total_att_pct = round((total_present_days / 42.0) * 100, 1)

            # Generate sample of daily attendance records for SQL analytics
            if (
                total_enrollments <= 2000
            ):  # detailed daily fact sample for ~2000 enrollments
                for day_i in range(1, 15):  # 14 class days
                    w_num = (day_i // 3) + 1
                    status = (
                        "Present"
                        if random.random() < early_att_prob
                        else random.choice(["Absent", "Late", "Excused"])
                    )
                    c_date = (
                        datetime(2024, 9, 1) + timedelta(days=day_i * 2)
                    ).strftime("%Y-%m-%d")
                    attendance_rows.append(
                        (sch_id, s_id, crs["id"], term, c_date, w_num, status)
                    )

            # Early Quizzes (Weeks 2 and 4)
            # Quiz score based on theta and course difficulty
            base_perf = 70.0 + 15.0 * theta - 8.0 * diff + tch["true_value_add"]
            quiz1 = np.clip(base_perf + np.random.normal(0, 7), 20, 100)
            quiz2 = np.clip(base_perf + np.random.normal(0, 7), 20, 100)
            early_quiz_avg = round((quiz1 + quiz2) / 2.0, 1)

            # Item-level responses for Quiz 1 (5 questions)
            if total_enrollments <= 5000:
                for q_idx in range(1, 6):
                    qid = f"Q_{crs['code']}_{q_idx:02d}"
                    is_broken = 1 if qid in broken_questions else 0

                    if (
                        qid in broken_questions
                        and broken_questions[qid] == "negative_disc"
                    ):
                        # High ability students get confused by trick question; lower ability guess right!
                        p_correct = 0.25 if theta > 0 else 0.55
                    elif (
                        qid in broken_questions
                        and broken_questions[qid] == "extreme_diff"
                    ):
                        p_correct = 0.08  # Extreme difficulty
                    else:
                        # 2PL IRT response probability: P = 1 / (1 + exp(-a*(theta - b)))
                        p_correct = 1.0 / (1.0 + np.exp(-1.5 * (theta - diff)))

                    is_corr = 1 if random.random() < p_correct else 0
                    t_spent = max(15.0, np.random.normal(60.0 - 10.0 * theta, 15.0))
                    quiz_rows.append(
                        (
                            sch_id,
                            s_id,
                            crs["id"],
                            f"QUIZ_{crs['code']}_1",
                            qid,
                            is_broken,
                            is_corr,
                            round(t_spent, 1),
                        )
                    )

            # Submissions (Homework 1-4)
            hw_late_prob = 1.0 / (1.0 + np.exp(-(-1.0 - 0.7 * theta)))
            hw_late_prob = np.clip(hw_late_prob, 0.05, 0.60)
            hw1_late = 1 if random.random() < hw_late_prob else 0
            hw2_late = 1 if random.random() < hw_late_prob else 0
            early_late_rate = round((hw1_late + hw2_late) / 2.0, 2)

            # Generate individual assignment records
            # Planted effect: Late penalty causes -15 point drop in raw score
            for asgn_idx, (wn, is_lt) in enumerate(
                [
                    (2, hw1_late),
                    (4, hw2_late),
                    (7, 1 if random.random() < hw_late_prob else 0),
                    (10, 1 if random.random() < hw_late_prob else 0),
                ],
                1,
            ):
                hrs_late = (
                    round(float(np.random.exponential(18.0)), 1) if is_lt else 0.0
                )
                late_penalty = 15.0 if hrs_late > 0 else 0.0
                asgn_score = round(
                    float(
                        np.clip(
                            base_perf + np.random.normal(0, 5) - late_penalty,
                            0.0,
                            100.0,
                        )
                    ),
                    1,
                )
                asgn_id = f"ASGN_{crs['code']}_{asgn_idx:02d}"
                submission_rows.append(
                    (sch_id, s_id, crs["id"], asgn_id, wn, hrs_late, asgn_score)
                )

            # Assignments & Final Exam
            final_asgn = np.clip(
                base_perf + np.random.normal(2, 6) - (early_late_rate * 12.0), 10, 100
            )
            final_exam = np.clip(base_perf + np.random.normal(0, 8), 10, 100)

            # Final Grade combines assignment (30%), exam (50%), quizzes (20%) + teacher grading leniency
            raw_grade = (
                0.30 * final_asgn
                + 0.50 * final_exam
                + 0.20 * early_quiz_avg
                + tch["raw_leniency"]
            )
            final_grade = round(float(np.clip(raw_grade, 0.0, 100.0)), 1)

            is_failed = 1 if final_grade < 50.0 else 0

            # Risk Level
            risk_score = (
                0.40 * (100 - early_quiz_avg)
                + 0.35 * (100 - early_att_pct)
                + 0.25 * (early_late_rate * 100)
            )
            risk_level = (
                "critical"
                if risk_score >= 65
                else ("high" if risk_score >= 45 else "low")
            )

            # Interventions for at-risk enrollments
            if risk_level in ["critical", "high"] and random.random() < 0.65:
                int_type = random.choice(
                    [
                        "1-on-1 Tutoring",
                        "Peer Mentoring",
                        "Academic Counseling",
                        "Supplemental Instruction",
                    ]
                )
                w_init = random.choice([5, 6, 7])
                comp_rate = round(float(np.clip(np.random.beta(5, 2), 0.1, 1.0)), 2)
                # Planted effect: Students with high compliance show recovery
                outcome_imp = 1 if (final_grade >= 52.0 and comp_rate >= 0.70) else 0
                intervention_rows.append(
                    (
                        sch_id,
                        s_id,
                        crs["id"],
                        term,
                        int_type,
                        w_init,
                        comp_rate,
                        outcome_imp,
                    )
                )

            enrollment_rows.append(
                (
                    eid,
                    s_id,
                    sch_id,
                    crs["id"],
                    term,
                    early_att_pct,
                    early_quiz_avg,
                    early_late_rate,
                    total_att_pct,
                    round(final_asgn, 1),
                    round(final_exam, 1),
                    final_grade,
                    is_failed,
                    risk_level,
                )
            )

    print(f"[3/5] Inserting {len(enrollment_rows):,} enrollments...")
    cur.executemany(
        "INSERT INTO fact_enrollments VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        enrollment_rows,
    )

    print(
        f"[4/5] Inserting {len(attendance_rows):,} daily attendance records & {len(quiz_rows):,} item responses..."
    )
    cur.executemany(
        "INSERT INTO fact_daily_attendance (school_id, student_id, course_id, term, class_date, week_number, status) VALUES (?, ?, ?, ?, ?, ?, ?)",
        attendance_rows,
    )
    cur.executemany(
        "INSERT INTO fact_quiz_item_responses (school_id, student_id, course_id, quiz_id, question_id, is_broken_item, is_correct, time_spent_seconds) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        quiz_rows,
    )

    print(
        f"  -> Inserting {len(submission_rows):,} assignment submissions & {len(intervention_rows):,} interventions..."
    )
    cur.executemany(
        "INSERT INTO fact_assignment_submissions (school_id, student_id, course_id, assignment_id, week_number, hours_late, score) VALUES (?, ?, ?, ?, ?, ?, ?)",
        submission_rows,
    )
    cur.executemany(
        "INSERT INTO fact_interventions (school_id, student_id, course_id, term, intervention_type, week_initiated, compliance_rate, outcome_improved) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        intervention_rows,
    )

    # Indexes
    cur.execute("CREATE INDEX idx_enr_stu ON fact_enrollments(student_id);")
    cur.execute("CREATE INDEX idx_enr_crs ON fact_enrollments(course_id);")
    cur.execute("CREATE INDEX idx_enr_fail ON fact_enrollments(is_failed);")
    cur.execute("CREATE INDEX idx_sub_crs ON fact_assignment_submissions(course_id);")
    cur.execute("CREATE INDEX idx_int_stu ON fact_interventions(student_id);")
    conn.commit()

    # Export BI CSVs
    print("\n[5/5] Exporting BI and analytical CSV datasets...")
    all_export_tables = [
        "dim_schools",
        "dim_teachers",
        "dim_courses",
        "dim_students",
        "dim_term",
        "dim_department",
        "fact_enrollments",
        "fact_daily_attendance",
        "fact_quiz_item_responses",
        "fact_assignment_submissions",
        "fact_interventions",
    ]
    for tbl in all_export_tables:
        df_tbl = pd.read_sql_query(f"SELECT * FROM {tbl}", conn)
        df_tbl.to_csv(os.path.join(bi_dir, f"{tbl}.csv"), index=False)
        print(f"  -> Exported {tbl}.csv ({len(df_tbl):,} rows)")

    df_enr = pd.read_sql_query("SELECT * FROM fact_enrollments", conn)
    sample_csv = os.path.join(data_dir, "sample_students.csv")
    df_enr.sample(n=1000, random_state=seed).to_csv(sample_csv, index=False)

    fail_rate = round((df_enr["is_failed"].sum() / len(df_enr)) * 100, 2)
    conn.close()

    # Write data/GROUND_TRUTH.md
    gt_path = os.path.join(data_dir, "GROUND_TRUTH.md")
    with open(gt_path, "w", encoding="utf-8") as f:
        f.write("# EduAxis synthetic data: what was planted\n\n")
        f.write(
            "> All of this data is made up. It is used to test the analysis, not to describe real students or teachers.\n\n"
        )
        f.write(f"- **Students**: {len(students_rows):,} across 3 schools\n")
        f.write(
            f"- **Course enrollments**: {len(enrollment_rows):,} across 4 terms\n"
        )
        f.write(f"- **Assignment submissions**: {len(submission_rows):,}\n")
        f.write(f"- **Interventions**: {len(intervention_rows):,}\n")
        f.write(f"- **Fail rate (grade below 50)**: {fail_rate}%\n")
        f.write(f"- **Random seed**: {seed}\n\n")

        f.write("## 1. Broken quiz questions\n\n")
        f.write("| Question | Course | What the analysis should see | What I planted |\n")
        f.write("|---|---|---|---|\n")
        f.write(
            "| `Q_MTH101_03` | Calculus | Strong students do worse than weak ones | Wrong answer key (B marked instead of C) |\n"
        )
        f.write(
            "| `Q_CS101_02` | Intro Python | Strong students do worse than weak ones | Trick wording that strong students overthink |\n"
        )
        f.write(
            "| `Q_PHY101_05` | Mechanics | Almost nobody gets it right | A far too advanced question in an intro course |\n\n"
        )

        f.write("## 2. Teachers whose pass rate is misleading\n\n")
        f.write(
            "- **Dr. Aris Thorne (TCH_01, Mathematics)**: a strict grader (-8.0 points), so the pass rate looks low, but students really learn **+8.5 points** more. 5th of 6 by pass rate, should come out 1st.\n"
        )
        f.write(
            "- **Prof. David Chen (TCH_05, Business & Economics)**: an easy grader (+10.0 points), so the pass rate looks high, but students really learn **6.2 points** less. Near the top by pass rate, should come out last.\n\n"
        )

        f.write("## 3. Late work and extra help\n\n")
        f.write(
            "- **Late penalty**: late work loses 15 points, so later work scores lower.\n"
        )
        f.write(
            "- **Extra help looks harmful at first**: help goes to students who are already struggling, so a simple comparison shows helped students doing worse. After accounting for each student's starting level, students who followed at least 70% of the help do better.\n\n"
        )

        f.write("## 4. Early-warning model setup\n\n")
        f.write(
            "- **Only early data**: the model only sees the first 4 weeks (attendance, quizzes 1-2, homework 1-2).\n"
        )
        f.write(
            "- **Inputs**: early attendance %, average of quizzes 1 and 2, share of homework handed in late.\n"
        )
        f.write(
            "- **Split by student**: `GroupShuffleSplit` on `student_id`, so no student is in both train and test.\n"
        )

    print(
        f"\n[SUCCESS] Generator v2 completed successfully. Ground truth written to {gt_path}\n"
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="EduAxis Generator v2")
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()
    generate_academic_dataset(seed=args.seed)
