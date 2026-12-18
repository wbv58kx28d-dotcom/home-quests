# Battle hero art helpers: queue Pixel Lab jobs (registry jobs.json) and fetch every frame.
import sys,os as _o; sys.path.insert(0,_o.path.dirname(_o.path.dirname(_o.path.abspath(__file__))))
from pl import call
import re,json,base64,time,os,urllib.request,ssl
J=os.path.join(os.path.dirname(os.path.abspath(__file__)),'jobs.json')
jobs=json.load(open(J)) if os.path.exists(J) else {}
ctx=ssl.create_default_context(cafile=os.path.expanduser("~/.ccr/ca-bundle.crt"))
b64=lambda f:base64.b64encode(open(f,'rb').read()).decode()
def go(key,tool,args):
    if key in jobs: return
    while True:
        r=call(tool,args);c=r.get('result',{}).get('content',[{}]);t=c[0].get('text','') if c else json.dumps(r)[:400]
        m=re.search(r'"?job_id"?[:\s]+"?([0-9a-f-]{36})',t)
        if m: jobs[key]=m.group(1); json.dump(jobs,open(J,'w'),indent=0); print(key,m.group(1),flush=True); return
        if 'concurrent' in t or 'busy' in t.lower(): time.sleep(8); continue
        print(key,'FAIL',t[:400],flush=True); return
def fetch(key,outdir):
    """Save every frame of a finished job as outdir/NN.png; returns frame count or 0 if not ready."""
    if os.path.exists(f'{outdir}/done'): return len([f for f in os.listdir(outdir) if f.endswith('.png')])
    r=call("get_image",{"job_id":jobs[key]})["result"]["content"]
    st=[c["text"] for c in r if c["type"]=="text"][0]
    if 'completed' not in st:
        if 'fail' in st.lower(): print(key,st[:200])
        return 0
    m=re.search(r'frames: (\d+)',st);n=int(m.group(1)) if m else len([c for c in r if c['type']=='image'])
    os.makedirs(outdir,exist_ok=True)
    for i in range(n):
        req=urllib.request.Request(f'https://api.pixellab.ai/mcp/images/{jobs[key]}/download?index={i}',headers={'Authorization':'Bearer dummy'})
        open(f'{outdir}/{i:02d}.png','wb').write(urllib.request.urlopen(req,context=ctx,timeout=120).read())
    open(f'{outdir}/done','w').write(st[:1500]);return n
