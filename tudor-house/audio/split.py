import subprocess,re,json
names=[["intro","site","dig","footings","fwalls","drain"],["slab","floor1","backfill","walls1","floor2","roof"],["sheath","chimney","roofing","windows","rough","insul"],["drywall","brick","stucco","interior","grounds","final","hero"]]
D={}
for i,ns in enumerate(names,1):
    f=f"n{i}.mp3"
    e=subprocess.run(["ffmpeg","-hide_banner","-i",f,"-af","silencedetect=noise=-38dB:d=2.2","-f","null","-"],capture_output=True,text=True).stderr
    st=[float(x) for x in re.findall(r"silence_start: ([\d.]+)",e)];en=[float(x) for x in re.findall(r"silence_end: ([\d.]+)",e)]
    tot=float(subprocess.check_output(["ffprobe","-v","0","-show_entries","format=duration","-of","csv=p=0",f]))
    b=[0]+en[:len(ns)-1]; z=st[:len(ns)-1]+[tot]
    assert len(z)==len(ns)==len(b),(i,st,en)
    for n,a,c in zip(ns,b,z):
        a=max(0,a-.05);c=min(tot,c+.12)
        subprocess.run(["ffmpeg","-v","0","-y","-ss",str(a),"-to",str(c),"-i",f,"-ar","48000","-ac","1",f"v_{n}.wav"],check=True)
        D[n]=round(c-a,2)
json.dump(D,open("narr.json","w"));print(D,sum(D.values()))
