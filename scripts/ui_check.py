"""Cross-device test of the running app, plus README screenshots.

Drives the real app (Gemini calls included) in Chromium and WebKit (Safari's engine) at desktop, tablet and
phone sizes. For each one it checks: the page loads, switching farmer reloads live field data, a question gets a
checked answer, there's no sideways scrolling, and there are no JavaScript errors.
Writes docs/testing-results.json and screenshots to docs/img/.

Run (with the app running on port 8530):  python scripts/ui_check.py
"""

from __future__ import annotations

import json
import sys
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
IMG = ROOT / "docs" / "img"
URL = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8530"

DEVICES = [
    # name, engine, viewport, mobile, farmer to ask as, shots
    ("Desktop · Chromium", "chromium", {"width": 1440, "height": 900}, False, "kwame", "desktop"),
    ("Tablet · Chromium", "chromium", {"width": 820, "height": 1180}, True, "bhavna", "tablet"),
    ("Phone · WebKit (Safari engine)", "webkit", {"width": 390, "height": 844}, True, "sunil", "phone"),
]


def no_sideways_scroll(pg) -> bool:
    return pg.evaluate("""() => [document.documentElement, document.querySelector('[data-testid=stMain]'), document.querySelector('.km')]
        .filter(Boolean).every(el => el.scrollWidth <= el.clientWidth + 1)""")


def shoot(pg, selector: str, path: Path) -> None:
    """Screenshot one element whole: Streamlit scrolls inside its own container, so make the viewport tall enough
    to hold the element, un-stick the top bar and hide toasts while capturing."""
    vp = pg.viewport_size
    pg.add_style_tag(content=".bar{position:static!important}.toast{display:none!important}")
    h = pg.evaluate(f"document.querySelector('{selector}').getBoundingClientRect().height")
    pg.set_viewport_size({"width": vp["width"], "height": int(max(vp["height"], h + 400))})
    pg.wait_for_timeout(400)
    pg.locator(selector).first.screenshot(path=str(path))
    pg.set_viewport_size(vp)
    pg.add_style_tag(content=".bar{position:sticky!important}.toast{display:block!important}")


def run(device, pw):
    name, engine, vp, mobile, farmer, tag = device
    browser = getattr(pw, engine).launch(args=["--use-angle=metal", "--ignore-gpu-blocklist"] if engine == "chromium" else [])
    if tag == "phone":
        ctx = browser.new_context(**pw.devices["iPhone 14"])
        vp = ctx.pages[0].viewport_size if ctx.pages else pw.devices["iPhone 14"]["viewport"]
    else:
        ctx = browser.new_context(viewport=vp, device_scale_factor=2, is_mobile=mobile, has_touch=mobile)
    pg = ctx.new_page()
    errors: list[str] = []
    pg.on("pageerror", lambda e: errors.append(str(e)))
    r = {"device": name, "viewport": f"{vp['width']}×{vp['height']}", "checks": {}}
    t0 = time.time()
    pg.goto(URL + "/#ask")
    pg.wait_for_selector(".km #bubble h1", timeout=90_000)
    pg.wait_for_function("!!window.__km.scene", timeout=30_000)
    r["checks"]["The 3D field draws"] = True
    r["checks"]["Page loads with live field data"] = True
    r["load_seconds"] = round(time.time() - t0, 1)
    r["checks"]["No sideways scrolling"] = no_sideways_scroll(pg)

    # switch farmer -> live data for their place
    pg.click("[data-act=farm]")
    pg.evaluate("document.querySelectorAll('.abroad').forEach((d) => d.open = true)")  # farms outside India are folded away
    pg.click(f".pilot[data-persona={farmer}]")
    place = {"kwame": "Ejura", "bhavna": "Amreli", "sunil": "Ausa"}[farmer]
    pg.wait_for_function(f"document.querySelector('#farm-key')?.textContent.includes('{place}') && !window.__km.pending", timeout=60_000)
    r["checks"]["Choosing a farmer reloads their field"] = True
    if tag == "desktop":
        pg.wait_for_timeout(600)
        pg.screenshot(path=str(IMG / "desktop-home.png"))
        pg.locator("#scene").screenshot(path=str(IMG / "field.png"))

    # ask
    t1 = time.time()
    pg.click("[data-act=ask]")
    pg.wait_for_selector("#answer [aria-busy]", timeout=10_000)
    r["checks"]["Shows progress while working"] = True
    try:
        pg.wait_for_selector("#answer article.answer, #answer .error", timeout=240_000)
    except Exception:
        print("   still waiting:", pg.evaluate("({pending: window.__km.pending, text: document.querySelector('#answer').innerText.slice(0,200)})"))
        raise
    if pg.locator("#answer .error").count():
        print("   app showed an error:", pg.locator("#answer .error").inner_text())
    r["answer_seconds"] = round(time.time() - t1, 1)
    r["stamp"] = pg.locator("#answer .status").inner_text()
    r["checks"]["Answer arrives with steps, reasons and checklist"] = (
        pg.locator("#answer .step").count() >= 3 and pg.locator("#answer .why").count() >= 3 and pg.locator("#answer .checks tbody tr").count() == 6)
    r["checks"]["No sideways scrolling after answer"] = no_sideways_scroll(pg)

    # feedback button
    pg.locator("#answer [data-act=fb]").first.click()
    pg.wait_for_selector("#answer .fb-note", timeout=10_000)
    r["checks"]["Feedback buttons respond"] = True
    pg.wait_for_timeout(800)
    shoot(pg, "#answer article.answer", IMG / f"{tag}-answer.png")
    if tag == "phone":
        pg.evaluate("window.scrollTo(0,0); document.querySelector('[data-testid=stMain]')?.scrollTo(0,0)")
        pg.wait_for_timeout(400)
        pg.screenshot(path=str(IMG / "phone-home.png"))

    # other pages
    for view in ("testing", "usage", "leaf", "about"):
        pg.click(f".tabs [data-view={view}]")
        pg.wait_for_selector(f"#v-{view}.on", timeout=10_000)
        pg.wait_for_timeout(400)
        r["checks"][f"{view.title()} page opens"] = no_sideways_scroll(pg)
        if tag == "desktop" and view in ("testing", "usage"):
            pg.screenshot(path=str(IMG / f"desktop-{view}.png"))
        if tag == "phone" and view == "testing":
            pg.screenshot(path=str(IMG / "phone-testing.png"))
    r["checks"]["No JavaScript errors"] = not errors
    r["errors"] = errors[:5]
    r["passed"] = all(r["checks"].values())
    browser.close()
    print(f"{name}: {'PASS' if r['passed'] else 'FAIL'}  {r['checks']}")
    return r


def main():
    IMG.mkdir(parents=True, exist_ok=True)
    only = sys.argv[2:] if len(sys.argv) > 2 else None
    path = ROOT / "docs" / "testing-results.json"
    with sync_playwright() as pw:
        for d in DEVICES:
            if only and d[5] not in only:
                continue
            r = run(d, pw)
            old = json.loads(path.read_text()) if path.exists() else []  # save after each device
            path.write_text(json.dumps([o for o in old if o["device"] != r["device"]] + [r], indent=1, ensure_ascii=False))


if __name__ == "__main__":
    main()
