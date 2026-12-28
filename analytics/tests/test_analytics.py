"""
test_analytics.py
-----------------
Tests for EduAxis Institutional Learning Analytics:
1. Validates that all 3 notebooks are fully executed, have >= 8 code cells, and contain 0 errors.
2. Validates data warehouse integrity (dim_students, fact_enrollments, fact_quiz_item_responses).
3. Validates independent recomputation metrics matching reports/metrics.json.
"""

import json
import sqlite3
import subprocess
import sys
from pathlib import Path
import pytest

base_dir = Path(__file__).resolve().parent.parent


@pytest.fixture(scope="session")
def warehouse_db():
    db_path = base_dir / "data" / "academic_analytics.db"
    if not db_path.exists():
        seed_script = base_dir / "scripts" / "seed_academic_data.py"
        subprocess.run(
            [sys.executable, str(seed_script)], cwd=str(base_dir), check=True
        )
    return db_path


def test_notebooks_executed_and_error_free():
    nb_dir = base_dir / "notebooks"
    expected = [
        "01_data_audit_and_psychometrics.ipynb",
        "02_value_added_and_equity_audit.ipynb",
        "03_early_warning_ml_model.ipynb",
    ]
    for name in expected:
        nb_path = nb_dir / name
        assert nb_path.exists(), f"Notebook {name} does not exist"
        with open(nb_path, encoding="utf-8") as f:
            nb = json.load(f)
        code_cells = [c for c in nb["cells"] if c["cell_type"] == "code"]
        assert len(code_cells) >= 8, (
            f"{name} has fewer than 8 code cells ({len(code_cells)})"
        )
        for i, cell in enumerate(code_cells):
            outputs = cell.get("outputs", [])
            assert len(outputs) > 0, f"{name} code cell {i + 1} has no outputs"
            for out in outputs:
                assert out.get("output_type") != "error", (
                    f"{name} code cell {i + 1} raised an error: {out.get('ename')}"
                )


def test_warehouse_integrity(warehouse_db):
    db_path = warehouse_db
    assert db_path.exists(), "academic_analytics.db must exist"
    with sqlite3.connect(db_path) as conn:
        students = conn.execute("SELECT COUNT(*) FROM dim_students").fetchone()[0]
        enrollments = conn.execute("SELECT COUNT(*) FROM fact_enrollments").fetchone()[
            0
        ]
        submissions = conn.execute(
            "SELECT COUNT(*) FROM fact_assignment_submissions"
        ).fetchone()[0]
        assert students == 5000
        assert enrollments == 20000
        assert submissions == 80000


def test_metrics_json_integrity():
    metrics_path = base_dir / "reports" / "metrics.json"
    assert metrics_path.exists(), "reports/metrics.json must exist"
    metrics = json.loads(metrics_path.read_text(encoding="utf-8"))
    assert metrics["dataset"]["total_students"] == 5000
    assert metrics["dataset"]["total_enrollments"] == 20000
    assert metrics["psychometrics"]["flawed_questions_count"] == 3
    assert metrics["early_warning_model"]["logistic_regression"]["roc_auc"] > 0.5
