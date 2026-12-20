"""Contract validator for Repite Conmigo Visual Maps.

Usage:
    python validate_maps.py [path-to-maps.json]

Exits 1 and prints the problems when a map breaks docs/schemas/visual_map.schema.json.
Import validate_maps() from super_factory.py to block bad batches at save time.
"""
import json
import sys

REQUIRED = ["id", "order", "track", "level", "dialect", "title", "rule", "examples",
            "learner_trap", "quick_tip_ar", "practice_sentence", "review", "quiz"]
LEVELS = {"A1", "A2", "B1", "B2", "C1"}
LIMIT = {"A1": (80, 100), "A2": (100, 120), "B1": (120, 140), "B2": (100, 120), "C1": (80, 100)}


def validate_map(m):
    errs = []
    for k in REQUIRED:
        if m.get(k) is None:
            errs.append("missing " + k)
    if not m.get("id"):
        errs.append("empty id")
    if m.get("track") not in ("grammar", "vocab", "survival"):
        errs.append("track must be grammar|vocab")
    if m.get("level") not in LEVELS:
        errs.append("level must be A1|A2|B1|B2|C1")
    title = m.get("title") or {}
    if not (title.get("es") and title.get("ar")):
        errs.append("title needs es+ar")
    rule = m.get("rule") or {}
    if not (rule.get("summary_ar") and rule.get("details_ar")):
        errs.append("rule needs summary_ar+details_ar")
    ex = m.get("examples") or []
    if not 3 <= len(ex) <= 4:
        errs.append("examples must be 3-4")
    trap = m.get("learner_trap") or {}
    if not (trap.get("wrong") and trap.get("correct") and trap.get("note_ar")):
        errs.append("learner_trap needs wrong+correct+note_ar")
    ps = m.get("practice_sentence") or {}
    if not (ps.get("es") and ps.get("ar") and ps.get("focus_words")):
        errs.append("practice_sentence needs es+ar+focus_words")
    rev = m.get("review") or {}
    if not 1 <= len(rev.get("key_points_ar") or []) <= 3:
        errs.append("review.key_points_ar must be 1-3")
    if not 3 <= len(rev.get("recall_items") or []) <= 5:
        errs.append("review.recall_items must be 3-5")
    quiz = m.get("quiz") or []
    types = {q.get("type") for q in quiz}
    for t in ("mcq", "trap_fix", "speaking"):
        if t not in types:
            errs.append("quiz missing " + t)
    for q in quiz:
        if q.get("type") == "speaking" and int(q.get("min_score") or 0) < 80:
            errs.append("speaking.min_score >= 80")
        if q.get("type") == "mcq" and (not q.get("answer") or q.get("answer") not in (q.get("options") or [])):
            errs.append("mcq answer must be one of options")
    return errs


def validate_maps(maps):
    errors = []
    for i, m in enumerate(maps):
        for e in validate_map(m):
            errors.append("%s: %s" % (m.get("id") or "#%d" % i, e))
    return errors


if __name__ == "__main__":
    path = sys.argv[1] if len(sys.argv) > 1 else "web-app/src/data/maps/maps.json"
    with open(path, "r", encoding="utf-8") as f:
        data = json.load(f)
    errs = validate_maps(data)
    counts = {}
    for m in data:
        counts[m.get("level")] = counts.get(m.get("level"), 0) + 1
    print("maps:", len(data), "levels:", counts)
    for lv, (lo, hi) in LIMIT.items():
        n = counts.get(lv, 0)
        state = "MISSING" if n == 0 else ("PARTIAL" if n < lo else ("OK" if n <= hi else "OVER"))
        print(" %s: %s (%d, target %d-%d)" % (lv, state, n, lo, hi))
    if errs:
        print("\n%d contract problem(s):" % len(errs))
        for e in errs[:40]:
            print(" x", e)
        sys.exit(1)
    print("every map satisfies the contract")

