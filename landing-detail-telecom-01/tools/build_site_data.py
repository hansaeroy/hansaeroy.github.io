#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
data.js(단일 원본) → site-data.json (site-qa-gate --data 용 스키마 투영본) 생성기

사용:
    python3 tools/build_site_data.py

- assets/js/data.js 의 `window.SUXI_DATA = {...};` 본문을 읽어
  site-data.schema.json 을 만족하는 site-data.json 을 같은 폴더에 씁니다.
- 패키지 가격·혜택은 data.js 의 calculator 값에서 계산해 넣으므로
  페이지(JS)와 게이트(Python)가 같은 숫자를 보게 됩니다.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_JS = ROOT / "assets" / "js" / "data.js"
OUT = ROOT / "site-data.json"
SCHEMA = Path("/workspace/work/site-qa-gate/site-data.schema.json")


def load_data():
    txt = DATA_JS.read_text(encoding="utf-8")
    idx = txt.rfind("\nwindow.SUXI_DATA")
    if idx < 0:
        raise SystemExit("data.js 에서 window.SUXI_DATA 할당을 찾지 못했습니다.")
    body = txt[idx:].strip()
    body = body[len("window.SUXI_DATA"):].lstrip()
    body = body[1:] if body.startswith("=") else body
    body = body.strip().rstrip(";").strip()
    return json.loads(body)


def find(rows, key, value):
    for r in rows:
        if r[key] == value:
            return r
    raise KeyError(value)


def calc_quote(data, carrier_id, speed_id, bundle_id):
    c = find(data["calculator"]["carriers"], "id", carrier_id)
    s = find(data["calculator"]["speeds"], "id", speed_id)
    b = find(data["calculator"]["bundles"], "id", bundle_id)
    months = data["calculator"]["months"]
    monthly = s["monthly"] + c["monthlyDelta"] + b["monthlyAdd"]
    cash = s["cash"] + b["cashAdd"]
    discount_total = b["monthlyDiscount"] * months
    rental_support = b["rentalSupport"]
    return {
        "monthly": monthly,
        "cash": cash,
        "monthlyDiscount": b["monthlyDiscount"],
        "discountTotal": discount_total,
        "rentalSupport": rental_support,
        "benefitTotal": cash + discount_total + rental_support,
        "months": months,
    }


def main():
    d = load_data()

    items = []
    for p in d["packages"]["items"]:
        q = calc_quote(d, p["pick"]["carrier"], p["pick"]["speed"], p["pick"]["bundle"])
        items.append({
            "id": p["id"],
            "short": p["short"],
            "full": p["full"],
            "price": q["monthly"],
            "unit": p["unit"],
            "anchorId": p["anchorId"],
            "attrs": {
                "spec": p["spec"],
                "pick": p["pick"],
                "cash": q["cash"],
                "monthlyDiscount": q["monthlyDiscount"],
                "discountTotal": q["discountTotal"],
                "rentalSupport": q["rentalSupport"],
                "benefitTotal": q["benefitTotal"],
                "months": q["months"],
            },
            "summary": p["summary"],
        })

    site_data = {
        "schemaVersion": d.get("schemaVersion", "1.0"),
        "mode": d["mode"],
        "brand": d["brand"],
        "meta": d["meta"],
        "contact": d["contact"],
        "operations": [
            {k: op[k] for k in ("key", "label", "value", "note") if k in op}
            for op in d["ops"]
        ],
        "items": items,
        "disclaimers": {
            "demoBannerText": d["demo"]["bannerText"],
            "legalNotes": d["legalNotes"],
        },
        "copyRules": d["copyRules"],
        "extensions": {
            "demo": d["demo"],
            "hero": d["hero"],
            "empathy": d["empathy"],
            "compare": d["compare"],
            "calculator": d["calculator"],
            "rental": d["rental"],
            "install": d["install"],
            "timeline": d["timeline"],
            "reviews": d["reviews"],
            "form": d["form"],
            "faq": d["faq"],
            "footer": d["footer"],
        },
    }

    OUT.write_text(json.dumps(site_data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"written: {OUT.relative_to(ROOT)}")
    for it in items:
        print(f"  - {it['id']:11s} {it['short']:14s} price={it['price']:,}  anchor=#{it['anchorId']}")

    # 스키마 자체 검증 (jsonschema가 있을 때만)
    try:
        import jsonschema  # type: ignore
        schema = json.loads(SCHEMA.read_text(encoding="utf-8"))
        errs = sorted(jsonschema.Draft202012Validator(schema).iter_errors(site_data), key=lambda e: list(e.path))
        if errs:
            for e in errs:
                print("SCHEMA ERROR:", "/".join(map(str, e.path)), e.message)
            sys.exit(1)
        print("schema: PASS")
    except ImportError:
        print("schema: jsonschema 미설치 — 생략")

    # 전체 혜택 최대값 미리보기 (hero 카운터와 같은 계산)
    best = max(
        (
            calc_quote(d, c["id"], s["id"], b["id"])
            for c in d["calculator"]["carriers"]
            for s in d["calculator"]["speeds"]
            for b in d["calculator"]["bundles"]
        ),
        key=lambda q: q["benefitTotal"],
    )
    print(f"max benefitTotal: {best['benefitTotal']:,} (cash {best['cash']:,} + discount {best['discountTotal']:,} + rental {best['rentalSupport']:,})")


if __name__ == "__main__":
    main()
