import sys,numpy as np,cv2
n=sys.argv[1]; FR,FH,WARM,SAT={'foret':(.22,.20,(.62,.90,1.0),1.10),'mer':(.30,.10,(1.,.97,.85),1.12),'montagne':(.10,.10,(.75,.95,1.),1.06),'nuages':(.10,.12,(.70,.88,1.),1.08)}[n]
a=cv2.imread(f'/tmp/fetes/{n}.png')[:,:,:3].astype('f')/255; H,W=a.shape[:2]
# rayons de soleil et voile chaud, depuis le haut à gauche
yy,xx=np.mgrid[0:H,0:W].astype('f'); ang=np.arctan2(yy+H*.18,xx+W*.10); R=np.zeros((H,W),'f'); r=np.random.default_rng(3)
for _ in range(9): c=r.uniform(.62,1.30); w=r.uniform(.012,.05); R+=np.exp(-((ang-c)/w)**2)*r.uniform(.3,1)
d=np.hypot(yy+H*.18,xx+W*.10)/H; R=cv2.GaussianBlur(R,(0,0),7)*np.clip(1.25-d,0,1)*FR; hot=np.exp(-(d/.62)**2)*FH
warm=np.array(WARM,'f'); L=(R+hot)[...,None]*warm; a=1-(1-a)*(1-np.clip(L,0,.8)); a=np.clip(a,0,1)
g=a.mean(2,keepdims=True); a=np.clip(g+(a-g)*SAT,0,1)*1.04
cv2.imwrite(f'{n}.webp',(np.clip(a,0,1)*255).astype('u1'),[cv2.IMWRITE_WEBP_QUALITY,84])
b=cv2.imread(f'/tmp/fetes/{n}-devant.png',-1).astype('f'); al=b[...,3:]/255; p=b[...,:3]*al; p=cv2.GaussianBlur(p,(0,0),6); al=cv2.GaussianBlur(al,(0,0),6)[...,None]; q=np.concatenate([p/np.maximum(al,.02),al*255],2); q=cv2.resize(q,(W//2,H//2),interpolation=cv2.INTER_AREA); cv2.imwrite(f'{n}-devant.webp',np.clip(q,0,255).astype('u1'),[cv2.IMWRITE_WEBP_QUALITY,80])
