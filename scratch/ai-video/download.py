from huggingface_hub import snapshot_download
import time
for repo, name in [("guoyww/animatediff-motion-adapter-v1-5-2","motion-adapter"), ("ByteDance/AnimateDiff-Lightning","lightning")]:
    t=time.time()
    kw = {}
    if name == "lightning":
        kw["allow_patterns"] = ["animatediff_lightning_8step_diffusers.safetensors"]
    try:
        p = snapshot_download(repo, local_dir=f"./models/{name}", **kw)
        print("OK", name, p, round(time.time()-t,1), "s")
    except Exception as e:
        print("ERR", name, type(e).__name__, str(e)[:300])
