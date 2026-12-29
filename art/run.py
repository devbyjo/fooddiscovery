import sys,time,kit,food
import importlib
mods=[food]
try: import extra; mods.append(extra)
except ImportError: pass
res,samp=int(sys.argv[1]),int(sys.argv[2])
import os
os.makedirs(f'/home/claude/art/out{res}',exist_ok=True)
for n in sys.argv[3:]:
    t=time.time()
    for m in mods:
        if n in m.__dict__ and callable(m.__dict__[n]) and m.__dict__[n].__module__==m.__name__:
            kit.reset(); m.obs=kit.obs; m.OUT=f'/home/claude/art/out{res}/{n}.png'; m.K=dict(res=res,samples=samp)
            try: getattr(m,n)(); print(n,round(time.time()-t,1),flush=True)
            except Exception as e:
                import traceback; print('FAIL',n,traceback.format_exc()[-700:],flush=True)
            break
