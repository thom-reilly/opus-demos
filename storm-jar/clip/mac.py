#!/usr/bin/env python3
"""Runs the storm page in its own headless Chrome with a temporary profile, on this Mac's graphics chip.
mac.py perf | mac.py stills OUT [n] | mac.py clip OUT [n] [every]"""
import glob,http.server,threading,subprocess,tempfile,os,sys,shutil,json,socket,base64,struct,time,urllib.request
H=os.path.dirname(os.path.abspath(__file__));P=os.path.join(H,'..','page');mode=sys.argv[1];out=os.path.join(H,sys.argv[2] if len(sys.argv)>2 else 'out');os.makedirs(out,exist_ok=True);N=sys.argv[3] if len(sys.argv)>3 else '96';JAR=''
T={'js':'text/javascript','css':'text/css','html':'text/html'}
class S(http.server.BaseHTTPRequestHandler):
    def log_message(s,*a):pass
    def do_GET(s):
        n=os.path.basename(s.path.split('?')[0]) or 'index.html';f=os.path.join(P,n)
        if not os.path.exists(f):return s.send_error(404)
        b=open(f,'rb').read()
        if n=='index.html':b=b.replace(b'<script src="sim.js">',b'<script>window.JAR='+json.dumps(JAR).encode()+b'</script><script src="sim.js">')
        s.send_response(200);s.send_header('content-type',T[f.split('.')[-1]]);s.send_header('content-length',str(len(b)));s.end_headers();s.wfile.write(b)
v=http.server.ThreadingHTTPServer(('127.0.0.1',0),S);threading.Thread(target=v.serve_forever,daemon=True).start()
MAC='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';mac=os.path.exists(MAC)
FF=next((p for p in ('/opt/homebrew/bin/ffmpeg','/usr/local/bin/ffmpeg','/usr/bin/ffmpeg') if os.path.exists(p)),None)
class WS:
    def __init__(s,url):
        host,path=url[5:].split('/',1);a,p=host.split(':');s.s=socket.create_connection((a,int(p)));s.f=s.s.makefile('rb');s.i=0
        s.s.sendall(f'GET /{path} HTTP/1.1\r\nHost: {host}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: {base64.b64encode(os.urandom(16)).decode()}\r\nSec-WebSocket-Version: 13\r\n\r\n'.encode())
        while s.f.readline().strip():pass
    def recv(s):
        d=b''
        while 1:
            a,b=s.f.read(2);n=b&127
            if n==126:n=struct.unpack('>H',s.f.read(2))[0]
            elif n==127:n=struct.unpack('>Q',s.f.read(8))[0]
            p=s.f.read(n)
            if a&15 in(0,1,2):
                d+=p
                if a&128:return json.loads(d)
    def call(s,m,**k):
        s.i+=1;b=json.dumps({'id':s.i,'method':m,'params':k}).encode();n=len(b);k=os.urandom(4);hd=b'\x81'+(bytes([128|n]) if n<126 else b'\xfe'+struct.pack('>H',n) if n<65536 else b'\xff'+struct.pack('>Q',n))
        s.s.sendall(hd+k+bytes(c^k[i&3] for i,c in enumerate(b)))
        while 1:
            r=s.recv()
            if r.get('id')==s.i:
                if 'error' in r:raise RuntimeError(r['error'])
                return r['result']
    def js(s,e):
        r=s.call('Runtime.evaluate',expression=e,returnByValue=True,awaitPromise=True)
        if 'exceptionDetails' in r:raise RuntimeError(json.dumps(r['exceptionDetails'])[:900])
        return r['result'].get('value')

class Page:
    def __init__(s,w,h,q,dpr=1):
        global JAR;JAR=q;s.p=tempfile.mkdtemp();s.c=subprocess.Popen([MAC if mac else '/opt/pw-browsers/chromium','--headless=new',*(['--use-angle=metal','--enable-gpu'] if mac else ['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']),'--no-first-run','--hide-scrollbars','--mute-audio','--user-data-dir='+s.p,'--remote-debugging-port=0',f'--window-size={w},{h}','about:blank'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        f=os.path.join(s.p,'DevToolsActivePort')
        while not(os.path.exists(f) and open(f).read().count('\n')):time.sleep(.1)
        port=open(f).read().split()[0]
        while 1:
            t=[x for x in json.load(urllib.request.build_opener(urllib.request.ProxyHandler({})).open(f'http://127.0.0.1:{port}/json')) if x['type']=='page']
            if t:break
            time.sleep(.1)
        s.w=WS(t[0]['webSocketDebuggerUrl']);s.w.call('Emulation.setDeviceMetricsOverride',width=w,height=h,deviceScaleFactor=dpr,mobile=False);s.w.call('Page.navigate',url=f'http://127.0.0.1:{v.server_port}/');t0=time.time()
        while not s.w.js("!!(document.body&&document.body.classList.contains('ready'))"):
            time.sleep(.2)
            if time.time()-t0>40:s.close();raise RuntimeError('page did not start: '+str(s.w.js("document.getElementById('err').textContent")))
    js=lambda s,e:s.w.js(e)
    def shot(s,f=None,q=96):
        d=base64.b64decode(s.w.call('Page.captureScreenshot',format='jpeg',quality=q)['data'])
        if f:open(os.path.join(out,f),'wb').write(d)
        return d
    def close(s):s.c.terminate();s.c.wait();shutil.rmtree(s.p,ignore_errors=True)
GROW="""window.J=__jar;J.seed(5);window.sleep=()=>new Promise(r=>setTimeout(r,0));window.grow=async min=>{while(J.sim.time<min*60){J.advance(1/60,false);if(J.sim.n%3==0){if(!J.sim.poll(true))J.sim.poll(true);J.look()}if(J.view.bolt)J.view.bolt.t>.6?J.view.bolt=null:J.view.bolt.t+=1/60;if(J.sim.n%30==0)await sleep()}J.size();J.view.cut=true;for(let i=0;i<14;i++)J.view.draw(.0001);J.say();J.tick();return JSON.stringify([J.sim.time/60,J.stats,J.flashes])}"""
if mode=='perf':
    for n in (48,64,80,96,128):
        p=Page(1440,900,f'manual&n={n}',2)
        try:
            print(n,p.js("""(async()=>{const J=__jar,gl=J.sim.gl,px=new Uint8Array(4),fin=()=>{gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)};J.size();for(let i=0;i<30;i++){J.sim.step(2)}J.view.draw(.016);fin();const T=async(f,k)=>{let t=performance.now();for(let i=0;i<k;i++)f();fin();return +((performance.now()-t)/k).toFixed(2)};const a=await T(()=>J.sim.step(2),40);while(J.sim.time<1500){for(let i=0;i<20;i++)J.sim.step(3);fin()}const b=await T(()=>J.view.draw(.016),40);const c=await T(()=>{J.sim.step(2);J.view.draw(.016)},60);const d=gl.getExtension('WEBGL_debug_renderer_info');return JSON.stringify({weather_ms:a,picture_ms:b,both_ms:c,canvas:[J.view.w,J.view.h],gpu:d&&gl.getParameter(d.UNMASKED_RENDERER_WEBGL)})})()"""),flush=True)
        finally:p.close()
elif mode=='stills':
    for spin in (0,70):
        p=Page(1000,1100,f'manual&n={N}&dpr=1');t=time.time()
        try:
            p.js(GROW);p.js(f"document.getElementById('spin').value={spin};J.sync();J.view.steps=130;J.view.vs=1")
            for m in ((14,24,40) if not spin else (20,32,45)):
                print(spin,m,p.js(f'grow({m})'),f'{time.time()-t:.0f}s',flush=True);p.shot(f's{spin}_{m:02d}.jpg')
                if m in(28,40,32,45):
                    r=p.js("J.view.bolt=null;J.el.solve(J.sim.cb,60);J.el.strongest();J.strike();var D=J.view.draw.bind(J.view);if(J.view.bolt)J.view.bolt.t=.105;for(let i=0;i<8;i++)D(0);J.view.bolt?JSON.stringify([J.view.bolt.n,J.view.bolt.cg]):'none'");p.shot(f's{spin}_{m:02d}_bolt.jpg');print('bolt',r)
                    p.js("J.view.bolt=null;J.view.xr=1;for(let i=0;i<14;i++)J.view.draw(.0001)");p.shot(f's{spin}_{m:02d}_charge.jpg');p.js("J.view.xr=0;0")
        finally:p.close()
elif mode=='scout': # which random seeds send a bolt to the ground, and when (no pictures, so it is quick)
    for seed in range(1,int(sys.argv[4])+1):
        p=Page(1080,1350,f'manual&n={N}&dpr=1',1)
        try:
            p.js(open(os.path.join(H,'clip.js')).read());p.js('window.SCOUT=true;0');n=p.js(f'clipSetup({seed})');p.js(f"(async()=>{{for(let i=0;i<{n};i++){{clipFrame(i,false);if(i%30==0)await new Promise(r=>setTimeout(r,0))}}return 0}})()")
            e=json.loads(p.js('clipEvents()'))['ev'];print('seed',seed,'ground',[round(t,1) for t,k in e if k==2],'cloud',[round(t,1) for t,k in e if k==1],flush=True)
        finally:p.close()
elif mode=='clip':
    ev=int(sys.argv[4]) if len(sys.argv)>4 else 1;W,Hh=1080,1350;p=Page(W,Hh,f'manual&n={N}&dpr=1',1);t0=time.time()
    try:
        p.js(open(os.path.join(H,'clip.js')).read());n=p.js(f'clipSetup({sys.argv[5] if len(sys.argv)>5 else 11})')
        ff=subprocess.Popen([FF,'-y','-loglevel','error','-f','image2pipe','-c:v','mjpeg','-framerate','60','-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-preset','medium','-crf','14','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',os.path.join(out,'clip.mp4')],stdin=subprocess.PIPE) if ev==1 else None
        for i in range(n):
            pic=i%ev==0;p.js(f'clipFrame({i},{str(pic).lower()})')
            if pic:
                d=p.shot(None if ff else f'c_{i:04d}.jpg',97)
                if ff:ff.stdin.write(d)
            if i%120==0:print(i,n,f'{time.time()-t0:.0f}s',flush=True)
        if ff:ff.stdin.close();print('ffmpeg',ff.wait())
        open(os.path.join(out,'clip.json'),'w').write(p.js('clipEvents()'));print('done',f'{time.time()-t0:.0f}s')
    finally:p.close()
