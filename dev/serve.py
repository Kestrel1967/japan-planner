# Serves the app for phone tests:  python3 serve.py [port] [folder with the site]   (…/japan-planner/preview/ talks to the mock sheet on 8767)
import http.server, sys, os, shutil, re, functools
port=int(sys.argv[1]) if len(sys.argv)>1 else 8771; out=sys.argv[2] if len(sys.argv)>2 else '/tmp/jp-site'
repo=os.path.abspath(os.path.join(os.path.dirname(__file__),'..')); dst=out+'/japan-planner/preview'
shutil.rmtree(dst,ignore_errors=True); shutil.copytree(repo,dst,ignore=shutil.ignore_patterns('.git','dev','.github'))
c=open(dst+'/config.js').read(); c=re.sub(r"(API_URL: )'[^']*'",r"\1'http://localhost:8767/'",c); open(dst+'/config.js','w').write(c)
if os.path.isdir('/tmp/jp-maps'): shutil.rmtree(out+'/japan-planner/maps',ignore_errors=True); shutil.copytree('/tmp/jp-maps',out+'/japan-planner/maps')   # python3 maps_test.py /tmp/jp-maps
class H(http.server.SimpleHTTPRequestHandler):
    def do_GET(s):                                  # answers "Range" like GitHub Pages
        m=re.match(r'bytes=(\d+)-(\d+)$',s.headers.get('Range') or ''); f=s.translate_path(s.path)
        if not m or not os.path.isfile(f): return super().do_GET()
        n=os.path.getsize(f); a=int(m[1]); b=min(int(m[2]),n-1); d=open(f,'rb'); d.seek(a); d=d.read(b-a+1)
        s.send_response(206); s.send_header('Content-Type','application/octet-stream'); s.send_header('Content-Range','bytes %d-%d/%d'%(a,b,n)); s.send_header('Content-Length',str(len(d))); s.end_headers(); s.wfile.write(d)
    def log_message(s,*a): pass
    def end_headers(s): s.send_header('Cache-Control','max-age=600'); super().end_headers()   # like GitHub Pages
http.server.ThreadingHTTPServer(('localhost',port),functools.partial(H,directory=out)).serve_forever()
