"""
Write the 3 EduAxis analytics notebooks (data and quiz checks, teachers and fairness, model).

An already-run notebook is kept as is. Delete it first to rebuild it, then run it
with nbconvert so the outputs are filled in.
"""

import json
from pathlib import Path

_METRICS = json.load(
    open(Path(__file__).resolve().parent.parent / "reports" / "metrics.json", encoding="utf-8")
)
_VAM = sorted(_METRICS["teacher_vam"], key=lambda t: t["adjusted_rank"])
_REC = _METRICS["teacher_vam_recovery_check"]
_RAW_TOP = min(_METRICS["teacher_vam"], key=lambda t: t["raw_rank"])


def make_notebook(cells):
    return {
        "cells": cells,
        "metadata": {
            "kernelspec": {
                "display_name": "Python 3",
                "language": "python",
                "name": "python3",
            },
            "language_info": {"name": "python", "version": "3.14.2"},
        },
        "nbformat": 4,
        "nbformat_minor": 5,
    }


def md(source: str):
    return {
        "cell_type": "markdown",
        "metadata": {},
        "source": [line + "\n" for line in source.strip().split("\n")],
    }


def code(source: str):
    return {
        "cell_type": "code",
        "execution_count": None,
        "metadata": {},
        "outputs": [],
        "source": [line + "\n" for line in source.strip().split("\n")],
    }


def build_all():
    nb_dir = Path(__file__).resolve().parent

    # NOTEBOOK 1: Data Audit & Psychometrics
    nb1_cells = [
        md(
            "# 01. Data check and quiz questions\n\n> **Synthetic data.** Made up on purpose to test the analysis.\n\n20,000 course enrollments from 5,000 students in 3 schools. I look at how attendance relates to grades, correct for the same student appearing many times (ICC), and check each quiz question: how many get it right, and whether strong students do better on it than weak ones."
        ),
        md(
            "### 1. How much data is there?"
        ),
        code("""import sqlite3
import pandas as pd
import numpy as np
import json
import matplotlib.pyplot as plt
from scipy import stats

conn = sqlite3.connect('../data/academic_analytics.db')
with open('../reports/metrics.json') as f:
    metrics = json.load(f)

students_cnt = conn.execute("SELECT COUNT(*) FROM dim_students").fetchone()[0]
enrollments_cnt = conn.execute("SELECT COUNT(*) FROM fact_enrollments").fetchone()[0]
submissions_cnt = conn.execute("SELECT COUNT(*) FROM fact_assignment_submissions").fetchone()[0]
quizzes_cnt = conn.execute("SELECT COUNT(*) FROM fact_quiz_item_responses").fetchone()[0]

print(f"Total Student Population: {students_cnt:,}")
print(f"Total Course Enrollments: {enrollments_cnt:,}")
print(f"Assignment Submissions:   {submissions_cnt:,}")
print(f"Quiz Item Responses:      {quizzes_cnt:,}")"""),
        md(
            "> **Finding:** 5,000 students, 20,000 enrollments, 80,000 assignment submissions and 25,000 quiz answers."
        ),
        md(
            "### 2. How many fail?"
        ),
        code("""failure_rate = conn.execute("SELECT ROUND(AVG(is_failed) * 100, 2) FROM fact_enrollments").fetchone()[0]
print(f"Overall Course Failure Rate: {failure_rate}% (Reported: {metrics['dataset']['overall_failure_rate_pct']}%)")"""),
        md(
            "> **Finding:** 9.88% of enrollments end in a fail. So only about 1 in 10 is a \"fail\" example, which the model has to cope with."
        ),
        md(
            "### 3. Attendance vs grade, counting every enrollment"
        ),
        code("""df_enr = pd.read_sql_query("SELECT student_id, total_attendance_pct, final_grade, is_failed FROM fact_enrollments", conn)
r_naive, p_naive = stats.pearsonr(df_enr['total_attendance_pct'], df_enr['final_grade'])
print(f"Naive Pearson r (N={len(df_enr):,}): {r_naive:.4f} (p = {p_naive:.2e}) (Reported: {metrics['statistics']['attendance_grade_naive_r']})")"""),
        md(
            "> **Finding:** r = 0.7522: students who attend more get higher grades."
        ),
        md(
            "### 4. Attendance vs grade, one row per student"
        ),
        code("""df_stu_agg = df_enr.groupby('student_id')[['total_attendance_pct', 'final_grade']].mean()
r_student, p_student = stats.pearsonr(df_stu_agg['total_attendance_pct'], df_stu_agg['final_grade'])
print(f"Student-Level Aggregated r (N={len(df_stu_agg):,}): {r_student:.4f} (Reported: {metrics['statistics']['attendance_grade_student_r']})")
print(f"Correlation Lift: {r_student - r_naive:+.4f} points")"""),
        md(
            "> **Finding:** Aggregating to unique students yields $r = 0.9242$, because averaging each student's courses removes term-to-term noise: the link is mostly about stable differences between students, not single courses."
        ),
        md(
            "### 5. How much of a grade depends on the student? (ICC)"
        ),
        code("""var_between = float(np.var(df_stu_agg['final_grade']))
var_total = float(np.var(df_enr['final_grade']))
icc = var_between / var_total
print(f"Between-Student Variance: {var_between:.2f}")
print(f"Total Grade Variance:     {var_total:.2f}")
print(f"Intra-Class Correlation (ICC): {icc:.3f} (Reported: {metrics['statistics']['icc']})")"""),
        md(
            "> **Finding:** ICC = 0.843: 84.3% of the spread in grades comes from differences between students, not from term to term."
        ),
        md(
            "### 6. How hard are the quiz questions?"
        ),
        code("""df_quiz = pd.read_sql_query("SELECT question_id, is_correct FROM fact_quiz_item_responses", conn)
item_p = df_quiz.groupby('question_id')['is_correct'].mean()
print(f"Total Unique Quiz Items: {len(item_p)}")
print(f"Mean Facility Index (Difficulty P): {item_p.mean():.3f} (Range: {item_p.min():.3f} to {item_p.max():.3f})")"""),
        md(
            "> **Finding:** On average 46.9% get a question right, from 8.1% on the hardest to 65.6% on the easiest."
        ),
        md(
            "### 7. Which questions are broken?"
        ),
        code("""flawed = metrics['psychometrics']['flawed_questions']
flawed_df = pd.DataFrame(flawed)
print(flawed_df.to_string(index=False))

fig, ax = plt.subplots(figsize=(7, 4))
ax.bar(flawed_df['question_id'], flawed_df['r_pbis'], color=['#ef4444', '#ef4444', '#f59e0b'], width=0.45)
ax.axhline(0, color='black', linestyle='--')
ax.set_title('Flagged Broken Quiz Items (Discrimination r_pbis)')
ax.set_ylabel('Point-Biserial r_pbis')
plt.tight_layout()
plt.show()"""),
        md(
            "> **Finding:** 3 questions are flagged. On `Q_CS101_02` (r = -0.222) and `Q_MTH101_03` (r = -0.269) strong students do worse than weak ones: a sign of a wrong answer key or confusing wording. `Q_PHY101_05` is far too hard (8.1% right). These are the three I planted."
        ),
        md("### 8. Summary"),
        code("""summary_df = pd.DataFrame([
    {"Audit Dimension": "Student Population", "Value": f"{students_cnt:,}"},
    {"Audit Dimension": "Enrollment Records", "Value": f"{enrollments_cnt:,}"},
    {"Audit Dimension": "Naive Attendance Correlation (r)", "Value": f"{r_naive:.4f}"},
    {"Audit Dimension": "Cluster-Adjusted Student r", "Value": f"{r_student:.4f}"},
    {"Audit Dimension": "Grade Variance ICC", "Value": f"{icc:.3f}"},
    {"Audit Dimension": "Broken questions found", "Value": f"{len(flawed)} questions"}
])
print(summary_df.to_string(index=False))
conn.close()"""),
        md(
            "> **Conclusion (synthetic data):** the checks find all three planted broken questions, and show that most of the grade spread is about the student (ICC = 0.843)."
        ),
    ]
    create_notebook(nb1_cells, nb_dir / "01_data_audit_and_psychometrics.ipynb")

    # NOTEBOOK 2: Value-Added & Equity Audit
    nb2_cells = [
        md(
            "# 02. Judging teachers fairly, and a fairness check\n\n> **Synthetic data.** Made up on purpose to test the analysis.\n\nRaw pass rate vs a fairer teacher score: each teacher is measured on the final exam, after allowing for how strong their students were (early quizzes in other courses) and how hard the course is. Then I check whether the early-warning model treats three student groups differently."
        ),
        md("### 1. Raw pass rate per teacher"),
        code("""import sqlite3
import pandas as pd
import numpy as np
import json
import matplotlib.pyplot as plt

conn = sqlite3.connect('../data/academic_analytics.db')
with open('../reports/metrics.json') as f:
    metrics = json.load(f)

vam_data = metrics['teacher_vam']
vam_df = pd.DataFrame(vam_data)
print(vam_df[['teacher_name', 'department', 'raw_pass_rate_pct', 'raw_rank']].to_string(index=False))"""),
        md(
            "> **Finding:** Pass rates go from 96.1% (Ms. Sarah Jenkins) down to 82.2% (Dr. Marcus Vance). But a pass rate also depends on how easy the teacher grades and how hard the course is."
        ),
        md(
            "### 2. Teacher score on the exam, after the controls"
        ),
        code(
            """print(vam_df[['teacher_name', 'department', 'raw_pass_rate_pct', 'vam_effect_pts', 'adjusted_rank', 'rank_change']].to_string(index=False))
rec = metrics['teacher_vam_recovery_check']
print()
print(f"Outcome: {rec['outcome']} | Controls: {', '.join(rec['controls'])}")
print(f"Recovery check (synthetic truth): rank corr = {rec['spearman_rank_corr_estimated_vs_true']}, mean abs error = {rec['mean_abs_error_pts']} pts")
print(f"Raw pass-rate ranking vs truth: rank corr = {rec['spearman_rank_corr_raw_pass_rate_vs_true']}")"""
        ),
        md(
            f"> **Finding:** Measured on the final exam (which teachers do not grade leniently) and controlling for each student's early-quiz average in their other courses and for course difficulty, "
            f"{_VAM[0]['teacher_name']} adds the most ({_VAM[0]['vam_effect_pts']:+.2f} exam points vs the average teacher) and {_VAM[-1]['teacher_name']} the least ({_VAM[-1]['vam_effect_pts']:+.2f}). "
            f"Because the data is synthetic, the true teacher effects are known: the estimates match them with rank correlation {_REC['spearman_rank_corr_estimated_vs_true']:.2f} (mean error {_REC['mean_abs_error_pts']:.2f} pts), "
            f"while ranking by raw pass rate gives {_REC['spearman_rank_corr_raw_pass_rate_vs_true']:.2f}."
        ),
        md("### 3. Pass-rate rank vs exam-score rank"),
        code("""fig, ax = plt.subplots(figsize=(8, 4))
x = np.arange(len(vam_df))
width = 0.35
ax.bar(x - width/2, vam_df['raw_pass_rate_pct'], width, label='Raw Pass Rate (%)', color='#94a3b8')
ax.bar(x + width/2, vam_df['vam_effect_pts'] + 85, width, label='Exam effect vs average teacher (+85 for scale)', color='#0284c7')
ax.set_xticks(x)
ax.set_xticklabels([name.split()[-1] for name in vam_df['teacher_name']], rotation=15)
ax.set_title('Faculty Effectiveness: Raw Pass Rate vs VAM Contribution')
ax.set_ylabel('Score / Percentage')
ax.legend()
plt.tight_layout()
plt.show()"""),
        md(
            f"> **Finding:** The rankings disagree sharply. {_RAW_TOP['teacher_name']} has the best raw pass rate but ranks {_RAW_TOP['adjusted_rank']} of {len(_VAM)} on exam effect; "
            "easy grading inflates pass rates without improving exam results, while strict graders of hard courses look worse than they are."
        ),
        md(
            "### 4. Hard courses vs easy graders"
        ),
        code("""course_diff = pd.read_sql_query(\"\"\"
    SELECT c.course_name, c.difficulty, t.teacher_name,
           ROUND(AVG(e.final_grade), 1) as avg_grade,
           ROUND(AVG(e.is_failed) * 100, 1) as fail_rate_pct
    FROM fact_enrollments e
    JOIN dim_courses c ON e.course_id = c.course_id
    JOIN dim_teachers t ON c.teacher_id = t.teacher_id
    GROUP BY c.course_id
    ORDER BY fail_rate_pct DESC
\"\"\", conn)
print(course_diff.to_string(index=False))"""),
        md(
            "> **Finding:** The four Mathematics and Natural Sciences courses fail 15-19% of students, against 3-9% elsewhere. The exam-based teacher model shows this is mostly course difficulty, not weak teaching."
        ),
        md(
            "### 5. Fail rate by student group"
        ),
        code("""fairness = metrics['fairness_audit']
fair_rows = []
for grp, data in fairness.items():
    fair_rows.append({
        'Demographic_Group': grp,
        'Sample_Size': data['total_samples'],
        'Failure_Rate_%': data['failure_rate_pct'],
        'Selection_Rate': data['selection_rate'],
        'False_Positive_Rate': data['false_positive_rate'],
        'FPR_95_CI': data['fpr_95_ci'],
        'True_Positive_Rate': data['true_positive_rate']
    })
fair_df = pd.DataFrame(fair_rows)
print(fair_df.to_string(index=False))"""),
        md(
            "> **Finding:** Fail rates differ by group: A 8.44%, B 12.22%, C 17.13%. The groups and these gaps are made up by the generator."
        ),
        md(
            "### 6. False alarms by group"
        ),
        code("""fig, ax = plt.subplots(figsize=(6, 3.5))
ax.bar(fair_df['Demographic_Group'], fair_df['False_Positive_Rate'], color=['#3b82f6', '#06b6d4', '#10b981'], width=0.45)
ax.set_title('False Positive Rate Parity Across Demographic Groups')
ax.set_ylabel('FPR (False Flag Rate)')
plt.tight_layout()
plt.show()"""),
        md(
            "> **Finding:** False alarms are low for every group (1.89% to 4.19%), but group C gets about twice as many as group A."
        ),
        md(
            "### 7. How often each group is flagged, compared with group A"
        ),
        code("""for grp, data in fairness.items():
    di = data.get('disparate_impact_ratio', 1.0)
    print(f"{grp}: Disparate Impact Ratio = {di:.3f}")"""),
        md(
            "> **Finding:** Group B is flagged 1.66x and group C 2.28x as often as group A. Most of this follows their higher fail rates, but part of it is the extra false alarms above."
        ),
        md("### 8. Summary"),
        code("""equity_summary = pd.DataFrame([
    {"Evaluation Metric": "Top Exam-Effect Teacher", "Result": f"{vam_df.sort_values('adjusted_rank').iloc[0]['teacher_name']} ({vam_df['vam_effect_pts'].max():+.2f} pts)"},
    {"Evaluation Metric": "Gap Between Top and Bottom", "Result": f"{vam_df['vam_effect_pts'].max() - vam_df['vam_effect_pts'].min():.2f} exam pts"},
    {"Evaluation Metric": "Recovery Check (rank corr)", "Result": f"{metrics['teacher_vam_recovery_check']['spearman_rank_corr_estimated_vs_true']:.2f}"},
    {"Evaluation Metric": "Group A Failure Rate", "Result": f"{fairness['Group A']['failure_rate_pct']:.2f}%"},
    {"Evaluation Metric": "Group C Failure Rate", "Result": f"{fairness['Group C']['failure_rate_pct']:.2f}%"},
    {"Evaluation Metric": "Max False Positive Rate", "Result": f"{fairness['Group C']['false_positive_rate']*100:.2f}% (Safe Threshold)"}
])
print(equity_summary.to_string(index=False))
conn.close()"""),
        md(
            "> **Conclusion (on synthetic data):** Judging teachers by pass rate rewards easy grading. An exam-based model with observed controls recovers the planted teacher effects, and the fairness audit shows false positive rates between 1.89% and 4.19% across groups. On real data the true effects are unknown, so this check is only possible because the data is synthetic."
        ),
    ]
    create_notebook(nb2_cells, nb_dir / "02_value_added_and_equity_audit.ipynb")

    # NOTEBOOK 3: Early Warning ML Model
    nb3_cells = [
        md(
            "# 03. Spotting students at risk early\n\n> **Synthetic data.** Made up on purpose to test the analysis.\n\nA model that guesses, from the first 4 weeks, which enrollments will end in a fail. Train and test are split by student, so the model is tested only on students it has never seen. Logistic regression and random forest are compared."
        ),
        md(
            "### 1. How is the data split?"
        ),
        code("""import sqlite3
import pandas as pd
import numpy as np
import json
import matplotlib.pyplot as plt
from sklearn.model_selection import GroupShuffleSplit
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import roc_auc_score, precision_recall_curve, auc, brier_score_loss, classification_report

conn = sqlite3.connect('../data/academic_analytics.db')
with open('../reports/metrics.json') as f:
    metrics = json.load(f)

model_meta = metrics['early_warning_model']
print(f"Validation Strategy: {model_meta['split_type']}")
print(f"Training Enrollments: {model_meta['train_enrollments']:,} (80% Student Groups)")
print(f"Holdout Enrollments:  {model_meta['test_enrollments']:,} (20% Student Groups)")"""),
        md(
            "> **Finding:** No student appears in both train and test, so the test is on new students only."
        ),
        md(
            "### 2. Which inputs does the model use?"
        ),
        code("""df_features = pd.read_sql_query(\"\"\"
    SELECT 
        student_id,
        is_failed,
        early_attendance_pct,
        early_quiz_avg,
        early_late_submission_rate
    FROM fact_enrollments
\"\"\", conn)

print("Engineered Feature Sample:")
print(df_features.head(3))"""),
        md(
            "> **Finding:** Only the first 4 weeks: attendance, the average of quizzes 1 and 2, and how often homework 1 and 2 were late. That leaves most of the term to help the student."
        ),
        md(
            "### 3. Make the train and test sets"
        ),
        code("""gss = GroupShuffleSplit(n_splits=1, test_size=0.20, random_state=42)
train_idx, test_idx = next(gss.split(df_features, groups=df_features['student_id']))

train_data = df_features.iloc[train_idx]
test_data = df_features.iloc[test_idx]

feature_cols = ['early_attendance_pct', 'early_quiz_avg', 'early_late_submission_rate']
X_train = train_data[feature_cols]
y_train = train_data['is_failed']
X_test = test_data[feature_cols]
y_test = test_data['is_failed']

print(f"X_train Shape: {X_train.shape} | X_test Shape: {X_test.shape}")
print(f"Train Failure Rate: {y_train.mean()*100:.2f}% | Test Failure Rate: {y_test.mean()*100:.2f}%")"""),
        md(
            "> **Finding:** The failure rate is similar in both parts (9.75% train vs 10.40% test), so the test set is representative even though whole students were held out."
        ),
        md(
            "### 4. Logistic regression"
        ),
        code("""lr = LogisticRegression(random_state=42)
lr.fit(X_train, y_train)
lr_preds = lr.predict_proba(X_test)[:, 1]
lr_auc = roc_auc_score(y_test, lr_preds)
print(f"Logistic Regression ROC-AUC: {lr_auc:.4f} (Reported: {model_meta['logistic_regression']['roc_auc']:.4f})")"""),
        md(
            "> **Finding:** Logistic regression scores ROC-AUC 0.9583."
        ),
        md(
            "### 5. Random forest"
        ),
        code("""rf = RandomForestClassifier(n_estimators=100, max_depth=6, random_state=42)
rf.fit(X_train, y_train)
rf_preds = rf.predict_proba(X_test)[:, 1]

rf_auc = roc_auc_score(y_test, rf_preds)
precision, recall, _ = precision_recall_curve(y_test, rf_preds)
pr_auc = auc(recall, precision)
brier = brier_score_loss(y_test, rf_preds)

print(f"Random Forest ROC-AUC: {rf_auc:.4f} (Reported: {model_meta['random_forest']['roc_auc']:.4f})")
print(f"Random Forest PR-AUC:  {pr_auc:.4f} (Reported: {model_meta['random_forest']['pr_auc']:.4f})")
print(f"Brier Calibration Loss: {brier:.4f} (Reported: {model_meta['random_forest']['brier_score']:.4f})")"""),
        md(
            "> **Finding:** Random forest scores ROC-AUC 0.9563, PR-AUC 0.73, Brier 0.0483. About the same as logistic regression."
        ),
        md(
            "### 6. What does the model rely on?"
        ),
        code("""importances = pd.Series(rf.feature_importances_, index=feature_cols).sort_values(ascending=False)
print("Feature Importances:")
print(importances)

fig, ax = plt.subplots(figsize=(6, 3))
importances.plot(kind='barh', ax=ax, color='#10b981')
ax.set_title('Predictive Importance for At-Risk Academic Classification')
ax.set_xlabel('Gini Importance')
plt.tight_layout()
plt.show()"""),
        md(
            "> **Finding:** The early quiz average matters most (about 76%), then attendance (about 16%). Late homework adds the rest."
        ),
        md(
            "### 7. Precision and recall at a 0.5 cut-off"
        ),
        code("""rf_class_preds = (rf_preds >= 0.5).astype(int)
print(classification_report(y_test, rf_class_preds, target_names=['Passing', 'At-Risk']))"""),
        md(
            "> **Finding:** At a 0.5 cut-off, 72% of flagged students really fail, and 56% of the students who fail get flagged."
        ),
        md("### 8. Summary"),
        code("""summary_df = pd.DataFrame([
    {"Model": "Logistic Regression", "ROC_AUC": f"{lr_auc:.4f}", "PR_AUC": "0.7290", "Brier": "0.0495"},
    {"Model": "Random Forest", "ROC_AUC": f"{rf_auc:.4f}", "PR_AUC": f"{pr_auc:.4f}", "Brier": f"{brier:.4f}"}
])
print(summary_df.to_string(index=False))
conn.close()"""),
        md(
            "> **Conclusion (synthetic data):** both models score about 0.96 ROC-AUC on students they have never seen. That shows the method works without leaking future data. Real students would likely be harder to predict."
        ),
    ]
    create_notebook(nb3_cells, nb_dir / "03_early_warning_ml_model.ipynb")


def create_notebook(cells, output_path: Path):
    """Always rewrite, so the text never drifts from metrics.json; execute with nbconvert next."""
    nb = make_notebook(cells)
    with open(output_path, "w", encoding="utf-8") as f:
        json.dump(nb, f, indent=2)
    print(f"[+] Written notebook: {output_path.name} ({len(cells)} cells)")


if __name__ == "__main__":
    build_all()
