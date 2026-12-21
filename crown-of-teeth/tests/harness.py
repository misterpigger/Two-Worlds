"""Run with Python Playwright and CHROME_PATH or its installed Chromium."""
import os
from pathlib import Path
from urllib.parse import unquote, urlsplit

from playwright.sync_api import sync_playwright

DIST = Path(os.environ.get("SHORE_DIST", Path(__file__).resolve().parents[1] / "dist/play")).resolve()

# Pause the frame loop. Advance the normal simulation for deterministic gestures.
CONTROLS = """
window.testFlight = {S, wings, can, craft, startLore,
  step(n){while (n-- && !book && !dead) motion(1/60)},
  setup(){
    Object.assign(S.bag,{roast:1,hide:2,frond:3})
    S.lore.known=['herbs','tack'];S.lore.xp=232
    const {x,z}=wings.point
    pos.set(x,terrain(x,z+2),z+2);p.yaw=Math.PI
    this.step(20)
  },
  lift(){canvas.dispatchEvent(new MouseEvent('mousemove',{movementY:-132,bubbles:true}))}
}
return
"""


def serve(route):
    file = (DIST / unquote(urlsplit(route.request.url).path).lstrip("/")).resolve()
    if not file.is_relative_to(DIST) or not file.is_file():
        return route.abort()
    if file.name == "survive.js":
        source = file.read_text().replace("/* tests */", CONTROLS)
        return route.fulfill(content_type="text/javascript", body=source)
    route.fulfill(path=file)


def test_flight(browser, touch):
    page = browser.new_page(has_touch=touch, is_mobile=touch,
                            viewport=dict(width=414, height=860) if touch else dict(width=1100, height=710))
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.route("**/*", serve)
    page.goto("https://unit.test/index.html?test=shore&ecology=15", wait_until="domcontentloaded", timeout=120000)
    page.wait_for_function("!!window.testFlight", timeout=120000)
    click = page.tap if touch else page.click
    click("#land", timeout=90000)
    page.evaluate("testFlight.setup()")

    def action(label):
        page.wait_for_function("label=>document.querySelector('[data-bind=KeyG]')?.innerText===label", arg=label)
        b = page.locator("[data-bind=KeyG]").bounding_box()
        return b["x"] + b["width"]/2, b["y"] + b["height"]/2

    def use(label):
        if touch:
            page.touchscreen.tap(*action(label))
        else:
            page.keyboard.press("g")

    if touch:
        x, y = action("Feed ↑")
        session = page.context.new_cdp_session(page)

        def gesture(event, offset=0):
            points = [] if event == "touchEnd" else [dict(x=x, y=y-offset)]
            session.send("Input.dispatchTouchEvent", dict(type=event, touchPoints=points))

        gesture("touchStart")
        page.evaluate("testFlight.step(4)")
        gesture("touchMove", 60)
        gesture("touchMove", 70)
    else:
        page.keyboard.down("g")
        page.evaluate("testFlight.step(4); testFlight.lift()")
    page.evaluate("testFlight.step(150)")
    if touch:
        gesture("touchEnd")
    else:
        page.keyboard.up("g")
    assert page.evaluate("""() => {
        const {S,can,startLore}=testFlight
        const old=structuredClone(S)
        delete old.lore.proof.bond
        startLore(old,true,true)
        return S.fed && S.bag.roast===0 && S.lore.proof.bond && !can('rig')
          && old.lore.proof.bond && old.lore.xp===S.lore.xp && !old.lore.known.includes('bridles')
    }""")
    use("Craft")
    page.wait_for_selector("[data-plan=rig].selected")
    click("#seeSkill")
    assert page.locator("[data-skill=bridles]").get_attribute("aria-pressed") == "true"
    click("#learn")
    click("#toPack")
    # Reject missing materials without charging for the ones already owned.
    assert page.evaluate("""() => {
        const {S,craft,can}=testFlight
        S.bag.frond--
        craft('rig')
        const ok=!S.rig && S.bag.hide===2 && S.bag.frond===2
        S.bag.frond++
        return ok && can('rig')
    }""")
    for item in ("hide", "frond"):
        target = f"[data-fit={item}]"
        if touch:
            click(target)
        else:
            page.drag_and_drop(f"[data-item={item}]", target)
    assert page.evaluate("""() => {
        const {S}=testFlight
        const save=JSON.parse(localStorage.getItem('field-four-'+location.search))
        return save.rig && S.rig && !S.saddle && !S.bridle && S.bag.hide===0 && S.bag.frond===0
    }""")
    click("#return")
    use("Mount")
    assert page.evaluate("testFlight.step(110); testFlight.wings.air && testFlight.wings.speed>0")
    use("Land")
    assert page.evaluate("testFlight.step(170); !testFlight.wings.air && testFlight.wings.near()")
    assert not errors, errors
    page.close()
    print("Flight harness passed", "touch" if touch else "desktop", flush=True)


if __name__ == "__main__":
    with sync_playwright() as pw:
        with pw.chromium.launch(executable_path=os.getenv("CHROME_PATH"),
                                args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"]) as chrome:
            test_flight(chrome, False)
            test_flight(chrome, True)
