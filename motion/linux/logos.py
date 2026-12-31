# turns the user's logo images into vector outlines, and Tux into coloured points
import cv2,numpy as np,json
import sys
U=sys.argv[1].rstrip('/')+'/'  # folder with the five source pictures
def outline(mask,eps=.9,mina=60,up=3):
    m=cv2.resize(mask.astype('uint8')*255,None,fx=up,fy=up,interpolation=cv2.INTER_CUBIC);m=cv2.GaussianBlur(m,(0,0),up*.8);m=(m>127).astype('uint8')
    cs,h=cv2.findContours(m,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE);H,W=mask.shape;s=max(H,W);out=[]
    if h is None:return out
    f=lambda c:[[round((x/up-W/2)/s,5),round((H/2-y/up)/s,5)] for x,y in cv2.approxPolyDP(c,eps,True)[:,0]]
    for i,c in enumerate(cs):
        if h[0][i][3]!=-1 or cv2.contourArea(c)<mina*up*up:continue
        hs=[];j=h[0][i][2]
        while j!=-1:
            if cv2.contourArea(cs[j])>mina*up*up:hs.append(f(cs[j]))
            j=h[0][j][0]
        out.append(dict(o=f(c),h=hs))
    return out
R=lambda n:cv2.imread(U+n+'.jpg').astype(int)
o={}
k=R('kali');o['kali']=outline(k.mean(2)>120,mina=20)
d=R('debian');o['debian']=outline(d[:,:,1]<128,mina=12)
a=R('arch');o['arch']=outline(a[:,:,2]<140)
f=R('fedora');b,g,r=f[...,0],f[...,1],f[...,2];white=(f.min(2)>200)
# outside background is white too: keep only white not connected to the border
n,l=cv2.connectedComponents(white.astype('uint8'));edge=set(l[0])|set(l[-1])|set(l[:,0])|set(l[:,-1]);bg=np.isin(l,list(edge-{0}))
o['fedora_f']=outline(white&~bg);o['fedora_loop']=outline(((g>95)&(b>140)&~bg),mina=400);o['fedora_bg']=outline(~bg)
print({k:(len(v),sum(len(q['o']) for q in v)) for k,v in o.items()})
json.dump(o,open('logos.json','w'))
t=cv2.imread(U+'tux.jpg');n,l=cv2.connectedComponents((t.min(2)>243).astype('uint8'));fig=(l!=l[2,2]).astype('uint8');fig=cv2.morphologyEx(fig,cv2.MORPH_OPEN,np.ones((3,3)));n,l,st,_=cv2.connectedComponentsWithStats(fig);fig=(l==1+st[1:,4].argmax()).astype('uint8')
D=cv2.distanceTransform(fig,cv2.DIST_L2,5);G=cv2.GaussianBlur(t,(0,0),1).astype(float);gray=G.mean(2);ed=np.hypot(cv2.Sobel(gray,6,1,0),cv2.Sobel(gray,6,0,1));ed=np.clip(ed/300,0,1)
H,W=fig.shape;rng=np.random.default_rng(1);w=fig*(.35+2.2*ed+1.6*np.exp(-D/5));w=(w/w.sum()).ravel();idx=rng.choice(H*W,70000,p=w);y,x=np.divmod(idx,W)
P=np.stack([(x+rng.random(len(x))-W/2)/H,(H/2-y-rng.random(len(x)))/H,np.minimum(D[y,x],95)/H,ed[y,x]],1)
C=t[y,x][:,::-1]
import base64
json.dump(dict(n=len(x),p=base64.b64encode(P.astype('<f4').tobytes()).decode(),c=base64.b64encode(C.astype('u1').tobytes()).decode()),open('tux.json','w'))
v=np.zeros((600,1800,3),'uint8')
for i,k in enumerate(['debian','arch','kali','fedora_bg','fedora_loop','fedora_f']):
    X=i*300 if i<4 else 900
    for s in o[k]:
        q=lambda c:(np.array(c)*[280,-280]+[X+150,150]).astype(int);cv2.fillPoly(v,[q(s['o'])]+[q(h) for h in s['h']],[(80,80,255),(255,180,40),(255,255,255),(130,70,40),(200,130,60),(255,255,255)][i])
for (px,py,pz,e),c in zip(P,C):v[int(300-py*290+150),int(150+px*290)]=c[::-1]//2+90
cv2.imwrite('logos-preview.png',v)
