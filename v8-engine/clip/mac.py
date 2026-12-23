#!/usr/bin/env python3
"""Opens the V8 page in its own headless Chrome with a temporary profile, on this Mac's graphics chip. Needs only Python and Chrome.
mac.py stills OUTDIR WxH DPR steps.json   steps: [["name","js", seconds], ...] -> OUTDIR/name.png
mac.py perf   OUTDIR WxH DPR steps.json   prints milliseconds per frame for each step"""
import http.server,threading,subprocess,tempfile,os,sys,json,socket,base64,struct,time,urllib.request,shutil
H=os.path.dirname(os.path.abspath(__file__));P=os.path.join(H,'..','page');T={'js':'text/javascript','css':'text/css','html':'text/html','json':'application/json','wav':'audio/wav'}
class S(http.server.BaseHTTPRequestHandler):
    def log_message(s,*a):pass
    def do_GET(s):
        n=os.path.basename(s.path.split('?')[0]) or 'index.html';f=os.path.join(P,n)
        if not os.path.exists(f):return s.send_error(404)
        b=open(f,'rb').read();s.send_response(200);s.send_header('content-type',T.get(f.split('.')[-1],'application/octet-stream'));s.send_header('content-length',str(len(b)));s.end_headers();s.wfile.write(b)
v=http.server.ThreadingHTTPServer(('127.0.0.1',0),S);threading.Thread(target=v.serve_forever,daemon=True).start()
MAC='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';mac=os.path.exists(MAC)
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
    def __init__(s,w,h,dpr=1,q='?still&q'):
        s.p=tempfile.mkdtemp();s.c=subprocess.Popen([MAC if mac else '/opt/pw-browsers/chromium','--headless=new',*(['--use-angle=metal','--enable-gpu'] if mac else ['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']),'--no-first-run','--hide-scrollbars','--mute-audio','--user-data-dir='+s.p,'--remote-debugging-port=0',f'--window-size={w},{h}','about:blank'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        f=os.path.join(s.p,'DevToolsActivePort')
        while not(os.path.exists(f) and open(f).read().count('\n')):time.sleep(.1)
        port=open(f).read().split()[0]
        while 1:
            t=[x for x in json.load(urllib.request.build_opener(urllib.request.ProxyHandler({})).open(f'http://127.0.0.1:{port}/json')) if x['type']=='page']
            if t:break
            time.sleep(.1)
        s.w=WS(t[0]['webSocketDebuggerUrl']);s.w.call('Emulation.setDeviceMetricsOverride',width=w,height=h,deviceScaleFactor=dpr,mobile=False);s.w.call('Page.navigate',url=f'http://127.0.0.1:{v.server_port}/{q}');t0=time.time()
        while not s.w.js('window.__drawn>3'):
            time.sleep(.2)
            if time.time()-t0>60:m=s.w.js("document.getElementById('note').textContent");s.close();raise RuntimeError('page did not start: '+str(m))
    def js(s,e):return s.w.js(e)
    def shot(s,f):open(f,'wb').write(base64.b64decode(s.w.call('Page.captureScreenshot',format='png' if f.endswith('png') else 'jpeg',**({} if f.endswith('png') else {'quality':93}))['data']))
    def close(s):
        s.c.terminate();s.c.wait();shutil.rmtree(s.p,ignore_errors=True)
FF=next((p for p in ('/opt/homebrew/bin/ffmpeg','/usr/local/bin/ffmpeg','/usr/bin/ffmpeg') if os.path.exists(p)),None)
def clip(out,w,h,every,first=0,last=None):
    # mac.py clip OUTDIR WxH EVERY [first last]   EVERY 1 = the film, larger = sparse stills
    fr=os.path.join(out,'frames');os.makedirs(fr,exist_ok=True);t0=time.time();i=first;n=None;lost=0
    while n is None or i<n:
        g=Page(w,h,1)
        try:
            g.js("window.__freeze=null;__t.eng().destroy();window.requestAnimationFrame=()=>0");time.sleep(.3);g.js(open(os.path.join(H,'clip.js')).read())
            while not g.js('window.__clipready'):time.sleep(.3)
            r=g.js('window.__clipready')
            if r!=1:raise RuntimeError(r)
            if n is None:open(os.path.join(out,'plan.json'),'w').write(g.js('window.__plan'));open(os.path.join(out,'sound.wav'),'wb').write(base64.b64decode(g.js('window.__wav()')));n=last or g.js('window.__n');print('simulated in %.0fs'%(time.time()-t0),n,'frames',flush=True)
            while i<n:
                k=g.js(f'__f({i})')
                if k=='LOST':lost+=1;print('graphics context lost at frame',i,flush=True);break
                d=base64.b64decode(g.w.call('Page.captureScreenshot',format='jpeg',quality=97 if every==1 else 82)['data']);open(os.path.join(fr,f'{i:05d}.jpg') if every==1 else os.path.join(out,f'f{i:04d}{k}.jpg'),'wb').write(d);i+=every
                if (i//every)%120==0:print(i,'%.0fs'%(time.time()-t0),flush=True)
        finally:g.close()
        if lost>6:raise RuntimeError('context keeps getting lost')
    if every==1:encode(out)
    print('done in %.0fs'%(time.time()-t0),'contexts lost',lost)
def encode(out):print('ffmpeg',subprocess.call([FF,'-y','-loglevel','error','-framerate','60','-i',os.path.join(out,'frames','%05d.jpg'),'-i',os.path.join(out,'sound.wav'),'-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-af','alimiter=limit=0.68:level=0','-c:v','libx264','-preset','medium','-crf','15','-maxrate','30M','-bufsize','30M','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','256k','-movflags','+faststart','-shortest',os.path.join(out,'v8.mp4')]))
if __name__=='__main__' and sys.argv[1]=='clip':
    w,h=map(int,sys.argv[3].split('x'));clip(sys.argv[2],w,h,int(sys.argv[4]),*map(int,sys.argv[5:7]))
elif __name__=='__main__':
    mode,out,size,dpr,steps=sys.argv[1:6];os.makedirs(out,exist_ok=True);w,h=map(int,size.split('x'));g=Page(w,h,float(dpr));print('renderer:',g.js("(()=>{const g=__t.V.gl,e=g.getExtension('WEBGL_debug_renderer_info');return e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):''})()"))
    try:
        for name,js,sec in json.load(open(steps)):
            g.js('(()=>{'+js+';__t.snap()})()');n0=g.js('window.__drawn');t0=time.time();time.sleep(sec);n1=g.js('window.__drawn');dt=time.time()-t0
            if mode=='perf':
                ms=g.js("(()=>{const V=__t.V,g=V.gl,o=__t.options(1),c=document.getElementById('c'),b=new Uint8Array(4);const t=performance.now();for(let i=0;i<30;i++){V.render(o,c.width,c.height);}g.bindFramebuffer(g.FRAMEBUFFER,null);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,b);return (performance.now()-t)/30})()");print(f'{name}: {(n1-n0)/dt:.1f} fps shown, {ms:.1f} ms a frame of work')
            else:g.shot(os.path.join(out,name+'.png'));print(name,f'{(n1-n0)/dt:.1f} fps',g.js("document.getElementById('note').textContent"))
    finally:g.close()
