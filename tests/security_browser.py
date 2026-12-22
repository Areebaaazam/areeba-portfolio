"""Check the static portfolio's strict CSP without sending remote probes."""
from pathlib import Path
from html.parser import HTMLParser
from playwright.sync_api import sync_playwright

class SecurityMarkup(HTMLParser):
    def __init__(self):
        super().__init__()
        self.scripts=[]; self.inline=[]; self.policy=None
    def handle_starttag(self, tag, attrs):
        d=dict(attrs)
        if tag=='meta' and d.get('http-equiv','').lower()=='content-security-policy':
            self.policy=d.get('content','')
        if any(k.lower().startswith('on') or k.lower()=='style' for k in d):
            self.inline.append(tag)
        if tag=='script':
            self.scripts.append(d.get('src'))
        if tag=='style': self.inline.append(tag)

parser=SecurityMarkup()
parser.feed(Path('index.html').read_text(encoding='utf-8'))
assert not parser.inline, parser.inline
assert parser.policy and "'unsafe-inline'" not in parser.policy and "'unsafe-eval'" not in parser.policy
assert parser.scripts==['sculpture.js','site.js'], parser.scripts

with sync_playwright() as p:
    browser=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for width,height in ((1440,960),(390,844)):
        page=browser.new_page(viewport={'width':width,'height':height})
        errors=[]; violations=[]; external=[]
        page.on('pageerror', lambda exc: errors.append(str(exc)))
        page.on('request', lambda req: external.append(req.url) if not req.url.startswith('http://127.0.0.1:8765/') else None)
        page.expose_function('recordViolation',lambda d: violations.append(d))
        page.add_init_script("document.addEventListener('securitypolicyviolation',e=>window.recordViolation(e.violatedDirective+' '+e.blockedURI))")
        page.goto('http://127.0.0.1:8765/')
        page.wait_for_function("!document.querySelector('#motion').hidden")
        assert page.locator('#hero-title').inner_text().strip().replace('\n',' ') == 'AREEBA AZAM'
        assert page.locator('.build-card').count()>=7
        assert page.locator('#claimframe').evaluate("(el)=>getComputedStyle(el).getPropertyValue('--tint').trim()") == '#cbb0ff'
        assert page.locator('#guardsite').evaluate("(el)=>getComputedStyle(el).getPropertyValue('--tint').trim()") == '#f6ca87'
        assert page.locator('#pausepoint').evaluate("(el)=>getComputedStyle(el).getPropertyValue('--tint').trim()") == '#88d9fc'
        assert page.locator('.credential-ledger').evaluate("(el)=>getComputedStyle(el).display") == 'grid'
        page.locator('#motion').click()
        assert page.locator('#motion').get_attribute('aria-pressed') == 'true'
        page.locator('[data-work]').nth(1).click()
        assert page.locator('[data-work]').nth(1).get_attribute('aria-pressed') == 'true'
        page.wait_for_timeout(200)
        assert not errors, errors
        assert not violations, violations
        assert not external, external
        assert page.locator('html').evaluate("(el)=>el.scrollWidth <= innerWidth+1"), "horizontal overflow"
        print(f'PASS {width}px: project selection, motion toggle, strict CSP, original card tints and credentials grid, no page errors or remote requests')
        page.close()
    browser.close()
