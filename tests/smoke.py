"""Browser smoke test. Usage: python3 tests/smoke.py URL [screenshot-dir]"""
import sys
from playwright.sync_api import sync_playwright

url = sys.argv[1]
shots = sys.argv[2] if len(sys.argv) > 2 else None
with sync_playwright() as p:
    browser = p.chromium.launch(channel="chrome", args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    for name, opts in [("desktop", {"viewport": {"width": 1280, "height": 720}}),
                       ("mobile", {"viewport": {"width": 390, "height": 844}, "has_touch": True, "is_mobile": True})]:
        page = browser.new_page(**opts)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: m.type == "error" and errors.append(m.text))
        page.goto(url)
        page.wait_for_function("window.__game")
        if shots: page.screenshot(path=f"{shots}/{name}-menu.png")
        page.click("#play")
        page.wait_for_timeout(600)
        page.keyboard.press("Space")
        page.wait_for_timeout(500)
        if shots: page.screenshot(path=f"{shots}/{name}-shot.png")
        page.wait_for_function("window.__game.makes >= 1", timeout=15000)
        page.wait_for_function("!window.__game.inFlight", timeout=20000)
        # A real upward drag must also launch the ball.
        w, h = page.viewport_size["width"], page.viewport_size["height"]
        page.mouse.move(w / 2, h * 0.8)
        page.mouse.down()
        page.mouse.move(w / 2, h * 0.55, steps=6)
        page.mouse.up()
        page.wait_for_function("window.__game.inFlight", timeout=5000)
        page.keyboard.press("p")
        assert page.evaluate("window.__game.state") == "paused"
        page.click("#resume")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert not errors, errors
        print(name, "ok, score", page.evaluate("window.__game.score"))
        page.close()
    browser.close()
