"""Turn raw layer renders into web images: glow, focus blur by depth, grade, then WebP.
<name>-<v>-b (sky and distance), -m (the subject), -f (closest things), all the same size."""
import sys,glob,os
import numpy as np, cv2
src,out=sys.argv[1:3]; os.makedirs(out,exist_ok=True); n=0
def rd(p):
    a=cv2.imread(p,cv2.IMREAD_UNCHANGED).astype(np.float32)/255
    return a if a.shape[2]==4 else np.dstack([a,np.ones(a.shape[:2],np.float32)])
for b in sorted(glob.glob(src+'/*-b.png')):
    k=os.path.basename(b)[:-6]; hero=k.startswith('hero'); B,M,F=[rd(f'{src}/{k}-{x}.png') for x in 'bmf']
    w,h=(1500,594) if hero else (760,380); B,M,F=[cv2.resize(x,(w,h),interpolation=cv2.INTER_AREA) for x in (B,M,F)]
    full=B[...,:3].copy()
    for L in (M,F): full=full*(1-L[...,3:])+L[...,:3]*L[...,3:]
    lum=full.max(2,keepdims=True); br=full*np.clip((lum-.86)/.14,0,1)
    bloom=sum(cv2.GaussianBlur(br,(0,0),s*w/760)*c for s,c in ((3,.28),(9,.2),(24,.14)))
    out_l=[]
    for i,L in enumerate((B,M,F)):
        a=L[...,3:].copy(); c=L[...,:3]*a
        if i!=1:
            s=(1.5 if i==0 else 1.1)*w/760; c=cv2.GaussianBlur(c,(0,0),s); a=cv2.GaussianBlur(a,(0,0),s)[...,None]
        c=c/np.maximum(a,1e-3); c=c+bloom*(1 if i==0 else .55)
        c=np.clip(c,0,1); c=c+(c*c*(3-2*c)-c)*.35; g=c.mean(2,keepdims=True); c=np.clip(g+(c-g)*1.14,0,1)
        im=(np.dstack([c,a.clip(0,1)])*255).astype(np.uint8)
        if i==0 and not hero: im=im[...,:3]; im=cv2.resize(im,(600,300),interpolation=cv2.INTER_AREA)
        if i==2 and a.max()<.05: continue
        cv2.imwrite(f"{out}/{k}-{'bmf'[i]}.webp",im,[cv2.IMWRITE_WEBP_QUALITY,78 if i else 72]); n+=1
print(n,'files',sum(os.path.getsize(f) for f in glob.glob(out+'/*'))//1024,'KB')
