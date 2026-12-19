"""Play the real page through the UI: frames of every phase, order over many games, sizes, errors."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

OUT = Path(sys.argv[1]); OUT.mkdir(exist_ok=True)
URL = sys.argv[2] if len(sys.argv) > 2 else "http://localhost:5196/index.html"
VIEWS = {"desk": (1440, 900, 1, False), "phone": (390, 844, 3, True), "safari": (390, 664, 3, True), "small": (320, 568, 2, True), "land": (844, 390, 3, True)}
bad = []

with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome")
    for name, (w, h, d, touch) in VIEWS.items():
        c = b.new_context(viewport={"width": w, "height": h}, device_scale_factor=d, has_touch=touch, is_mobile=touch)
        g = c.new_page(); g.on("pageerror", lambda e: bad.append(f"{name}: {e}")); g.on("console", lambda m: m.type == "error" and bad.append(f"{name}: {m.text}"))
        g.goto(URL); g.wait_for_timeout(500)
        shot = lambda n: g.screenshot(path=str(OUT / f"{name}-{n}.png"))
        shot("0-intro")
        for i in range(4):
            g.click("#go")
            if name in ("desk", "phone") and i in (0, 2):
                for m in ("close", "spin", "lock", "pop", "aim", "bang", "after"):
                    g.wait_for_function(f"KAZINO.mode==='{m}'", polling=10); g.wait_for_timeout({"spin": 1500, "bang": 180, "lock": 300, "pop": 220, "after": 350}.get(m, 100)); shot(f"{i+1}-{m}")
            g.wait_for_function("KAZINO.mode==='prize'", timeout=20000)
            top, won = g.evaluate("[KAZINO.top, KAZINO.won]")
            if top != won[-1]: bad.append(f"{name}: hammer over {top}, prize {won[-1]}")
            over = g.evaluate("[document.documentElement.scrollWidth-innerWidth, document.documentElement.scrollHeight-innerHeight]")
            print(name, i + 1, won[-1], "overflow x,y:", over); g.wait_for_timeout(100)
            if over[0] > 0: bad.append(f"{name}: overflow {over}")
            shot(f"{i+1}-prize-{won[-1]}")
        g.click("#go"); g.wait_for_timeout(400); shot("9-finale"); c.close()

    c = b.new_context(viewport={"width": 1000, "height": 700}); g = c.new_page(); g.on("pageerror", lambda e: bad.append(f"run: {e}"))
    g.goto(URL); g.evaluate("KAZINO.speed=40"); seen = {}
    for _ in range(40):
        for i in range(4):
            g.click("#go"); g.wait_for_function("KAZINO.mode==='prize'", polling=5)
            if i == 1 and _ % 4 == 0:  # a reload in the middle must not reshuffle
                before = g.evaluate("KAZINO.won"); g.reload(); g.evaluate("KAZINO.speed=40")
                if g.evaluate("KAZINO.won") != before: bad.append("reload changed prizes")
        won = g.evaluate("KAZINO.won"); seen[",".join(won)] = seen.get(",".join(won), 0) + 1
        if won[-1] != "circus" or len(set(won)) != 4: bad.append(f"order {won}")
        g.click("#go"); g.click("#go")
    print("40 full games through the button:", seen)
    print("100000 generated orders, circus not last:", g.evaluate("(()=>{let n=0;for(let i=0;i<1e5;i++){const o=KAZINO.makeOrder();if(o[3]!=='circus'||new Set(o).size!==4)n++}return n})()"))
    # a tampered save with the circus first must be thrown away
    g.evaluate("localStorage.setItem('kazino-darii',JSON.stringify({order:['circus','kiss','math','kinder'],seats:['circus','kiss','math','kinder'],won:1}))"); g.reload()
    if g.evaluate("KAZINO.won.length") != 0: bad.append("tampered save accepted")
    ms = g.evaluate("new Promise(r=>{let n=0,t=performance.now();const f=()=>++n<120?requestAnimationFrame(f):r((performance.now()-t)/120);requestAnimationFrame(f)})")
    print("ms per frame:", round(ms, 1)); b.close()
print("PROBLEMS:", bad or "none"); sys.exit(bool(bad))
