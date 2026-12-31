import numpy as np, json
from scipy.io import wavfile
from scipy.signal import butter, sosfilt
SR=48000; D=7.0; n=int(SR*D); t=np.arange(n)/SR
rng=np.random.default_rng(3); L=np.zeros(n); R=np.zeros(n)
def add(at,x,g=1,pan=0):
    i=int(at*SR); x=x[:n-i]; L[i:i+len(x)]+=x*g*(1-max(pan,0)); R[i:i+len(x)]+=x*g*(1+min(pan,0))
def kick(d=.5,top=140,low=44):
    u=np.arange(int(SR*d))/SR; f=low+top*np.exp(-u*32)
    return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-u*7)*np.minimum(1,u*900)
def pluck(f,d=.6,k=8):
    u=np.arange(int(SR*d))/SR
    return sum(np.sin(2*np.pi*f*h*u)/h**1.4*np.exp(-u*k*h**.5) for h in range(1,7))*np.minimum(1,u*400)
def noise(d,lo,hi,k):
    u=np.arange(int(SR*d))/SR
    return sosfilt(butter(2,[lo,hi],'band',fs=SR,output='sos'),rng.normal(size=len(u)))*np.exp(-u*k)
A=[220,261.6,329.6,392,440,523.3,659.3,784]
for i in range(20): add(i*.125,pluck(A[(i*3)%8]),.05+.10*i/20,(-1)**i*.4)
# riser into the ring snap
u=np.arange(int(SR*2.5))/SR
rise=sosfilt(butter(2,[400,6000],'band',fs=SR,output='sos'),rng.normal(size=len(u)))*(u/2.5)**3
add(0,rise,.35); add(0,np.sin(2*np.pi*(55*u+18*u**2))*(u/2.5)**2,.25)
for a,g in [(2.5,.9),(3,.6),(3.25,.6),(3.5,.6),(4,1)]: add(a,kick(),g); add(a,noise(.2,1500,9000,30),g*.35)
for a,f in [(3,440),(3.25,523.3),(3.5,659.3)]: add(a,pluck(f,1.2,4),.28)
u=np.arange(int(SR*3))/SR
for j,f in enumerate([55,110,164.8,220,261.6,329.6,493.9]):
    add(4,(np.sin(2*np.pi*f*u)+.4*np.sin(2*np.pi*f*1.004*2*u))*np.exp(-u*1.3)*np.minimum(1,u*60),.13,(j%3-1)*.4)
add(4,noise(2.5,300,7000,2.5),.12)
x=np.stack([L,R],1); x=np.tanh(x*1.1); x/=abs(x).max()/.85
x*=np.minimum(1,(D-t)/.5)[:,None]
wavfile.write('public/title.wav',SR,(x*32767).astype('int16'))
m=abs(x).max(1)[:n//900*900].reshape(900,-1).max(1)
json.dump([round(float(v),4) for v in m/m.max()],open('src/peaks.json','w'))
