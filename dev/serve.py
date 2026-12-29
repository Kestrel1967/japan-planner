# Serves the app for phone tests:  python3 serve.py [port] [folder with the site]   (…/japan-planner/preview/ talks to the mock sheet on 8767)
import http.server, sys, os, shutil, re, functools
port=int(sys.argv[1]) if len(sys.argv)>1 else 8771; out=sys.argv[2] if len(sys.argv)>2 else '/tmp/jp-site'
repo=os.path.abspath(os.path.join(os.path.dirname(__file__),'..')); dst=out+'/japan-planner/preview'
shutil.rmtree(dst,ignore_errors=True); shutil.copytree(repo,dst,ignore=shutil.ignore_patterns('.git','dev','.github'))
c=open(dst+'/config.js').read(); c=re.sub(r"(API_URL: )'[^']*'",r"\1'http://localhost:8767/'",c); open(dst+'/config.js','w').write(c)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
    def end_headers(s): s.send_header('Cache-Control','max-age=600'); super().end_headers()   # like GitHub Pages
http.server.ThreadingHTTPServer(('localhost',port),functools.partial(H,directory=out)).serve_forever()
