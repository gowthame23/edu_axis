# EduAxis analytics: findings

> **All data here is synthetic.** It comes from `scripts/seed_academic_data.py`, not from real students or teachers.
> I built the generator with known patterns on purpose (a few broken quiz questions, a strict teacher who
> teaches well, an easy grader who doesn't). The point is to check that my analysis finds those patterns.
> So these results test the method. They are not facts about a real school. The planted patterns are listed
> in `data/GROUND_TRUTH.md`.

## The question

Can we spot students who will fail early in the term (first 4 weeks)? And can we judge teachers and quiz
questions fairly?

## What I did

1. **Made the data.** 3 made-up schools, **5,000 students**, **20,000 course enrollments** over 4 terms.
   Each student has a hidden "ability" score, and quiz answers depend on it and on how hard each question is.
2. **Avoided the usual mistakes:**
   - **No peeking at the future.** "Fail" means a final grade below 50. The model only sees the first 4 weeks.
   - **New students in the test set.** Train and test are split by student (80/20), so the model is tested on students it has never seen.
   - **Same student counted many times.** A student has several enrollments, so I also measured results per student (ICC = 0.843).
   - **Fair teacher scores.** Teachers are compared on the final exam, not the final grade (which includes how easy they grade). I control for the student's early quiz average in their other courses and for course difficulty.
   - **Bad quiz questions.** For each question: how many got it right, and whether strong students got it right more often than weak ones.
   - **Fairness.** I compared false alarms across three student groups.

## What I found

### 1. Low attendance goes with failing

- Per student, attendance and final grade are strongly linked (r = **0.9242**).
- Students below 60% attendance fail far more often than everyone else. The full table by attendance band is in
  `sql/outputs/01_attendance_vs_grades_correlation.csv`.

### 2. The analysis finds the broken quiz questions

3 questions were flagged:
- **`Q_CS101_02`**: right answers P = 0.429, strong-vs-weak score r = -0.222 (FLAW: Negative Discrimination (Keying Error))
- **`Q_MTH101_03`**: right answers P = 0.441, strong-vs-weak score r = -0.269 (FLAW: Negative Discrimination (Keying Error))
- **`Q_PHY101_05`**: right answers P = 0.081, strong-vs-weak score r = 0.088 (FLAW: Extreme Difficulty (P < 0.15))

On the two questions with a negative score, strong students do *worse* than weak ones. That is the sign of a
wrong answer key (Q_MTH101_03) or confusing wording (Q_CS101_02), which is what I planted.

### 3. Pass rate is an unfair way to rank teachers

- Ranked by raw pass rate, the easy graders come out on top.
- Ranked by exam results (after the controls above), Dr. Aris Thorne is first (6.81 exam points above the average teacher) and Prof. David Chen is last (-8.38).
- **Check against the truth** (only possible because the data is made up): the ranking matches the planted teacher effects exactly (rank correlation 1.0), and the average error is 0.19 points. Ranking by pass rate gets it badly wrong (-0.6).
- The planted values in `GROUND_TRUTH.md` are raw (for example +8.5). The numbers here are relative to the average teacher, so they are lower by the average of all teachers (about 1.9 points).
- A mistake I fixed: my first version used the final grade, which includes grading leniency, and it put the easiest graders on top. Switching to the exam score fixed it.

### 4. Students at risk can be spotted early

On 4,000 enrollments from students the model never saw:

| Measure | Random forest |
|---|---|
| ROC-AUC | 0.9563 |
| PR-AUC | 0.732 |
| Brier score | 0.0483 |
| Precision / recall | 0.7178 / 0.5625 |

A plain logistic regression does just as well (ROC-AUC 0.9583), so the simple model is enough.

### 5. Fairness check

| Group | False alarm rate | 95% range | Flagged vs Group A |
|---|---|---|---|
| A | 0.0189 | 0.014 to 0.0253 | 1.0 |
| B | 0.0359 | 0.0258 to 0.0497 | 1.661 |
| C | 0.0419 | 0.0256 to 0.068 | 2.281 |

Group C gets flagged more, mostly because more of its students fail in the data (17.13% vs 8.44%).
False alarms are still higher for C than for A. Separate thresholds per group might narrow that gap, but I did not build or test that.

## What I would suggest (if real data showed the same)

1. Reach out to flagged students during the term, using the first-4-week signals, instead of waiting for midterms.
2. Check quiz questions automatically. If strong students do worse on a question than weak ones, review it before marks are final.
3. Don't rank teachers by raw pass rate.

## Limits

- The data is made up, so the results show that the method works, not how real students behave.
- The groups are made-up labels, so the fairness check shows how to run the check, not a real bias finding.
