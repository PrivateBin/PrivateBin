#!/usr/bin/env python3
"""Check overall and PR diff line coverage from a Clover XML report."""

import argparse
import os
import re
import subprocess
import sys
import xml.etree.ElementTree as ET


def normalize_path(file_path, repo_root):
    """Convert an absolute or relative path from Clover XML to a repo-relative POSIX path."""
    if os.path.isabs(file_path):
        rel = os.path.relpath(file_path, repo_root)
    else:
        rel = os.path.normpath(file_path)
    return rel.replace(os.sep, "/")


def parse_clover(clover_path, repo_root):
    """Return (covered_statements, total_statements, line_counts_by_file)."""
    tree = ET.parse(clover_path)
    root = tree.getroot()
    project = root.find("project")
    if project is None:
        raise ValueError(f"Missing <project> element in {clover_path}")

    metrics = project.find("metrics")
    if metrics is None:
        raise ValueError(f"Missing project <metrics> element in {clover_path}")

    total_statements = int(metrics.attrib.get("statements", "0"))
    covered_statements = int(metrics.attrib.get("coveredstatements", "0"))

    line_counts = {}
    for file_elem in project.iter("file"):
        raw_path = file_elem.attrib.get("path") or file_elem.attrib.get("name")
        if not raw_path:
            continue
        rel_path = normalize_path(raw_path, repo_root)
        file_lines = line_counts.setdefault(rel_path, {})
        for line_elem in file_elem.findall("line"):
            line_type = line_elem.attrib.get("type", "stmt")
            if line_type != "stmt":
                continue
            line_num = int(line_elem.attrib["num"])
            count = int(line_elem.attrib.get("count", "0"))
            # Keep the maximum hit count if a line appears multiple times.
            if line_num not in file_lines or count > file_lines[line_num]:
                file_lines[line_num] = count

    return covered_statements, total_statements, line_counts


def parse_diff_added_lines(base_ref, repo_root):
    """Return {repo_rel_path: set(added_line_numbers)} for git diff base_ref...HEAD."""
    cmd = ["git", "diff", "--unified=0", "--diff-filter=AM", f"{base_ref}...HEAD"]
    diff_text = subprocess.check_output(cmd, cwd=repo_root, text=True)

    changed = {}
    current_file = None
    hunk_re = re.compile(r"^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@")

    for line in diff_text.splitlines():
        if line.startswith("+++ b/"):
            current_file = line[6:].strip()
            changed.setdefault(current_file, set())
        elif line.startswith("+++ /dev/null"):
            current_file = None
        elif current_file is not None and line.startswith("@@ "):
            match = hunk_re.match(line)
            if not match:
                continue
            start = int(match.group(1))
            count = int(match.group(2)) if match.group(2) is not None else 1
            for line_num in range(start, start + count):
                changed[current_file].add(line_num)

    return changed


def format_pct(covered, total):
    return (100.0 * covered / total) if total > 0 else 100.0


def write_summary(lines):
    summary_path = os.environ.get("GITHUB_STEP_SUMMARY")
    if summary_path:
        with open(summary_path, "a", encoding="utf-8") as handle:
            handle.write("\n".join(lines) + "\n")


def main():
    parser = argparse.ArgumentParser(description="Enforce overall and diff Clover coverage thresholds.")
    parser.add_argument("--clover", required=True, help="Path to Clover XML coverage report.")
    parser.add_argument("--label", required=True, help="Suite label for logs and summary (e.g. PHP, JS).")
    parser.add_argument("--min-overall", type=float, required=True, help="Minimum overall statement coverage percent.")
    parser.add_argument("--base-ref", default="", help="Git base ref for PR diff coverage (e.g. origin/master).")
    parser.add_argument("--min-diff", type=float, default=90.0, help="Minimum coverage percent for changed lines.")
    parser.add_argument("--repo-root", default=os.getcwd(), help="Repository root directory.")
    args = parser.parse_args()

    repo_root = os.path.abspath(args.repo_root)
    covered, total, line_counts = parse_clover(args.clover, repo_root)
    overall_pct = format_pct(covered, total)

    failed = False
    summary = [
        f"### {args.label} Test Coverage",
        "",
        "| Scope | Covered | Total | Coverage | Threshold | Status |",
        "| --- | ---: | ---: | ---: | ---: | :---: |",
    ]

    overall_ok = overall_pct >= args.min_overall
    if not overall_ok:
        failed = True
    print(
        f"[{args.label}] Overall statement coverage: {overall_pct:.2f}% "
        f"({covered}/{total}) — minimum {args.min_overall:.2f}%"
    )
    summary.append(
        f"| Overall | {covered} | {total} | {overall_pct:.2f}% | {args.min_overall:.2f}% | "
        f"{'PASS' if overall_ok else 'FAIL'} |"
    )

    uncovered_diff = []
    if args.base_ref:
        changed_by_file = parse_diff_added_lines(args.base_ref, repo_root)
        diff_total = 0
        diff_covered = 0
        for rel_path, added_lines in sorted(changed_by_file.items()):
            file_cov = line_counts.get(rel_path)
            if not file_cov:
                continue
            for line_num in sorted(added_lines):
                if line_num not in file_cov:
                    continue
                diff_total += 1
                if file_cov[line_num] > 0:
                    diff_covered += 1
                else:
                    uncovered_diff.append(f"{rel_path}:{line_num}")

        if diff_total > 0:
            diff_pct = format_pct(diff_covered, diff_total)
            diff_ok = diff_pct >= args.min_diff
            if not diff_ok:
                failed = True
            print(
                f"[{args.label}] Changed-lines coverage: {diff_pct:.2f}% "
                f"({diff_covered}/{diff_total}) — minimum {args.min_diff:.2f}%"
            )
            summary.append(
                f"| Changed lines | {diff_covered} | {diff_total} | {diff_pct:.2f}% | {args.min_diff:.2f}% | "
                f"{'PASS' if diff_ok else 'FAIL'} |"
            )
        else:
            print(f"[{args.label}] Changed-lines coverage: N/A (no executable changed lines in covered files)")
            summary.append(f"| Changed lines | 0 | 0 | N/A | {args.min_diff:.2f}% | PASS |")

    if uncovered_diff:
        print(f"[{args.label}] Uncovered changed lines:")
        summary.extend(["", "Uncovered changed lines:"])
        for entry in uncovered_diff[:50]:
            print(f"  - {entry}")
            summary.append(f"- `{entry}`")
        if len(uncovered_diff) > 50:
            remaining = len(uncovered_diff) - 50
            print(f"  ... and {remaining} more")
            summary.append(f"- ... and {remaining} more")

    summary.append("")
    write_summary(summary)

    if failed:
        sys.exit(1)


if __name__ == "__main__":
    main()
