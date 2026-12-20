"""ابزار مشترک تست مرورگر: سرور محلی + Chrome headless (Playwright). فقط stdlib + playwright."""
import http.server, socketserver, threading, os, sys, json, functools, time
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', 'www'))
SHOTS = os.environ.get('ORB_SHOTS', '/tmp/orb_shots')
os.makedirs(SHOTS, exist_ok=True)


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve(port=0):
    handler = functools.partial(Quiet, directory=ROOT)
    srv = socketserver.TCPServer(('127.0.0.1', port), handler)
    srv.allow_reuse_address = True
    t = threading.Thread(target=srv.serve_forever, daemon=True)
    t.start()
    return srv, srv.server_address[1]


class Session:
    def __init__(self, w=412, h=915, dpr=2, mobile=True, lang=None, storage=None):
        self.w, self.h, self.dpr = w, h, dpr
        self.srv, self.port = serve()
        self.pw = sync_playwright().start()
        self.browser = self.pw.chromium.launch(executable_path='/usr/bin/google-chrome', headless=True,
                                               args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required', '--disable-gpu', '--use-gl=swiftshader'])
        self.ctx = self.browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=dpr, is_mobile=mobile, has_touch=mobile, locale='fa-IR', timezone_id='Asia/Tehran')
        self.page = self.ctx.new_page()
        self.errors = []
        self.page.on('console', lambda m: self.errors.append('console.' + m.type + ': ' + m.text) if m.type in ('error',) else None)
        self.page.on('pageerror', lambda e: self.errors.append('pageerror: ' + str(e)))
        self.page.on('requestfailed', lambda r: self.errors.append('requestfailed: ' + r.url))
        self.page.on('response', lambda r: self.errors.append('http%d: %s' % (r.status, r.url)) if r.status >= 400 else None)
        if storage is not None:
            self.page.add_init_script('try{localStorage.setItem("orbigami.save", %s)}catch(e){}' % json.dumps(json.dumps(storage)))

    def open(self, q='?test=1'):
        self.page.goto('http://127.0.0.1:%d/index.html%s' % (self.port, q))
        self.page.wait_for_selector('#sp-start', timeout=8000)

    def shot(self, name):
        p = os.path.join(SHOTS, name + '.png')
        self.page.screenshot(path=p)
        return p

    def js(self, code, arg=None):
        return self.page.evaluate(code, arg) if arg is not None else self.page.evaluate(code)

    def sleep(self, ms):
        self.page.wait_for_timeout(ms)

    def close(self):
        try:
            self.browser.close()
            self.pw.stop()
            self.srv.shutdown()
        except Exception:
            pass

    def jserrors(self):
        e = self.js('window.__errors || []')
        return self.errors + e
