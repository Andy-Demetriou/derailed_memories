"""Render the original piano miniature. Optional build tool: NumPy, SciPy, ffmpeg."""
import numpy as np
from scipy import signal
from pathlib import Path
import subprocess

# A small descending phrase in D minor, returning an octave apart.
# Each row contains the duration in seconds and (beat, MIDI pitch, weight).
bars=[
 (4.9,[(0,50,44),(.09,69,64),(.91,57,32),(1.43,65,51),(2.04,62,29),(2.84,64,44)]),
 (4.6,[(0,46,41),(.05,62,58),(.78,53,30),(1.7,57,32),(2.74,60,38),(3.3,62,42)]),
 (4.7,[(0,41,39),(.14,65,53),(.96,53,25),(1.6,60,30),(2.11,69,45),(3.23,67,36)]),
 (5.4,[(0,48,39),(.11,64,48),(.83,55,26),(1.56,62,33),(2.95,60,30)]),
 (4.9,[(0,43,41),(.23,58,38),(.94,50,29),(1.71,62,45),(2.68,65,51),(3.26,69,46)]),
 (4.7,[(0,50,37),(.14,67,45),(.83,57,25),(1.51,65,40),(2.85,64,37)]),
 (4.5,[(0,46,36),(.11,62,45),(.84,53,28),(1.77,57,29),(2.62,65,43),(3.26,64,37)]),
 (5.6,[(0,45,38),(.16,62,44),(.86,52,24),(1.64,57,27),(2.92,61,35)]),
 (4.9,[(0,50,38),(.1,69,56),(.95,57,31),(1.48,65,47),(2,62,27),(2.82,64,39)]),
 (4.8,[(0,46,37),(.09,62,47),(.95,53,28),(1.8,57,26),(2.73,60,34),(3.38,62,38)]),
 (4.8,[(0,43,36),(.12,58,38),(.99,50,26),(1.86,65,43),(2.9,64,36)]),
 (8.4,[(0,38,30),(.12,50,30),(.84,57,26),(1.51,62,40),(2.8,69,25)])]
sr=32000
rng=np.random.default_rng(2317)
def low(x,hz):
 return signal.sosfilt(signal.butter(2,hz,fs=sr,output='sos'),x)
def strike(key,weight,length):
 t=np.arange(int(sr*length))/sr
 freq=440*2**((key-69)/12)
 v=weight/64
 y=np.zeros_like(t)
 # Slightly stretched partials and detuned unisons decay at independent rates.
 for n,amp in enumerate([1,.57,.32,.21,.115,.065,.024,.012,.018,.016,.008,.005],1):
  f=freq*n*np.sqrt(1+.00014*n*n)
  phase=2*np.pi*f*t
  decay=np.exp(-t*(.54+.0011*freq+.23*(n-1)))
  pulse=np.sin(phase)+.46*np.sin(phase*1.00091+.05)+.42*np.sin(phase*.9992-.03)
  y+=amp*pulse*decay*(.68+.32*v)**n*(.53+.47*np.exp(-t*4*n))
 y*=1-np.exp(-t/.006)
 y+=.13*low(rng.normal(size=len(t)),1550)*np.exp(-t*41)*(1-np.exp(-t/.002))
 return v*y*np.clip((length-t)/.47,0,1)**2
out=np.zeros((int(sr*(.65+sum(b[0] for b in bars))),2))
start=.65
for dur,notes in bars:
 for beat,key,weight in notes:
  i=int((start+beat+rng.uniform(-.022,.022))*sr)
  voice=strike(key,weight,min(6,dur-beat+.54))
  pan=(key-56)/100
  out[i:i+len(voice)]+=voice[:len(out)-i,None]*[1-pan,1+pan]
 start+=dur
for channel in range(2):
 t=np.arange(3*sr)/sr
 ir=low(rng.normal(size=len(t)),2650)*np.exp(-2.4*t)*(1-np.exp(-t*25))
 ir[:int(sr*.028)]=0
 ir*=.31/np.linalg.norm(ir)
 for delay,vol in [(.043,.11),(.073,.08),(.109,.055)]:
  ir[int(sr*(delay+.004*channel))]+=vol
 out[:,channel]+=signal.fftconvolve(out.mean(axis=1),ir)[:len(out)]
out[-sr:]*=np.linspace(1,0,sr)[:,None]
out*=.77/np.max(np.abs(out))
target=Path(__file__).resolve().parents[1]/'public/audio/last-service.mp3'
target.parent.mkdir(exist_ok=True)
subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(sr),'-ac','2','-i','-','-metadata','title=Last Service','-b:a','112k',str(target)],input=out.astype('<f4').tobytes(),check=True)
