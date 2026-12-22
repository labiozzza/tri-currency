
import numpy as np, math, wave, subprocess, json, hashlib, pathlib, sys
P=pathlib.Path(sys.argv[1]).resolve() if len(sys.argv)>1 else pathlib.Path(__file__).resolve().parent; A=P/'assets'/'audio';A.mkdir(parents=True,exist_ok=True)
R=44100
rng=np.random.default_rng(712663)
def t(d):return np.arange(round(R*d))/R
def env(x,a,d):return (1-np.exp(-x/max(a,1e-5)))*np.exp(-x/d)
def noise(x,low,high):
 z=rng.standard_normal(len(x));freq=np.fft.rfftfreq(len(z),1/R)
 mask=(freq**4/(freq**4+low**4))*(high**4/(freq**4+high**4))
 y=np.fft.irfft(np.fft.rfft(z)*mask,n=len(z));return y/(max(np.std(y),.001)*3)
def res(x,fs,dec,amp):
 return sum(a*np.sin(2*np.pi*f*x+rng.uniform(0,2*np.pi))*env(x,.0008,d) for f,d,a in zip(fs,dec,amp))
def tone(x,pitch,dur,style='bell'):
 f=440*2**((pitch-69)/12)
 if style=='bell':
  return res(x,[f,f*2.01,f*2.76,f*4.11,f*5.31],[dur,dur*.53,dur*.42,dur*.21,dur*.16],[.78,.28,.22,.10,.07])
 if style=='pluck':
  y=np.zeros_like(x)
  for h in range(1,11):y+=np.sin(2*np.pi*f*h*x+rng.uniform(-.25,.25))*env(x,.002,dur/(h**.76))/h**1.25
  return y+.1*noise(x,900,5200)*env(x,.001,.035)
 if style=='horn':
  vib=0.31*np.sin(2*np.pi*4.8*x)*np.minimum(1,x/.22)
  phase=2*np.pi*f*x+vib; y=sum(a*np.sin(h*phase-.013*h*h) for h,a in enumerate([0,1,.59,.35,.2,.13,.07,.04]) if h)
  return (y+.09*noise(x,400,2800))*env(x,.07,dur)*np.minimum(1,np.maximum(0,(len(x)/R-x)/.12))
 if style=='bow':
  return sum(np.sin(2*np.pi*f*h*x+.22*np.sin(2*np.pi*4.7*x))*a for h,a in enumerate([0,1,.43,.27,.13,.075]) if h)*env(x,.05,dur)
def stereo(x,pan=0):return np.stack([x*np.sqrt((1-pan)/2),x*np.sqrt((1+pan)/2)],axis=1)
def add(y,offset,part,pan=0,amp=1):
 i=round(offset*R);n=min(len(y)-i,len(part))
 if n>0:y[i:i+n]+=stereo(part[:n]*amp,pan)
def room(y,amount=.18):
 out=y.copy()
 for d,g in [(0.013,.48),(.024,.32),(.043,.26),(.078,.15),(.115,.08)]:
  k=round(d*R);out[k:]+=y[:-k,::-1]*g*amount
 return out
def wood(x,hard=1):return res(x,[148,223,376,698,1217,1910],[.045,.063,.042,.025,.021,.011],[.82,.58,.22,.12,.075,.04])*hard+.36*noise(x,300,5000)*env(x,.001,.024)
def cloth(x):return noise(x,180,3100)*env(x,.014,.082)*(0.6+0.4*np.sin(2*np.pi*26*x)**2)
def metal(x,scale=1):return res(x,[304*scale,632*scale,1001*scale,1649*scale,2387*scale,3610*scale],[.085,.15,.11,.05,.035,.028],[.43,.5,.26,.16,.10,.05])+.32*noise(x,950,8500)*env(x,.001,.024)
def drum(x,f=65,dec=.14):
 phase=2*np.pi*(f*x+f*.05*(1-np.exp(-x/.05)))
 return .8*np.sin(phase)*env(x,.004,dec)+.35*np.sin(phase*1.87)*env(x,.002,dec*.47)+.4*noise(x,90,2350)*env(x,.002,.052)
def mix(name,dur,fn,peak,room_amount=.2):
 x=t(dur);y=np.zeros((len(x),2));fn(y,x);y=room(y,room_amount)
 y=np.tanh(y*.78);y*=peak/max(np.max(np.abs(y)),1e-8)
 fade=min(len(y)//4,int(.045*R));y[-fade:]*=np.linspace(1,0,fade)[:,None];y[:48]*=np.linspace(0,1,48)[:,None]
 temp=P/'tmp.wav'
 with wave.open(str(temp),'wb') as w:w.setnchannels(2);w.setsampwidth(2);w.setframerate(R);w.writeframes(np.round(np.clip(y,-.999,.999)*32767).astype('<i2').tobytes())
 dest=A/(name+'.mp3');subprocess.run(['ffmpeg','-v','error','-y','-i',str(temp),'-codec:a','libmp3lame','-q:a','3',str(dest)],check=True);temp.unlink()
 return {'duration_source':dur,'peak_dbfs':round(20*np.log10(np.max(np.abs(y))),2),'rms_dbfs':round(20*np.log10(np.sqrt(np.mean(y*y))),2),'bytes':dest.stat().st_size,'sha256':hashlib.sha256(dest.read_bytes()).hexdigest()}

manifest={}
def do(name,dur,peak,fn,room_amount=.18):manifest[name]=mix(name,dur,fn,peak,room_amount);print(name,manifest[name],flush=True)
# Healing: restrained felt/glass resonance, warm consonant interval and breath.
def heal(y,x):
 add(y,0,noise(x,240,3900)*env(x,.028,.16),-.14,.28)
 add(y,.035,tone(x,67,.34,'bell'),-.23,.40)
 add(y,.115,tone(x,71,.31,'pluck'),.26,.38)
 add(y,.19,tone(x,74,.36,'bell'),.05,.30)
do('heal',.88,.65,heal,.27)
# Monk's spiritual energy projectile: short air impulse, airy resonance, defined release.
def monk(y,x):
 add(y,0,noise(x,360,5900)*env(x,.014,.12),-.22,.72)
 add(y,.024,tone(x,64,.19,'pluck'),.11,.52)
 add(y,.065,tone(x,76,.24,'bell'),.18,.24)
 add(y,.09,metal(x,1.2),-.08,.10)
do('monk',.52,.67,monk,.23)
def move(y,x):
 add(y,0,cloth(x),-.30,.75)
 add(y,.033,wood(x),.1,.63)
 add(y,.10,drum(x,94,.065),.27,.48)
 add(y,.175,metal(x,.86),-.15,.24)
do('hero-move',.46,.59,move,.15)
def withdraw(y,x):
 add(y,0,metal(x,.73),-.15,.36)
 add(y,.055,cloth(x),.27,.65)
 add(y,.13,wood(x),-.2,.55)
 add(y,.21,tone(x,59,.14,'pluck'),0,.24)
do('hero-withdraw',.50,.59,withdraw,.17)
def unlock(y,x):
 add(y,0,wood(x),-.18,.28)
 for j,(off,p) in enumerate([(.04,62),(.17,69),(.29,74)]):
  add(y,off,tone(x,p,.32,'pluck'),(-1)**j*.23,.43)
 add(y,.32,tone(x,74,.4,'bell'),.1,.38)
do('unlock',1.05,.68,unlock,.26)
# Deliberately understated narrative reveal; a paper/fabric movement, no speech.
def story(y,x):
 add(y,0,noise(x,650,5200)*env(x,.024,.12),-.29,.60)
 add(y,.065,cloth(x),.24,.66)
 add(y,.19,wood(x),0,.23)
do('story',.40,.50,story,.14)
def enlist(y,x):
 add(y,0,drum(x,71,.13),-.25,.47)
 add(y,.055,metal(x,.70),.2,.35)
 for j,(off,p) in enumerate([(.10,57),(.23,62),(.35,66)]):
  add(y,off,tone(x,p,.26,'pluck'),(-1)**j*.17,.44)
 add(y,.38,tone(x,69,.32,'bell'),.13,.26)
do('enlist',1.13,.72,enlist,.28)
def kisa(y,x):
 add(y,0,noise(x,350,7600)*env(x,.018,.15),-.21,.52)
 for j,(off,p) in enumerate([(.025,69),(.095,76),(.17,81)]):
  add(y,off,tone(x,p,.31,'bell'),(-1)**j*.26,.35)
 add(y,.045,tone(x,57,.24,'pluck'),.1,.28)
do('kisa-star',.83,.72,kisa,.30)
(P/'audio-provenance-v3.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2))


# Ultimate distinct cues, only emitted once on an accepted active cast.
def ultimate_warden(y,x):
 for off,pan in [(0,-.28),(.14,.24),(.32,-.09)]:add(y,off,drum(x,61,.18),pan,.60);add(y,off+.028,metal(x,.72),-pan,.29)
 add(y,.08,tone(x,50,.41,'horn'),-.14,.49);add(y,.38,tone(x,57,.36,'horn'),.16,.37)
do('ultimate-warden',1.45,.76,ultimate_warden,.29)
def ultimate_ranger(y,x):
 for j,off in enumerate([0,.09,.18]):
  add(y,off,noise(x,580,6100)*env(x,.007,.09),(-1)**j*.35,.68)
  add(y,off+.008,tone(x,52+j*3,.095,'pluck'),(-1)**(j+1)*.20,.45)
 add(y,.22,tone(x,74,.23,'bell'),.13,.18)
do('ultimate-ranger',.82,.70,ultimate_ranger,.23)
def ultimate_mystic(y,x):
 add(y,0,noise(x,170,5800)*env(x,.045,.29),-.1,.63);add(y,.04,drum(x,51,.18),0,.48)
 for j,(off,p) in enumerate([(.09,50),(.17,57),(.25,62),(.36,65),(.48,69)]):
  add(y,off,tone(x,p,.38,'bell'),(-1)**j*.25,.30)
do('ultimate-mystic',1.48,.74,ultimate_mystic,.35)
def ultimate_kisa(y,x):
 add(y,0,noise(x,180,7000)*env(x,.034,.29),-.24,.40)
 for j,(off,p) in enumerate([(.06,62),(.14,69),(.23,74),(.31,78),(.48,81),(.64,74)]):
  add(y,off,tone(x,p,.45,'bell'),(-1)**j*.30,.35)
  add(y,off+.025,tone(x,p-12,.21,'pluck'),(-1)**(j+1)*.19,.13)
 add(y,.34,tone(x,50,.52,'bow'),.10,.21)
do('ultimate-kisa',1.72,.75,ultimate_kisa,.36)
(P/'audio-provenance-v3.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2))
