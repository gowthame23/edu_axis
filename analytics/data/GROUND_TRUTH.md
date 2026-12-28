# EduAxis synthetic data: what was planted

> All of this data is made up. It is used to test the analysis, not to describe real students or teachers.

- **Students**: 5,000 across 3 schools
- **Course enrollments**: 20,000 across 4 terms
- **Assignment submissions**: 80,000
- **Interventions**: 1,826
- **Fail rate (grade below 50)**: 9.88%
- **Random seed**: 42

## 1. Broken quiz questions

| Question | Course | What the analysis should see | What I planted |
|---|---|---|---|
| `Q_MTH101_03` | Calculus | Strong students do worse than weak ones | Wrong answer key (B marked instead of C) |
| `Q_CS101_02` | Intro Python | Strong students do worse than weak ones | Trick wording that strong students overthink |
| `Q_PHY101_05` | Mechanics | Almost nobody gets it right | A far too advanced question in an intro course |

## 2. Teachers whose pass rate is misleading

- **Dr. Aris Thorne (TCH_01, Mathematics)**: a strict grader (-8.0 points), so the pass rate looks low, but students really learn **+8.5 points** more. 5th of 6 by pass rate, should come out 1st.
- **Prof. David Chen (TCH_05, Business & Economics)**: an easy grader (+10.0 points), so the pass rate looks high, but students really learn **6.2 points** less. Near the top by pass rate, should come out last.

## 3. Late work and extra help

- **Late penalty**: late work loses 15 points, so later work scores lower.
- **Extra help looks harmful at first**: help goes to students who are already struggling, so a simple comparison shows helped students doing worse. After accounting for each student's starting level, students who followed at least 70% of the help do better.

## 4. Early-warning model setup

- **Only early data**: the model only sees the first 4 weeks (attendance, quizzes 1-2, homework 1-2).
- **Inputs**: early attendance %, average of quizzes 1 and 2, share of homework handed in late.
- **Split by student**: `GroupShuffleSplit` on `student_id`, so no student is in both train and test.
