import librosa,numpy as np,json,subprocess
subprocess.run('ffmpeg -y -v error -i public/song.mp3 -ac 1 -ar 22050 song-mono.wav',shell=True,check=True)
y,sr=librosa.load('song-mono.wav',sr=None);hop=256;h=hop/sr
o=librosa.onset.onset_strength(y=y,sr=sr,hop_length=hop)
T,b=librosa.beat.beat_track(onset_envelope=o,sr=sr,hop_length=hop,units='time')
S=np.abs(librosa.stft(y,hop_length=hop));f=librosa.fft_frequencies(sr=sr)
e=np.geomspace(40,9000,25);B=np.stack([S[(f>=a)&(f<max(c,a+22))].mean(0) for a,c in zip(e,e[1:])]);B/=np.percentile(B,99,axis=1,keepdims=True)+1e-9
fr=np.arange(0,int(len(y)/sr*30)+1)/30;t=np.arange(S.shape[1])*h
ip=lambda v:np.interp(fr,t,v)
bands=np.clip(np.stack([ip(v) for v in B],1),0,1)**.7
r=librosa.feature.rms(y=y,hop_length=hop)[0];r=ip(r/r.max())
on=librosa.util.peak_pick(o,pre_max=8,post_max=8,pre_avg=40,post_avg=40,delta=1.0,wait=10)
lo=S[f<150].sum(0);d=np.maximum(0,np.diff(lo,prepend=0));kick=librosa.util.peak_pick(d/d.max(),pre_max=10,post_max=10,pre_avg=40,post_avg=40,delta=.12,wait=14)
json.dump(dict(bands=np.round(bands,3).tolist(),rms=np.round(r,3).tolist(),beats=np.round(b,3).tolist(),kicks=np.round(kick*h,3).tolist()),open('song.json','w'))
print('bpm',T);print('beats',np.round(b,2).tolist());print('kicks',np.round(kick*h,2).tolist());print('onsets',[(round(float(p*h),2),round(float(o[p]),1)) for p in on])
