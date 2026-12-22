
import numpy as np, math, wave, subprocess, json, hashlib, pathlib, sys
P=pathlib.Path(sys.argv[1]).resolve() if len(sys.argv)>1 else pathlib.Path(__file__).resolve().parent; A=P/'assets'/'audio';A.mkdir(parents=True,exist_ok=True)
R=44100
rng=np.random.default_rng(622109)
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
# Quiet tactile controls: wood, leather, paper; no uniform digital chirps.
do('select',.20,.58,lambda y,x:(add(y,0,wood(x),-.08,.95),add(y,.019,cloth(x),.24,.25)))
do('menu',.50,.66,lambda y,x:(add(y,0,cloth(x),-.35,.85),add(y,.047,noise(x,550,4900)*env(x,.03,.13),.25,.58),add(y,.175,wood(x),.15,.53),add(y,.195,tone(x,62,.12,'pluck'),0,.28)))
do('close',.31,.58,lambda y,x:(add(y,0,cloth(x),.15,.5),add(y,.055,wood(x),-.13,.78),add(y,.074,metal(x,.82),.08,.21)))
do('clear',.43,.62,lambda y,x:(add(y,0,noise(x,260,3650)*env(x,.018,.09),-.32,.54),add(y,.07,cloth(x),.28,.65),add(y,.16,wood(x),0,.73)))
do('pause',.32,.58,lambda y,x:(add(y,0,cloth(x),-.15,.45),add(y,.035,wood(x),-.1,.75),add(y,.105,metal(x,.71),.16,.26)))
do('resume',.35,.59,lambda y,x:(add(y,0,metal(x,.82),-.22,.31),add(y,.055,wood(x),0,.61),add(y,.12,tone(x,67,.14,'pluck'),.24,.4)))
# Build, recruitment, upgraded gear, coin and fantasy skill cues.
do('build',.63,.69,lambda y,x:(add(y,0,drum(x,79,.11),-.22,.85),add(y,.06,wood(x),.2,.65),add(y,.17,metal(x,.68),-.18,.34),add(y,.29,wood(x),.23,.7),add(y,.37,noise(x,180,1300)*env(x,.004,.10),0,.38)))
do('deploy',.59,.65,lambda y,x:(add(y,0,drum(x,72,.11),-.3,.75),add(y,.13,cloth(x),.3,.75),add(y,.19,wood(x),.22,.5),add(y,.26,metal(x,.85),-.15,.43)))
do('spawn',.54,.68,lambda y,x:(add(y,0,drum(x,83,.12),-.19,.8),add(y,.09,cloth(x),.27,.7),add(y,.17,metal(x,.76),0,.44),add(y,.23,wood(x),.2,.52)))
def upgrade(y,x):
 add(y,0,metal(x,.68),-.21,.6);add(y,.08,wood(x),.16,.35)
 for offset,p,pan in [(.10,62,-.18),(.20,69,.08),(.31,74,.21)]:add(y,offset,tone(x,p,.23,'bell'),pan,.43)
do('upgrade',.95,.70,upgrade,.3)
def sell(y,x):
 for j,(off,p) in enumerate([(0,1.02),(.036,1.21),(.075,.94),(.13,1.32),(.175,1.12)]):add(y,off,metal(x,p),(-1)**j*.23,.52-j*.05)
 add(y,.205,wood(x),.04,.29)
do('sell',.54,.66,sell,.23)
def skill(y,x):
 add(y,0,noise(x,180,7000)*env(x,.045,.22),-.1,.65)
 for off,p,pan in [(.05,62,-.3),(.12,69,.15),(.20,74,.36),(.29,77,-.09)]:add(y,off,tone(x,p,.38,'bell'),pan,.26)
do('skill',1.05,.73,skill,.35)
def levelup(y,x):
 for j,(off,p) in enumerate([(0,62),(.105,66),(.21,69),(.32,74),(.48,78)]):add(y,off,tone(x,p,.45,'bell'),(-1)**j*.23,.4);add(y,off+.02,tone(x,p-12,.22,'pluck'),(-1)**(j+1)*.32,.19)
 add(y,.31,drum(x,72,.16),0,.45)
do('levelup',1.4,.75,levelup,.30)
# Melee strike vs contact: distinctly voiced material interactions.
do('swing',.41,.66,lambda y,x:(add(y,0,noise(x,270,6500)*np.exp(-((x-.115)/.057)**2),-.31,.96),add(y,.07,noise(x,170,1900)*env(x,.023,.09),.36,.6),add(y,.15,metal(x,1.35),.15,.10)))
do('guard',.45,.66,lambda y,x:(add(y,0,noise(x,300,5700)*env(x,.016,.095),-.24,.7),add(y,.025,metal(x,.91),.20,.69),add(y,.09,cloth(x),.1,.27)))
do('hound',.44,.63,lambda y,x:(add(y,0,noise(x,120,1500)*env(x,.007,.11),-.3,.74),add(y,.055,drum(x,95,.075),.23,.57),add(y,.13,noise(x,500,4100)*env(x,.009,.055),-.12,.37)))
do('wisp',.77,.67,lambda y,x:(add(y,0,noise(x,500,6800)*env(x,.036,.16),-.2,.47),add(y,.075,tone(x,77,.33,'bell'),.25,.34),add(y,.15,tone(x,74,.30,'bell'),-.16,.28)))
do('hit',.39,.71,lambda y,x:(add(y,0,metal(x,.76),.06,.92),add(y,0,drum(x,89,.095),-.12,.77),add(y,.028,noise(x,600,5900)*env(x,.002,.036),.18,.5)))
do('damage',.43,.67,lambda y,x:(add(y,0,drum(x,66,.13),-.03,.94),add(y,.002,noise(x,90,1600)*env(x,.002,.082),.16,.8),add(y,.027,res(x,[131,187,311],[.11,.075,.06],[.55,.28,.2]),-.18,.42)))
# Orchestral-style natural alarms and resolves; not square-wave or chiptune.
def wavealert(y,x):
 add(y,0,drum(x,61,.22),-.18,.74);add(y,.22,drum(x,68,.19),.26,.49)
 add(y,.09,tone(x,50,.44,'horn'),-.20,.49);add(y,.42,tone(x,57,.35,'horn'),.20,.42);add(y,.53,metal(x,.52),0,.22)
do('wave',1.35,.76,wavealert,.29)
def survival(y,x):
 for off,pan in [(0,-.25),(.29,.25),(.61,-.13)]:add(y,off,drum(x,54,.25),pan,.61)
 for off,p,pan in [(.1,45,-.20),(.47,50,.2),(.84,57,0)]:add(y,off,tone(x,p,.42,'horn'),pan,.44)
do('survival',1.92,.76,survival,.30)
def victory(y,x):
 for j,(off,p) in enumerate([(0,62),(.16,66),(.32,69),(.49,74),(.70,78),(.92,81)]):
  add(y,off,tone(x,p,.50,'bell'),(-1)**j*.26,.39);add(y,off+.01,tone(x,p-12,.25,'pluck'),(-1)**(j+1)*.32,.25)
 for off,p in [(0,50),(.49,57),(.92,62)]:add(y,off,tone(x,p,.56,'horn'),-.1,.38)
 add(y,.92,drum(x,62,.25),0,.50)
do('victory',2.4,.79,victory,.36)
def defeat(y,x):
 for j,(off,p) in enumerate([(0,57),(.36,53),(.75,50),(.99,45)]):add(y,off,tone(x,p,.5,'bow'),(-1)**j*.20,.55);add(y,off+.045,tone(x,p-12,.46,'pluck'),(-1)**(j+1)*.22,.19)
 add(y,0,drum(x,51,.24),0,.58);add(y,.89,metal(x,.43),.18,.20)
do('defeat',2.15,.73,defeat,.34)
(P/'audio-provenance.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2))
