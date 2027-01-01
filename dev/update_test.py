# Replays the update history of a phone, then opens the app with no internet and with a very slow connection.
# Live and preview app side by side.   python3 update_test.py   (needs the git history)
import http.server, threading, os, re, shutil, subprocess, time, tempfile
from playwright.sync_api import sync_playwright
repo=os.path.abspath(os.path.join(os.path.dirname(__file__),'..')); W=tempfile.mkdtemp()
def old(c):
    d=f'{W}/{c}'; os.makedirs(d); subprocess.run(f'git -C {repo} archive {c} | tar -x -C {d}',shell=True,check=True); return d
def new(build):
    d=f'{W}/n{build}'; shutil.copytree(repo,d,ignore=shutil.ignore_patterns('.git','dev'))
    for f in('sw.js','app.js'):
        s=open(f'{d}/{f}').read(); s,n=re.subn(r"BUILD = '[^']*'",f"BUILD = '{build}'",s,count=1); assert n==1; open(f'{d}/{f}','w').write(s)
    return d
cur=re.search(r"BUILD = '([^']*)'",open(repo+'/app.js').read()).group(1); assert cur==re.search(r"BUILD = '([^']*)'",open(repo+'/sw.js').read()).group(1),'BUILD differs between app.js and sw.js'
st={'root':None,'prev':None,'slow':0,'n':0}
class H(http.server.BaseHTTPRequestHandler):
    protocol_version='HTTP/1.1'
    def do_GET(s):
        st['n']+=1; time.sleep(st['slow']); p=s.path.split('?')[0]
        d,r=(st['prev'],p[len('/jp/preview/'):]) if p.startswith('/jp/preview/') else (st['root'],p[len('/jp/'):])
        f=f"{d}/{r or 'index.html'}"
        try: b=open(f,'rb').read(); c=200
        except OSError: b=b'no'; c=404
        t={'js':'text/javascript','css':'text/css','html':'text/html','png':'image/png'}.get(f.rsplit('.',1)[-1],'application/json')
        try:
            s.send_response(c); s.send_header('Content-Type',t); s.send_header('Cache-Control','max-age=600'); s.send_header('Content-Length',str(len(b))); s.end_headers(); s.wfile.write(b)
        except OSError: pass
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8799),H); threading.Thread(target=srv.serve_forever,daemon=True).start()
VER="async()=>{const t=await (await fetch('app.js')).text(); return (t.match(/BUILD = '([^']*)'/)||t.match(/VERSION = '([^']*)'/))[1]}"
R='http://127.0.0.1:8799/jp/'; P=R+'preview/'; fails=[]
def ok(c,t): print(('ok   ' if c else 'FAIL ')+t); c or fails.append(t)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-proxy-server']); c=b.new_context()
    c.add_init_script("for (const k of ['jp_','jpv_']) if(!localStorage[k+'mode']){localStorage[k+'mode']='\"local\"';}")
    g=c.new_page(); errs=[]; g.on('pageerror',lambda e:errs.append(str(e))); g.route(re.compile('google'),lambda r:r.abort())
    def visit(u,reg=False):
        g.goto(u)
        if reg: g.evaluate("async()=>{await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready}")
        time.sleep(1.2)
    V29=old('a3cfd27'); V30=old('35a2146')
    for v in('b016eba','7ee8574','65e018f','a94067a'): st['root']=old(v); st['prev']=st['root']; visit(R,True); g.reload(); time.sleep(.6)
    st['root']=st['prev']=V29; visit(R,True); g.reload(); visit(P,True); g.reload(); time.sleep(.6)
    A=new('3.1.8'); B=new('3.1.9')
    st['prev']=V30; visit(P); visit(P); ok(g.evaluate(VER)=='3.0.2','preview on 3.0')
    st['prev']=A; visit(P); g.close(); time.sleep(1); g=c.new_page(); g.on('pageerror',lambda e:errs.append(str(e))); visit(P); ok(g.evaluate(VER)=='3.1.8','preview went from 2.9 over 3.0 to 3.1.8')
    visit(R); ok(g.evaluate(VER)=='2.9','the live app is still 2.9'); keys=g.evaluate('caches.keys()'); print('    boxes:',keys); ok('japan-planner-v11' in keys,'preview left the live app\'s files alone')
    st['root']=V30; visit(R); visit(R); ok(g.evaluate(VER)=='3.0.2','live app on 3.0'); st['root']=A; visit(R); g.close(); time.sleep(1); g=c.new_page(); g.on('pageerror',lambda e:errs.append(str(e))); visit(R); ok(g.evaluate(VER)=='3.1.8','live app went to 3.1.8'); keys=g.evaluate('caches.keys()'); ok(sorted(keys)==['japan-planner-3.1.8','jp-preview-3.1.8'],'old versions were cleared: '+str(keys))
    st['prev']=B; visit(P); time.sleep(4); ok(g.evaluate(VER)=='3.1.8' and g.inner_text('#pill')=='Update ready','a new preview version shows "Update ready", the running one goes on')
    g.click('#pill'); time.sleep(2); ok(g.evaluate(VER)=='3.1.9' and g.inner_text('#pill')!='Update ready','one tap uses it')
    visit(R); ok(g.evaluate(VER)=='3.1.8','live app not affected')
    st['root']=B; visit(R); g.close(); time.sleep(1); g=c.new_page(); g.on('pageerror',lambda e:errs.append(str(e))); visit(R); ok(g.evaluate(VER)=='3.1.9','without tapping: used after the app was closed and opened')
    st['slow']=6; t=time.time(); g.goto(R); g.wait_for_selector('.tabs'); s=time.time()-t; ok(s<2,'slow network (6 s per file): opened in %.1f s'%s); st['slow']=0
    f=c.new_page(); f.goto('about:blank'); srv.shutdown(); srv.server_close(); time.sleep(.5)
    g.goto(R); g.wait_for_selector('.tabs'); ok(g.evaluate(VER)=='3.1.9','no internet: live app opens as 3.1.9'); g.goto(P); g.wait_for_selector('.tabs'); ok(g.evaluate(VER)=='3.1.9','no internet: preview opens as 3.1.9')
    g.goto(P+'?text=Ramen%20bar'); time.sleep(.5); ok('Ramen bar' in g.inner_text('.main'),'no internet: sharing from another app still lands in Ideas')
    ok(not errs,'no script errors '+str(errs[:3])); b.close(); print('FAILS',fails)
shutil.rmtree(W)
