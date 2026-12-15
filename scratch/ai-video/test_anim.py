import time, torch
from diffusers import AnimateDiffPipeline, MotionAdapter, EulerDiscreteScheduler
from diffusers.utils import export_to_video
from huggingface_hub import hf_hub_download

t0 = time.time()
adapter = MotionAdapter.from_pretrained("guoyww/animatediff-motion-adapter-v1-5-2", torch_dtype=torch.float32)
ckpt = hf_hub_download("ByteDance/AnimateDiff-Lightning", "animatediff_lightning_8step_diffusers.safetensors")
adapter.load_state_dict(torch.load(ckpt, map_location="cpu"), strict=False)
print("adapter ready", round(time.time()-t0,1), "s")

pipe = AnimateDiffPipeline.from_pretrained(
    "emilianJR/epiCRealism",
    motion_adapter=adapter,
    torch_dtype=torch.float32,
)
pipe.scheduler = EulerDiscreteScheduler.from_config(
    pipe.scheduler.config, timestep_spacing="trailing", beta_schedule="linear"
)
pipe.enable_vae_slicing()
print("pipeline ready", round(time.time()-t0,1), "s")

t1 = time.time()
frames = pipe(
    prompt="vertical shot, 24-year-old Saudi man with short black hair and trimmed beard in a navy bomber jacket opens the glass door of a cozy Spanish cafe at golden hour, a smiling Spanish woman in a mustard sweater and cream apron waves from behind the counter, warm tungsten lights, cinematic, 24fps",
    negative_prompt="text, watermark, logo, blurry, deformed hands, extra fingers",
    num_inference_steps=8,
    guidance_scale=1.0,
    num_frames=16,
    height=384,
    width=256,
    generator=torch.Generator().manual_seed(1),
).frames[0]
print("generated", len(frames), "frames in", round(time.time()-t1,1), "s")
export_to_video(frames, "D:/MY DATA/MY APP/Repite Conmigo/scratch/ai-video/test1.mp4", fps=8)
print("exported")
