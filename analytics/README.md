# EduAxis student analytics (synthetic data)

All data here is made up: 5,000 fake students in 3 fake schools. I planted known effects in it (broken quiz questions, teachers whose pass rate is misleading, a late-work penalty) and checked that the analysis finds them. The results show that the methods work, not facts about a real school.

- What was planted: [data/GROUND_TRUTH.md](data/GROUND_TRUTH.md)
- What the analysis found: [reports/FINDINGS.md](reports/FINDINGS.md)
- The tables and columns: [data/data_dictionary.md](data/data_dictionary.md)
- Charts in one page: [dashboard/index.html](dashboard/index.html)

## Run it

From this folder, with Python 3.12:

```powershell
pip install -r requirements.txt
python scripts/seed_academic_data.py
python sql/run_sql_analytics.py
python notebooks/run_eduaxis_analytics.py
python scripts/render_docs.py
python -m pytest tests -q
```

| Step | What it does |
|---|---|
| `seed_academic_data.py` | Makes the fake data in `data/academic_analytics.db` and the CSVs in `dashboard/bi_exports/` |
| `run_sql_analytics.py` | Runs the 6 SQL queries in `sql/` and saves the results in `sql/outputs/` |
| `run_eduaxis_analytics.py` | The main analysis. Writes the charts, `dashboard/index.html` and `reports/metrics.json` |
| `render_docs.py` | Fills `reports/FINDINGS.md` from `metrics.json`, so no number is typed by hand |

The 3 notebooks in `notebooks/` are already run. To rebuild one, delete it, run `python notebooks/generate_eduaxis_notebooks.py`, then run it with `jupyter nbconvert --execute --inplace`.

## Power BI and Tableau

- `dashboard/pbip/` holds a Power BI data model (tables, links and measures) with an empty report page (no charts built in Power BI yet). Set its `DataFolder` setting to your `dashboard/bi_exports` folder.
- `dashboard/powerbi/` has the measures and colour theme. `dashboard/tableau/calculated_fields.txt` has the same measures as Tableau formulas.
