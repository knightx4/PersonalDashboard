"""Compare every number, moment token and money amount in a stage before and after an edit.

Usage: python3 numbers_same.py before.json after.json
Prints, per step, numbers that appear in one version and not the other.
Exit 1 if any step lost a number or gained one, or if any non-text block changed.
"""
import json, re, sys
from collections import Counter

NUM = re.compile(r"\[\[[^\]]+\]\]|(?<![A-Za-z\d])\$?\d[\d,]*(?:\.\d+)?%?")


def nums(text):
    return Counter(m.group(0).lstrip("$").rstrip(",") for m in NUM.finditer(text or ""))


def step_text(step):
    parts = [step.get("title", ""), step.get("gain", "")]
    for b in step["blocks"]:
        for k in ("body", "question", "answer", "caption", "listenFor"):
            if isinstance(b.get(k), str):
                parts.append(b[k])
    return "\n".join(parts)


a, b = (json.load(open(p)) for p in sys.argv[1:3])
bad = False
for sa, sb in zip(a["steps"], b["steps"]):
    na, nb = nums(step_text(sa)), nums(step_text(sb))
    lost, gained = na - nb, nb - na
    if lost or gained:
        bad = True
        print(f"[{sa['title']}]\n  lost:   {dict(lost)}\n  gained: {dict(gained)}")
    for x, y in zip(sa["blocks"], sb["blocks"]):
        if x["type"] != y["type"]:
            bad = True
            print(f"[{sa['title']}] block type changed {x['type']} -> {y['type']}")
        elif x["type"] in ("clip", "figure"):
            if x != y:
                bad = True
                print(f"[{sa['title']}] {x['type']} block changed")
    if len(sa["blocks"]) != len(sb["blocks"]):
        bad = True
        print(f"[{sa['title']}] block count changed")
if len(a["steps"]) != len(b["steps"]):
    bad = True
    print("step count changed")
print("numbers: changed" if bad else "numbers: identical")
sys.exit(1 if bad else 0)
