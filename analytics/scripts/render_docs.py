"""
render_docs.py
--------------
Compiles markdown documentation (README.md, reports/FINDINGS.md) by injecting
verified metrics directly from reports/metrics.json.
No numbers are typed in by hand.
"""

import os
import re
import json


def get_nested(data, path):
    keys = path.split(".")
    val = data
    for k in keys:
        if isinstance(val, dict) and k in val:
            val = val[k]
        elif isinstance(val, list) and k.isdigit():
            val = val[int(k)]
        else:
            return f"MISSING:{path}"
    return val


def render_file(template_path, output_path, metrics):
    with open(template_path, "r", encoding="utf-8") as f:
        content = f.read()

    def replacer(match):
        path = match.group(1).strip()
        val = get_nested(metrics, path)
        if isinstance(val, bool):
            return str(val)
        elif isinstance(val, float):
            return f"{val:,.2f}" if abs(val) >= 100 else f"{val}"
        elif isinstance(val, int):
            return f"{val:,}"
        return str(val)

    # {% for q in metrics.some.list %} ... {{ q.key }} ... {% endfor %}
    def loop_replacer(match):
        var, path, body = match.group(1), match.group(2), match.group(3)
        items = get_nested(metrics, path)
        if not isinstance(items, list):
            return f"MISSING:{path}"
        out = []
        for item in items:
            out.append(
                re.sub(
                    r"\{\{\s*" + var + r"\.(\w+)\s*\}\}",
                    lambda m: str(item.get(m.group(1), f"MISSING:{m.group(1)}")),
                    body,
                )
            )
        return "".join(out)

    content = re.sub(
        r"\{%\s*for\s+(\w+)\s+in\s+metrics\.([\w.]+)\s*%\}\n(.*?)\{%\s*endfor\s*%\}\n?",
        loop_replacer,
        content,
        flags=re.S,
    )
    # Keys may contain spaces (e.g. "Group A")
    rendered = re.sub(r"\{\{metrics\.([a-zA-Z0-9_\. ]+?)\}\}", replacer, content)
    leftovers = re.findall(r"\{\{.*?\}\}|\{%.*?%\}|MISSING:\S+", rendered)
    if leftovers:
        raise SystemExit(f"Unrendered placeholders in {output_path}: {leftovers[:5]}")
    with open(output_path, "w", encoding="utf-8") as f:
        f.write(rendered)
    print(f"[+] Rendered {output_path} from {template_path}")


def main():
    base_dir = os.path.dirname(os.path.abspath(__file__))
    project_root = os.path.abspath(os.path.join(base_dir, ".."))
    metrics_path = os.path.join(project_root, "reports", "metrics.json")

    with open(metrics_path, "r", encoding="utf-8") as f:
        metrics = json.load(f)

    # Render reports/FINDINGS.md (README.md is maintained directly and must not be overwritten)
    findings_template = os.path.join(project_root, "templates", "FINDINGS.md.jinja")
    findings_out = os.path.join(project_root, "reports", "FINDINGS.md")
    if os.path.exists(findings_template):
        render_file(findings_template, findings_out, metrics)


if __name__ == "__main__":
    main()
