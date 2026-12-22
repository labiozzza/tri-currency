"""Original procedurally composed soundtrack / acoustic-style foley, without samples.
   Rebuild: python3 tools-audio.py (requires numpy and ffmpeg)."""
import json, pathlib, tempfile, wave, subprocess
import numpy as np
R=32000
D=pathlib.Path(__file__).resolve().parent/'assets'/'audio'
D.mkdir(parents=True,exist_ok=True)
rng=np.random.default_rng(774113)

def env(t,attack,decay,after=None):
    x=(1-np.exp(-t/attack))*np.exp(-t/decay)
    if after is not None:
        x*=np.clip((t[-1]-t)/after,0,1)
    return x

def midi(n): return 440*2**((n-69)/12)
def harp(note,length):
    t=np.arange(int(R*length))/R; f=midi(note)
    x=t*0
    for k in range(1,12):
        x+=np.sin(2*np.pi*f*k*(1+.00015*k*k)*t + (rng.random()-.5)*.8)*k**-1.24*env(t,.003,.88/(k**.71)+.13,.065)
    x+=.10*(rng.standard_normal(len(t))*.1+np.sin(2*np.pi*(f*3.01)*t))*env(t,.001,.028,.03)
    return x
def string(note,length):
    t=np.arange(int(R*length))/R; f=midi(note); x=t*0
    vibr=.015*np.sin(2*np.pi*4.7*t)+.008*np.sin(2*np.pi*6.1*t)
    for detune, pan in [(.998,.42),(1.002,.34),(1,.25)]:
        phase=2*np.pi*f*detune*t+vibr
        for k in range(1,7):
            x+=np.sin(k*phase+(rng.random()-.5)*1.8)*pan/(k**1.75)*(1+.1*np.sin(2*np.pi*(.5+k*.031)*t))
    return x*env(t,.20,length*1.45,.31)
def flute(note,length):
    t=np.arange(int(R*length))/R; f=midi(note)
    phase=2*np.pi*f*t+.06*np.sin(2*np.pi*5.15*t)*np.minimum(t*3,1)
    noise=band_noise(len(t),230,2860)
    return (np.sin(phase)+.27*np.sin(2*phase)+.12*np.sin(3*phase)+.18*noise)*env(t,.049,.86,.13)
def band_noise(n,lo,hi):
    y=np.fft.rfft(rng.normal(0,1,n)); fr=np.fft.rfftfreq(n,1/R)
    y*=np.minimum(1,fr/max(lo,1))**4*np.minimum(1,hi/np.maximum(fr,1))**4
    x=np.fft.irfft(y,n);return x/max(.0001,float(np.std(x)))
def drum(length=.6, f=89):
    t=np.arange(int(R*length))/R
    z=2*np.pi*(f*t+15*.045*(1-np.exp(-t/.045)))
    return (np.sin(z)*.8+.27*np.sin(z*1.86)*np.exp(-t/.07)+.23*band_noise(len(t),130,1740)*np.exp(-t/.1))*env(t,.002,.135,.08)
def ring(length,f=600,series=(1,1.504,2.07,2.63,3.95)):
    t=np.arange(int(R*length))/R; x=t*0
    for k,q in enumerate(series):x+=np.sin(2*np.pi*f*q*t)*env(t,.002,length/(2+1.2*k),.065)/(1+k)**1.3
    return x
def add(m,x,delay,weight=.3,pan=0,loop=False):
    start=int(delay*R);pan=max(-1,min(1,pan))
    z=x[:,None]*np.array([(1-pan)**.6,(1+pan)**.6])[None,:]*weight
    if loop:
        start%=len(m);sz=min(len(z),len(m)-start);m[start:start+sz]+=z[:sz]
        if sz<len(z):m[:len(z)-sz]+=z[sz:]
    elif start<len(m):
        sz=min(len(z),len(m)-start);m[start:start+sz]+=z[:sz]
def room(m,loop=False):
    x=m.copy()
    for delay,w in [(.026,.15),(.044,.12),(.074,.11),(.107,.075),(.153,.045),(.219,.04),(.307,.028),(.399,.018)]:
        shift=int(delay*R)
        if loop:x+=w*np.roll(m[:,::-1],shift,axis=0)
        else:x[shift:]+=w*m[:-shift,::-1]
    return x
def encode(name,m,bit='96k'):
    p=D/(name+'.mp3')
    x=np.tanh(m*.82);rms=float(np.sqrt(np.mean(x*x))); target=.112 if bit=='112k' else .128; x*=min(target/max(.01,rms),.86/max(.01,np.max(np.abs(x))))
    with tempfile.TemporaryDirectory() as td:
        w=pathlib.Path(td)/'mix.wav'
        with wave.open(str(w),'wb') as f:
            f.setnchannels(2);f.setsampwidth(2);f.setframerate(R);f.writeframes((x*32760).astype('<i2').tobytes())
        subprocess.run(['ffmpeg','-y','-loglevel','error','-i',str(w),'-codec:a','libmp3lame','-b:a',bit,str(p)],check=True)
    return 'audio/'+p.name
THEMES={
 'map':(84,[48,43,45,41,48,45,41,43],[72,76,79,77,74,72,69,67],False),
 'meadow':(92,[50,46,43,48,50,46,43,45],[74,77,81,79,77,74,69,72],False),
 'forest':(76,[45,41,48,43,45,38,41,43],[69,72,76,74,72,69,65,67],True),
 'frost':(80,[47,50,43,45,47,50,45,46],[71,74,78,76,74,71,66,69],True),
 'ember':(103,[40,48,43,38,40,45,43,47],[64,67,71,70,67,64,60,62],True),
 'castle':(87,[50,46,48,45,50,43,46,45],[74,77,81,82,81,79,77,73],True),
}
def score(name,info):
    bpm, roots, melody, minor=info; beat=60/bpm; bar=4*beat
    m=np.zeros((int(R*bar*8),2))
    for i,bass in enumerate(roots):
        t=i*bar
        chord=[bass,bass+7,bass+12,bass+15+(not minor or i in (1,4))]
        for j,n in enumerate(chord):
            add(m,string(n,bar+.21),t+j*.014,.047,-.72+j*.48,True)
        arp=[0,2,1,3,2,1,3,2]
        for j,n in enumerate(arp):
            add(m,harp(chord[n]+(12 if j%3==1 else 0),beat*1.33),t+j*.5*beat,.07+(.018 if j%2==0 else 0),-.3+(j%3)*.31,True)
        for j,n in enumerate(([melody[i],melody[i]+(3 if minor else 4), melody[(i+1)%8]] if i%2==0 else [melody[i],melody[i]-2])):
            f=flute if name in ('map','meadow','forest','frost') else string
            add(m,f(n,beat*(1.25 if j==0 else .95)),t+[.21,1.78,2.99][j]*beat,.088,.38,True)
        if name not in ('frost','map'):
            for j in ([0,2,3.5] if name in ('ember','castle') else [0,2.5]):
                add(m,drum(f=76+(i%3)*6),t+beat*j,.1 if j==0 else .063,-.17,True)
    return encode(name,room(m,True),'112k')
def foley(name):
    length={'select':.36,'arrow':.42,'magic':.92,'build':.74,'spawn':.61,'swing':.47,'damage':.62,'wave':1.42,'victory':2.75,'defeat':1.94}[name]
    m=np.zeros((int(R*length),2));t=np.arange(len(m))/R
    if name=='select':add(m,harp(78,.29),0,.21,.18)
    if name in ('arrow','swing','spawn'):
        air=band_noise(len(m),140 if name=='swing' else 600,3500)
        center=.08 if name!='spawn' else .16
        x=air*np.exp(-.5*((t-center)/(.033 if name=='arrow' else .054))**2)*np.clip(t/.018,0,1)
        add(m,x,0,.13,-.24);add(m,drum(.32,88 if name=='arrow' else 121),.13,.20,.21)
        if name=='spawn':add(m,drum(.31,73),.26,.16,-.30)
    if name=='build':
        for i in range(3):add(m,drum(.3,91+i*11),.09*i,.32-i*.05,-.35+.34*i)
        add(m,ring(.48,444),.23,.14,.24)
    if name=='magic':
        for j,f in enumerate([490,595,795,990]):add(m,ring(.54,f),j*.038,.15-j*.017,-.37+j*.24)
        add(m,band_noise(len(m),520,5200)*env(t,.084,.15,.24),0,.08,-.35)
    if name=='damage':
        add(m,drum(.49,63),0,.36);add(m,band_noise(len(m),100,1330)*env(t,.020,.10,.1),0,.11)
    if name=='wave':
        add(m,string(58,.96),0,.30,-.28);add(m,string(65,1.13),.1,.20,.29);add(m,drum(.7,72),.18,.31)
    if name in ('victory','defeat'):
        notes=[62,66,69,74,78] if name=='victory' else [64,61,57,52];delay=.18 if name=='victory' else .27
        for j,n in enumerate(notes):
            add(m,harp(n,1.22 if name=='victory' else .88),j*delay,.26,-.44+.22*j)
            add(m,string(n-12,1.4 if name=='victory' else .96),.09+j*delay,.16,-.20+.21*j)
        add(m,ring(.9,330 if name=='victory' else 198),len(notes)*delay,.10,.24)
    shape=np.minimum(t/.005,1)*np.minimum((length-t)/.065,1)
    return encode(name,room(m)*shape[:,None],'80k')
music={k:score(k,theme) for k,theme in THEMES.items()}
effects={k:foley(k) for k in ['select','arrow','magic','build','spawn','swing','damage','wave','victory','defeat']}
(D.parent/'audio.json').write_text(json.dumps({'music':music,'effects':effects},indent=2)+'\n')
