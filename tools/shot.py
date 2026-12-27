#!/usr/bin/env python3
"""Drive the game in headless Chrome. usage: shot.py OUT W H 'js;...' [query]  (js runs with g=window.__g; it may return a value)"""
import sys,http.server,threading,functools,os,time,json
from playwright.sync_api import sync_playwright
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','public')
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory=ROOT,**k)
    def log_message(s,*a): pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=s.serve_forever,daemon=True).start()
q=sys.argv[5] if len(sys.argv)>5 else 'webgl&q=high'
with sync_playwright() as p:
    gpu=['--enable-unsafe-webgpu','--use-webgpu-adapter=swiftshader','--enable-features=Vulkan'] if 'webgpu' in q else []
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']+gpu)
    g=b.new_page(viewport=dict(width=int(sys.argv[2]),height=int(sys.argv[3])),has_touch='touch' in q)
    seen={}
    def log(m):
        t=m.text[:900]
        if 'GPU stall' in t or 'GL Driver' in t: return
        seen[t]=seen.get(t,0)+1
        if seen[t]==1: print(m.type,t,flush=True)
    g.on('console',log);g.on('pageerror',lambda e:print('PAGEERR',str(e)[:1200],flush=True))
    g.on('response',lambda r:r.status>=400 and print('HTTP',r.status,r.url,flush=True))
    t=time.time();g.goto(f'http://127.0.0.1:{s.server_port}/index.html?test&{q}')
    try: g.wait_for_function('window.__ready||document.body.classList.contains("failed")',timeout=150000)
    except Exception as e: print('TIMEOUT',g.evaluate('document.getElementById("loadT").textContent+" "+document.getElementById("err").textContent'))
    print('load',round(time.time()-t,1),g.evaluate('window.__g?.backend'),flush=True)
    for i,js in enumerate(sys.argv[4].split('\n--\n')):
        t=time.time();r=g.evaluate('async()=>{const g=window.__g;const run=(s,dt=.033)=>{for(let i=0;i<s/dt;i++)g.tick(dt)};'+js+'}')
        if r is not None: print('=>',json.dumps(r,ensure_ascii=False)[:3000])
        out=sys.argv[1].replace('#',str(i));g.screenshot(path=out,type='jpeg',quality=88,timeout=240000);print(out,round(time.time()-t,1),flush=True)
