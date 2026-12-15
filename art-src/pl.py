import sys, json, urllib.request, ssl, os
# Minimal Pixel Lab MCP client. Auth: set PIXELLAB_TOKEN, or run behind a proxy that injects it.
URL="https://api.pixellab.ai/mcp"
CA=os.path.expanduser("~/.ccr/ca-bundle.crt")
ctx=ssl.create_default_context(cafile=CA if os.path.exists(CA) else None)
def rpc(method, params, id=1):
    req=urllib.request.Request(URL, data=json.dumps({"jsonrpc":"2.0","id":id,"method":method,"params":params}).encode(),
        headers={"Content-Type":"application/json","Accept":"application/json, text/event-stream","Authorization":"Bearer "+os.environ.get("PIXELLAB_TOKEN","dummy")})
    body=urllib.request.urlopen(req, context=ctx, timeout=300).read().decode()
    out=None
    for line in body.splitlines():
        if line.startswith("data:"): out=json.loads(line[5:])
    if out is None: out=json.loads(body)
    return out
def call(name, args):
    r=rpc("tools/call",{"name":name,"arguments":args})
    return r
if __name__=="__main__":
    name=sys.argv[1]; args=json.loads(sys.argv[2]) if len(sys.argv)>2 else {}
    r=call(name,args)
    res=r.get("result",r)
    for c in res.get("content",[]) if isinstance(res,dict) else []:
        if c.get("type")=="text": print(c["text"])
        elif c.get("type")=="image":
            import base64; fn=sys.argv[3] if len(sys.argv)>3 else "/tmp/plimg.png"
            open(fn,"wb").write(base64.b64decode(c["data"])); print("[image saved]",fn)
    if not isinstance(res,dict) or "content" not in res: print(json.dumps(r)[:3000])
