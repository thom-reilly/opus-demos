#!/usr/bin/env python3
"""Records shots of the page, frame by frame, in a separate headless Chrome with its own temporary profile.
usage: rec.py OUTDIR WxH EVERY shot...   (EVERY=1 is 60 fps video; larger = sparse jpg stills for checking)"""
import http.server,threading,subprocess,tempfile,os,sys,shutil,json,socket,base64,struct,time,urllib.request
H=os.path.dirname(os.path.abspath(__file__));out,size,every,*shots=sys.argv[1:];every=int(every);w,h=map(int,size.split('x'));os.makedirs(out,exist_ok=True)
class S(http.server.BaseHTTPRequestHandler):
    def log_message(s,*a):pass
    def do_GET(s):
        f=os.path.join(H,os.pardir,'page',os.path.basename(s.path.split('?')[0]) or 'index.html')
        if not os.path.exists(f):return s.send_error(404)
        b=open(f,'rb').read();s.send_response(200);s.send_header('content-type','text/javascript' if f.endswith('js') else 'text/css' if f.endswith('css') else 'text/html');s.send_header('cache-control','no-store');s.send_header('content-length',str(len(b)));s.end_headers();s.wfile.write(b)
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
BENCH='''(async()=>{const T=window.__fw,G=T.G,P=FW.PRE,w=ms=>new Promise(r=>setTimeout(r,ms)),gl=T.W.gl,px=new Uint8Array(4),o=[];window.requestAnimationFrame=()=>0;await w(100);const m=(n,k,f)=>{const a=[],j=[];for(let i=0;i<k;i++){const t=performance.now();T.tick(1/60);f&&f();j.push(performance.now()-t);T.render(1/60);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);a.push(performance.now()-t)}a.sort((x,y)=>x-y);j.sort((x,y)=>x-y);o.push(n+' median '+a[k>>1].toFixed(1)+' p95 '+a[k*.95|0].toFixed(1)+' ms, physics '+j[k>>1].toFixed(1))};T.G.scale=1;T.resize();m('bench',60);T.G.D=P.heart[1]();G.tab=G.view='draw';m('draw',60);
G.D=P.willow[1]();G.mode='sky';document.body.className='sky';T.fire();m('climb',420);m('willow',240);G.long=true;m('long',60);G.long=false;T.sim.clear();G.ride=true;T.fire();for(let i=0;i<430;i++){T.tick(1/60);T.skyCam(1/60)}T.sim.all=true;m('ride',90);G.ride=false;T.sim.clear();G.show=T.finale();G.H=315;for(let i=0;i<960;i++)T.tick(1/60);T.sim.all=true;m('finale',480);return gl.getParameter((gl.getExtension('WEBGL_debug_renderer_info')||{UNMASKED_RENDERER_WEBGL:gl.RENDERER}).UNMASKED_RENDERER_WEBGL)+' '+T.W.w+'x'+T.W.h+' | '+o.join(' | ')})()'''
for name in shots:
    t0=time.time();p=tempfile.mkdtemp();c=subprocess.Popen([MAC if mac else '/opt/pw-browsers/chromium','--headless=new',*(['--use-angle=metal','--enable-gpu'] if mac else ['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']),'--no-first-run',*(['--disable-frame-rate-limit','--disable-gpu-vsync'] if name=='bench' else []),'--hide-scrollbars','--mute-audio','--user-data-dir='+p,'--remote-debugging-port=0',f'--window-size={w},{h}','about:blank'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        q=os.path.join(p,'DevToolsActivePort')
        while not(os.path.exists(q) and open(q).read().count('\n')):time.sleep(.1)
        port=open(q).read().split()[0]
        while 1:
            t=[x for x in json.load(urllib.request.build_opener(urllib.request.ProxyHandler({})).open(f'http://127.0.0.1:{port}/json')) if x['type']=='page']
            if t:break
            time.sleep(.1)
        s=WS(t[0]['webSocketDebuggerUrl']);s.call('Emulation.setDeviceMetricsOverride',width=w,height=h,deviceScaleFactor=2 if name=='bench' else 1,mobile=False);s.call('Page.navigate',url=f'http://127.0.0.1:{v.server_port}/index.html'+'#manual')
        while not s.js("!!(document.body&&window.__fw&&document.fonts.status==='loaded')"):
            time.sleep(.2)
            if time.time()-t0>170:raise RuntimeError('load timeout '+str(s.js("document.body.innerText")))
        if name=='bench':print('bench',s.js(BENCH),flush=True);continue
        s.js(open(os.path.join(H,'clip.js')).read());n=s.js(f'__set({name!r})');tl=time.time()-t0;b=0
        ff=subprocess.Popen([FF,'-y','-loglevel','error','-f','image2pipe','-c:v','mjpeg','-framerate','60','-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-preset','medium','-crf','13','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',os.path.join(out,name+'.mp4')],stdin=subprocess.PIPE) if every==1 else None
        for i in range(0,n,every):
            s.js(f'__f({every})');d=base64.b64decode(s.call('Page.captureScreenshot',format='jpeg',quality=97 if ff else 85)['data'])
            if ff:ff.stdin.write(d)
            else:open(os.path.join(out,f'{name}_{i:04d}.jpg'),'wb').write(d)
        if ff:
            ff.stdin.close()
            if ff.wait():raise RuntimeError('ffmpeg failed')
        open(os.path.join(out,name+'.json'),'w').write(s.js('__ev()'));print(name,n,'frames, load+setup %.0fs, total %.0fs'%(tl,time.time()-t0),flush=True)
    except Exception as e:print(name,'FAILED',repr(e)[:900],flush=True)
    finally:c.terminate();c.wait();shutil.rmtree(p,ignore_errors=True)
