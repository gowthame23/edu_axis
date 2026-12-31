"""
Main EduAxis analytics run.

- Attendance vs grade, per enrollment and per student.
- Quiz question checks (how hard, and whether strong students do better).
- Fair teacher scores on the final exam, after controls.
- Early-warning model, split by student, and a fairness check across groups.
- Writes the charts, dashboard and reports/metrics.json.
"""

import os
import json
import sqlite3
import numpy as np
import pandas as pd
from scipy import stats
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
from sklearn.model_selection import GroupShuffleSplit
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    roc_auc_score,
    roc_curve,
    precision_score,
    recall_score,
    f1_score,
    average_precision_score,
    brier_score_loss,
)


def compute_wilson_ci(k, n, confidence=0.95):
    if n == 0:
        return 0.0, 0.0
    z = stats.norm.ppf(1 - (1 - confidence) / 2)
    p_hat = k / n
    denom = 1 + (z**2) / n
    center = (p_hat + (z**2) / (2 * n)) / denom
    margin = (z * np.sqrt((p_hat * (1 - p_hat) + (z**2) / (4 * n)) / n)) / denom
    return round(float(max(0.0, center - margin)), 4), round(
        float(min(1.0, center + margin)), 4
    )


def main():
    base_dir = os.path.dirname(os.path.abspath(__file__))
    project_root = os.path.abspath(os.path.join(base_dir, ".."))
    db_path = os.path.join(project_root, "data", "academic_analytics.db")
    dashboard_dir = os.path.join(project_root, "dashboard")
    reports_dir = os.path.join(project_root, "reports")
    os.makedirs(dashboard_dir, exist_ok=True)
    os.makedirs(reports_dir, exist_ok=True)

    print(f"Loading data from {db_path}...")
    conn = sqlite3.connect(db_path)

    # Load Enrollments with Student & Course metadata
    df_enr = pd.read_sql_query(
        """
        SELECT 
            e.enrollment_id,
            e.student_id,
            e.school_id,
            e.course_id,
            e.term,
            e.early_attendance_pct,
            e.early_quiz_avg,
            e.early_late_submission_rate,
            e.total_attendance_pct,
            e.final_assignment_score,
            e.final_exam_score,
            e.final_grade,
            e.is_failed,
            e.risk_level,
            s.demographic_group,
            s.is_first_gen,
            s.financial_aid,
            c.department,
            c.difficulty AS course_difficulty,
            c.teacher_id,
            t.teacher_name,
            t.true_value_add
        FROM fact_enrollments e
        JOIN dim_students s ON e.student_id = s.student_id
        JOIN dim_courses c ON e.course_id = c.course_id
        JOIN dim_teachers t ON c.teacher_id = t.teacher_id
    """,
        conn,
    )

    # Load Item Responses for Psychometrics
    df_items = pd.read_sql_query(
        """
        SELECT 
            r.question_id,
            r.course_id,
            r.student_id,
            r.is_broken_item,
            r.is_correct,
            r.time_spent_seconds,
            e.final_grade
        FROM fact_quiz_item_responses r
        JOIN fact_enrollments e ON r.student_id = e.student_id AND r.course_id = e.course_id
    """,
        conn,
    )
    conn.close()

    total_enrollments = len(df_enr)
    total_failed = int(df_enr["is_failed"].sum())
    overall_failure_rate = round((total_failed / total_enrollments) * 100, 2)
    print(
        f"enrollments: {total_enrollments:,} | Total Failed: {total_failed:,} ({overall_failure_rate}%)"
    )

    # 1. Statistical correlation and pseudo-replication audit (e3)
    print("\n--- PART 1: CORRELATION & PSEUDO-REPLICATION AUDIT (E3) ---")
    # Naive correlation (all enrollment rows treated as independent)
    r_naive, p_naive = stats.pearsonr(
        df_enr["total_attendance_pct"], df_enr["final_grade"]
    )

    # Student-level aggregated correlation (eliminating repeated measures inflation)
    student_agg = df_enr.groupby("student_id")[
        ["total_attendance_pct", "final_grade"]
    ].mean()
    r_student, p_student = stats.pearsonr(
        student_agg["total_attendance_pct"], student_agg["final_grade"]
    )

    # Calculate Intraclass Correlation Coefficient (ICC) for repeated student grades
    # Between-student variance vs total variance
    student_means = df_enr.groupby("student_id")["final_grade"].mean()
    var_between = float(np.var(student_means))
    var_total = float(np.var(df_enr["final_grade"]))
    icc_val = round(float(var_between / var_total), 3)

    print(
        f"Naive Pearson r (N={total_enrollments:,}): {r_naive:.4f} (p = {p_naive:.4e})"
    )
    print(
        f"Student-Level Pearson r (N={len(student_agg):,}): {r_student:.4f} (p = {p_student:.4e})"
    )
    print(f"Intraclass Correlation Coefficient (ICC): {icc_val}")

    # 2. Psychometric item analysis (e6)
    print("\n--- PART 2: PSYCHOMETRIC ITEM ANALYSIS (E6) ---")
    item_stats = []
    broken_items_flagged = []

    for qid, qdf in df_items.groupby("question_id"):
        p_val = round(float(qdf["is_correct"].mean()), 3)  # Difficulty

        # Point-Biserial Discrimination r_pbis
        # r_pbis = (Mean_correct - Mean_incorrect) / Std_total * sqrt(p * (1-p))
        std_grade = float(np.std(qdf["final_grade"]))
        if std_grade > 0 and 0 < p_val < 1:
            mean_1 = float(qdf.loc[qdf["is_correct"] == 1, "final_grade"].mean())
            mean_0 = float(qdf.loc[qdf["is_correct"] == 0, "final_grade"].mean())
            r_pbis = round(
                ((mean_1 - mean_0) / std_grade) * np.sqrt(p_val * (1 - p_val)), 3
            )
        else:
            r_pbis = 0.0

        is_broken = int(qdf["is_broken_item"].iloc[0])
        status = "Good"
        if r_pbis < 0:
            status = "FLAW: Negative Discrimination (Keying Error)"
            broken_items_flagged.append(
                {"question_id": qid, "p_val": p_val, "r_pbis": r_pbis, "flaw": status}
            )
        elif p_val < 0.15:
            status = "FLAW: Extreme Difficulty (P < 0.15)"
            broken_items_flagged.append(
                {"question_id": qid, "p_val": p_val, "r_pbis": r_pbis, "flaw": status}
            )

        item_stats.append(
            {
                "question_id": qid,
                "attempts": len(qdf),
                "difficulty_p": p_val,
                "discrimination_rpbis": r_pbis,
                "is_broken": is_broken,
                "status": status,
            }
        )

    print(f"Total Quiz Questions Analyzed: {len(item_stats)}")
    print(f"Flawed Questions Caught: {len(broken_items_flagged)}")
    for b in broken_items_flagged:
        print(
            f"  -> {b['question_id']}: Difficulty P={b['p_val']}, Discrimination r_pbis={b['r_pbis']} [{b['flaw']}]"
        )

    # 3. Teacher value-added model (vam) analysis (e5)
    print("\n--- PART 3: TEACHER VALUE-ADDED MODEL (VAM) (E5) ---")
    # Raw ranking
    raw_teacher = (
        df_enr.groupby("teacher_name")
        .agg(
            raw_pass_rate=("is_failed", lambda x: round(100.0 * (1 - x.mean()), 1)),
            mean_grade=("final_grade", "mean"),
            student_count=("enrollment_id", "count"),
            dept=("department", "first"),
        )
        .reset_index()
    )
    raw_teacher["raw_rank"] = (
        raw_teacher["raw_pass_rate"].rank(ascending=False, method="min").astype(int)
    )

    # Covariate-adjusted value-added estimation
    # Outcome: final EXAM score. The final grade is not used because it includes
    # each teacher's own grading leniency, so a lenient grader would look like a
    # great teacher (an earlier version of this model made exactly that mistake).
    # Controls, all observed data (no hidden simulator values):
    #   prior_ability     = the student's mean early-quiz score in their OTHER
    #                       courses (leave-one-out), so the teacher being rated
    #                       does not feed into the student's own baseline
    #   course_difficulty = the course's difficulty rating
    # Model: exam = sum(tau_k * Teacher_k) + b1 * prior_ability + b2 * difficulty
    # Effects are reported relative to the average teacher (mean = 0).
    from sklearn.linear_model import LinearRegression

    quiz = df_enr.groupby("student_id")["early_quiz_avg"]
    n_courses = quiz.transform("count")
    df_enr["prior_ability"] = (quiz.transform("sum") - df_enr["early_quiz_avg"]) / (
        n_courses - 1
    ).where(n_courses > 1)
    vam_df = df_enr.dropna(subset=["prior_ability"])

    X_cov = pd.get_dummies(vam_df["teacher_name"], dtype=float)
    teacher_cols = list(X_cov.columns)
    X_cov["prior_ability"] = vam_df["prior_ability"]
    X_cov["course_difficulty"] = vam_df["course_difficulty"]
    vam_model = LinearRegression(fit_intercept=False)
    vam_model.fit(X_cov, vam_df["final_exam_score"])

    effects = pd.Series(vam_model.coef_[: len(teacher_cols)], index=teacher_cols)
    effects = effects - effects.mean()
    vam_scores = {t: round(float(v), 2) for t, v in effects.items()}

    raw_teacher["vam_effect"] = raw_teacher["teacher_name"].map(vam_scores)
    raw_teacher["adjusted_rank"] = (
        raw_teacher["vam_effect"].rank(ascending=False, method="min").astype(int)
    )
    raw_teacher = raw_teacher.sort_values("adjusted_rank")

    # Recovery check (possible only because the data is synthetic): compare the
    # estimated effects with the generator's true teacher effects. The true
    # values are used here for checking only, never as a model input.
    true_effect = df_enr.groupby("teacher_name")["true_value_add"].first()
    true_rel = true_effect - true_effect.mean()
    rho, _ = stats.spearmanr(effects[true_rel.index], true_rel)
    raw_rho, _ = stats.spearmanr(
        raw_teacher.set_index("teacher_name")["raw_pass_rate"][true_rel.index], true_rel
    )
    vam_recovery = {
        "spearman_rank_corr_estimated_vs_true": round(float(rho), 4),
        "spearman_rank_corr_raw_pass_rate_vs_true": round(float(raw_rho), 4),
        "mean_abs_error_pts": round(float((effects[true_rel.index] - true_rel).abs().mean()), 2),
        "outcome": "final_exam_score",
        "controls": ["prior_ability (mean early-quiz score in the student's other courses)", "course_difficulty"],
        "enrollments_used": int(len(vam_df)),
    }
    print(
        f"  Recovery check vs generator truth: Spearman rho = {vam_recovery['spearman_rank_corr_estimated_vs_true']} "
        f"(raw pass-rate ranking: {vam_recovery['spearman_rank_corr_raw_pass_rate_vs_true']}), "
        f"mean abs error = {vam_recovery['mean_abs_error_pts']} pts"
    )

    teacher_summary = []
    for _, r in raw_teacher.iterrows():
        teacher_summary.append(
            {
                "teacher_name": r["teacher_name"],
                "department": r["dept"],
                "raw_pass_rate_pct": r["raw_pass_rate"],
                "raw_rank": int(r["raw_rank"]),
                "vam_effect_pts": r["vam_effect"],
                "adjusted_rank": int(r["adjusted_rank"]),
                "rank_change": int(r["raw_rank"] - r["adjusted_rank"]),
            }
        )
        print(
            f"  {r['teacher_name']} ({r['dept']}): Raw Rank {r['raw_rank']} (Pass {r['raw_pass_rate']}%) -> VAM Rank {r['adjusted_rank']} (Effect: {r['vam_effect']:+.2f} pts)"
        )

    # 4. Algorithmic early-warning predictive model (e1 and e2)
    print("\n--- PART 4: EARLY-WARNING MODEL WITH GROUPSHUFFLESPLIT (E1, E2) ---")
    # Only inputs from the first 4 weeks:
    early_features = [
        "early_attendance_pct",
        "early_quiz_avg",
        "early_late_submission_rate",
    ]
    X_early = df_enr[early_features].values
    y_target = df_enr["is_failed"].values
    groups = df_enr["student_id"].values

    # GroupShuffleSplit on student_id to prevent student data leakage
    gss = GroupShuffleSplit(n_splits=1, test_size=0.20, random_state=42)
    train_idx, test_idx = next(gss.split(X_early, y_target, groups=groups))

    X_train, X_test = X_early[train_idx], X_early[test_idx]
    y_train, y_test = y_target[train_idx], y_target[test_idx]
    test_students = df_enr.iloc[test_idx]

    print(
        f"Group Split: Train = {len(y_train):,} enrollments | Test (Cold-Start Students) = {len(y_test):,} enrollments"
    )

    # 1. Baseline: Logistic Regression
    lr = LogisticRegression(max_iter=1000, random_state=42)
    lr.fit(X_train, y_train)
    y_prob_lr = lr.predict_proba(X_test)[:, 1]

    # 2. Advanced: Random forest
    rf = RandomForestClassifier(
        n_estimators=100, max_depth=6, random_state=42, min_samples_leaf=10
    )
    rf.fit(X_train, y_train)
    y_prob_rf = rf.predict_proba(X_test)[:, 1]
    y_pred_rf = (y_prob_rf >= 0.5).astype(int)

    auc_lr = round(float(roc_auc_score(y_test, y_prob_lr)), 4)
    auc_rf = round(float(roc_auc_score(y_test, y_prob_rf)), 4)
    pr_auc_rf = round(float(average_precision_score(y_test, y_prob_rf)), 4)
    brier_rf = round(float(brier_score_loss(y_test, y_prob_rf)), 4)
    prec_rf = round(float(precision_score(y_test, y_pred_rf, zero_division=0)), 4)
    rec_rf = round(float(recall_score(y_test, y_pred_rf, zero_division=0)), 4)
    f1_rf = round(float(f1_score(y_test, y_pred_rf, zero_division=0)), 4)

    print("Early-Warning Performance (Unseen Test Students):")
    print(f"  Logistic Regression ROC-AUC: {auc_lr}")
    print(f"  Random Forest ROC-AUC:       {auc_rf}")
    print(f"  Random Forest PR-AUC:        {pr_auc_rf}")
    print(f"  Random Forest Brier Score:   {brier_rf}")
    print(f"  F1-Score: {f1_rf} (Precision: {prec_rf}, Recall: {rec_rf})")

    # 5. Algorithmic fairness audit
    print("\n--- PART 5: ALGORITHMIC FAIRNESS AUDIT ---")
    test_students = test_students.copy()
    test_students["y_true"] = y_test
    test_students["y_pred"] = y_pred_rf

    fairness_results = {}
    for grp, gdf in test_students.groupby("demographic_group"):
        n_grp = len(gdf)
        actual_pos = int(gdf["y_true"].sum())
        actual_neg = n_grp - actual_pos

        fp = int(((gdf["y_true"] == 0) & (gdf["y_pred"] == 1)).sum())
        tp = int(((gdf["y_true"] == 1) & (gdf["y_pred"] == 1)).sum())

        fpr = round(float(fp / actual_neg) if actual_neg > 0 else 0.0, 4)
        fpr_ci_low, fpr_ci_high = compute_wilson_ci(fp, actual_neg)
        tpr = round(float(tp / actual_pos) if actual_pos > 0 else 0.0, 4)
        selection_rate = round(float(gdf["y_pred"].mean()), 4)

        fairness_results[grp] = {
            "total_samples": n_grp,
            "failure_rate_pct": round(float(gdf["y_true"].mean()) * 100, 2),
            "selection_rate": selection_rate,
            "false_positive_rate": fpr,
            "fpr_95_ci": [fpr_ci_low, fpr_ci_high],
            "true_positive_rate": tpr,
        }
        print(
            f"  {grp}: Failure Rate={fairness_results[grp]['failure_rate_pct']}%, FPR={fpr} (95% CI: [{fpr_ci_low}, {fpr_ci_high}]), TPR={tpr}"
        )

    # Disparate Impact Ratio relative to Group A baseline
    base_sr = fairness_results["Group A"]["selection_rate"]
    for grp in ["Group B", "Group C"]:
        di_ratio = round(
            fairness_results[grp]["selection_rate"] / base_sr if base_sr > 0 else 1.0, 3
        )
        fairness_results[grp]["disparate_impact_ratio"] = di_ratio
        print(f"  {grp} Disparate Impact Ratio: {di_ratio}")

    # 6. Static charts for dashboard
    plt.style.use(
        "seaborn-v0_8-whitegrid"
        if "seaborn-v0_8-whitegrid" in plt.style.available
        else "default"
    )

    # 6.1 ROC Curve
    fig, ax = plt.subplots(figsize=(8, 6))
    fpr_lr, tpr_lr, _ = roc_curve(y_test, y_prob_lr)
    fpr_rf, tpr_rf, _ = roc_curve(y_test, y_prob_rf)
    ax.plot(
        fpr_lr,
        tpr_lr,
        label=f"Logistic Regression (AUC = {auc_lr:.3f})",
        color="#3b82f6",
        lw=2,
    )
    ax.plot(
        fpr_rf,
        tpr_rf,
        label=f"Random Forest (AUC = {auc_rf:.3f})",
        color="#10b981",
        lw=2.5,
    )
    ax.plot([0, 1], [0, 1], "k--", alpha=0.5, label="Chance Baseline (AUC = 0.500)")
    ax.set_title(
        "Early-Warning Failure Prediction ROC (tested on unseen students)",
        fontsize=12,
        fontweight="bold",
    )
    ax.set_xlabel("False Positive Rate")
    ax.set_ylabel("True Positive Rate")
    ax.legend(loc="lower right")
    plt.tight_layout()
    plt.savefig(
        os.path.join(dashboard_dir, "at_risk_roc_and_confusion_matrix.png"), dpi=150
    )
    plt.close()

    # 6.2 Attendance Deciles
    fig, ax = plt.subplots(figsize=(8, 5))
    att_deciles = (
        df_enr.groupby(
            pd.cut(df_enr["total_attendance_pct"], bins=[0, 50, 60, 70, 80, 90, 100])
        )["is_failed"].mean()
        * 100
    )
    dec_labels = ["<50%", "50-60%", "60-70%", "70-80%", "80-90%", "90-100%"]
    ax.bar(dec_labels, att_deciles.values, color="#f43f5e", width=0.6)
    ax.set_title(
        "Course Failure Rate (%) by Attendance Decile (20,000 Enrollments)",
        fontsize=12,
        fontweight="bold",
    )
    ax.set_xlabel("Attendance Decile")
    ax.set_ylabel("Failure Rate (%)")
    for i, v in enumerate(att_deciles.values):
        ax.text(i, v + 1.5, f"{v:.1f}%", ha="center", fontweight="bold")
    ax.set_ylim(0, 90)
    plt.tight_layout()
    plt.savefig(
        os.path.join(dashboard_dir, "attendance_vs_grades_correlation.png"), dpi=150
    )
    plt.close()

    # 7. Compile reports/metrics.json
    metrics = {
        "dataset": {
            "type": "SYNTHETIC DATA",
            "total_students": len(df_enr["student_id"].unique()),
            "total_enrollments": total_enrollments,
            "schools_count": 3,
            "terms_count": 4,
            "overall_failure_rate_pct": overall_failure_rate,
        },
        "statistics": {
            "attendance_grade_naive_r": round(r_naive, 4),
            "attendance_grade_student_r": round(r_student, 4),
            "icc": icc_val,
        },
        "psychometrics": {
            "total_questions": len(item_stats),
            "flawed_questions_count": len(broken_items_flagged),
            "flawed_questions": broken_items_flagged,
        },
        "teacher_vam": teacher_summary,
        "teacher_vam_recovery_check": vam_recovery,
        "early_warning_model": {
            "split_type": "GroupShuffleSplit (Grouped by student_id, 20% Cold-Start)",
            "train_enrollments": len(y_train),
            "test_enrollments": len(y_test),
            "logistic_regression": {"roc_auc": auc_lr},
            "random_forest": {
                "roc_auc": auc_rf,
                "pr_auc": pr_auc_rf,
                "brier_score": brier_rf,
                "precision": prec_rf,
                "recall": rec_rf,
                "f1_score": f1_rf,
            },
        },
        "fairness_audit": fairness_results,
    }

    metrics_path = os.path.join(reports_dir, "metrics.json")
    with open(metrics_path, "w", encoding="utf-8") as f:
        json.dump(metrics, f, indent=2)
    print("\n[+] Successfully compiled reports/metrics.json")

    # 8. Generate interactive plotly html dashboard
    html_dashboard_path = os.path.join(dashboard_dir, "index.html")
    with open(html_dashboard_path, "w", encoding="utf-8") as f:
        f.write(f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>EduAxis analytics dashboard</title>
  <script src="https://cdn.plot.ly/plotly-2.27.0.min.js"></script>
  <style>
    body {{ font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; background: #0f172a; color: #f8fafc; }}
    .header {{ padding: 24px 32px; background: #1e293b; border-bottom: 1px solid #334155; display: flex; justify-content: space-between; align-items: center; }}
    .header h1 {{ margin: 0; font-size: 24px; color: #38bdf8; }}
    .badge {{ background: #dc2626; color: #fff; padding: 4px 10px; border-radius: 9999px; font-size: 12px; font-weight: bold; }}
    .container {{ padding: 32px; max-width: 1400px; margin: 0 auto; }}
    .kpi-row {{ display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; margin-bottom: 30px; }}
    .kpi-card {{ background: #1e293b; border: 1px solid #334155; border-radius: 8px; padding: 20px; text-align: center; }}
    .kpi-val {{ font-size: 32px; font-weight: bold; color: #38bdf8; margin: 8px 0; }}
    .kpi-lbl {{ font-size: 13px; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.05em; }}
    .chart-grid {{ display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-bottom: 30px; }}
    .chart-box {{ background: #1e293b; border: 1px solid #334155; border-radius: 8px; padding: 20px; min-height: 420px; }}
    .footer {{ text-align: center; padding: 20px; color: #64748b; font-size: 13px; border-top: 1px solid #334155; }}
  </style>
</head>
<body>
  <div class="header">
    <div>
      <h1>EduAxis student analytics</h1>
      <span style="color: #94a3b8; font-size: 14px;">Student results and early warning (3 synthetic schools)</span>
    </div>
    <span class="badge">SYNTHETIC DATA</span>
  </div>
  <div class="container">
    <div class="kpi-row">
      <div class="kpi-card">
        <div class="kpi-lbl">Students</div>
        <div class="kpi-val">5,000</div>
        <div style="font-size: 12px; color: #10b981;">20,000 enrollments</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-lbl">Fail rate</div>
        <div class="kpi-val" style="color: #f43f5e;">{overall_failure_rate}%</div>
        <div style="font-size: 12px; color: #94a3b8;">{total_failed:,} failed enrollments</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-lbl">Attendance vs grade (r, per student)</div>
        <div class="kpi-val">{r_student:.3f}</div>
        <div style="font-size: 12px; color: #38bdf8;">ICC: {icc_val}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-lbl">Early-warning ROC-AUC</div>
        <div class="kpi-val" style="color: #10b981;">{auc_rf:.3f}</div>
        <div style="font-size: 12px; color: #94a3b8;">tested on unseen students</div>
      </div>
    </div>
    
    <div class="chart-grid">
      <div class="chart-box" id="attChart"></div>
      <div class="chart-box" id="vamChart"></div>
    </div>
    
    <div class="chart-grid">
      <div class="chart-box" id="fairnessChart"></div>
      <div class="chart-box" id="itemChart"></div>
    </div>
  </div>
  
  <div class="footer">
    EduAxis analytics &bull; synthetic data &bull; quiz checks and teacher scores
  </div>

  <script>
    // Hide the chart toolbar: it covered the chart titles
    Plotly.setPlotConfig({{displayModeBar: false}});
    const darkLayout = {{
      paper_bgcolor: '#1e293b',
      plot_bgcolor: '#1e293b',
      font: {{ color: '#f8fafc', family: 'sans-serif' }},
      margin: {{ t: 40, b: 40, l: 60, r: 20 }}
    }};

    // Attendance Deciles Chart
    Plotly.newPlot('attChart', [{{
      x: ['<50%', '50-60%', '60-70%', '70-80%', '80-90%', '90-100%'],
      y: {json.dumps([round(float(v), 1) for v in att_deciles.values])},
      type: 'bar',
      marker: {{ color: '#f43f5e' }}
    }}], {{
      ...darkLayout,
      title: '<b>Course Failure Rate (%) by Attendance Decile</b>',
      yaxis: {{ title: 'Failure Rate (%)' }}
    }});

    // Teacher VAM Comparison Chart
    const teachers = {json.dumps([t["teacher_name"] for t in teacher_summary])};
    const rawRanks = {json.dumps([t["raw_rank"] for t in teacher_summary])};
    const vamRanks = {json.dumps([t["adjusted_rank"] for t in teacher_summary])};
    Plotly.newPlot('vamChart', [
      {{ x: teachers, y: rawRanks, name: 'Raw Pass Rank', type: 'bar', marker: {{ color: '#64748b' }} }},
      {{ x: teachers, y: vamRanks, name: 'Covariate-Adjusted VAM Rank', type: 'bar', marker: {{ color: '#38bdf8' }} }}
    ], {{
      ...darkLayout,
      barmode: 'group',
      title: '<b>Teacher Evaluation: Raw Pass Rank vs Adjusted VAM Rank</b>',
      yaxis: {{ title: 'Rank (1 = Top)', autorange: 'reversed' }}
    }});

    // Fairness Audit Chart
    const demoGroups = {json.dumps(list(fairness_results.keys()))};
    const fprs = {json.dumps([v["false_positive_rate"] for v in fairness_results.values()])};
    Plotly.newPlot('fairnessChart', [{{
      x: demoGroups,
      y: fprs,
      type: 'bar',
      marker: {{ color: '#10b981' }}
    }}], {{
      ...darkLayout,
      title: '<b>Algorithmic Fairness: False Positive Rate (FPR) Parity</b>',
      yaxis: {{ title: 'FPR (Erroneously Flagged At-Risk)' }}
    }});

    // Item Psychometrics Scatter
    const itemQids = {json.dumps([it["question_id"] for it in item_stats])};
    const itemDiffs = {json.dumps([it["difficulty_p"] for it in item_stats])};
    const itemDiscs = {json.dumps([it["discrimination_rpbis"] for it in item_stats])};
    const itemColors = {json.dumps(["#f43f5e" if it["is_broken"] else "#38bdf8" for it in item_stats])};
    Plotly.newPlot('itemChart', [{{
      x: itemDiffs,
      y: itemDiscs,
      text: itemQids,
      mode: 'markers',
      marker: {{ size: 10, color: itemColors }}
    }}], {{
      ...darkLayout,
      title: '<b>Psychometric Item Analysis (Difficulty vs Discrimination)</b>',
      xaxis: {{ title: 'Item Difficulty P-value (Facility Index)' }},
      yaxis: {{ title: 'Item Discrimination r_pbis' }}
    }});
    // Give axis labels room so long names are not cut off
    document.querySelectorAll('.js-plotly-plot').forEach(function (el) {{
      if (el._fullLayout && el._fullLayout.xaxis) Plotly.relayout(el, {{ 'xaxis.automargin': true, 'yaxis.automargin': true }});
    }});
  </script>
</body>
</html>
""")
    print(f"[+] Saved interactive Plotly dashboard to {html_dashboard_path}")
    print("\n[SUCCESS] EduAxis analytics executed successfully.")


if __name__ == "__main__":
    main()
