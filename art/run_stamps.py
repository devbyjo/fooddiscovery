import sys,time,kit,stamps as m,os,traceback
res,samp=int(sys.argv[1]),int(sys.argv[2]); os.makedirs(f'/home/claude/art/out{res}',exist_ok=True)
for n in sys.argv[3:]:
    t=time.time(); kit.reset(); m.obs=kit.obs
    import extra; extra.obs=kit.obs
    m.OUT=f'/home/claude/art/out{res}/{n}.png'; m.K=dict(res=res,samples=samp)
    try: getattr(m,n)(); print(n,round(time.time()-t,1),flush=True)
    except Exception: print('FAIL',n,traceback.format_exc()[-600:],flush=True)
