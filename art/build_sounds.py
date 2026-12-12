"""Build the runner's short Foley cues into one mono PCM bank."""
import math
import random
import struct
import wave
from pathlib import Path

RATE = 24000
SLOT = int(RATE * .75)
rng = random.Random(8173)
bank = []

def cue():
    return [0.] * SLOT

def layer(out, duration, volume, start=0, pitch=None, end_pitch=None,
          lowpass=3200, highpass=85, decay=4, attack=.008):
    phase = slow = fast = 0.
    lo = 1 - math.exp(-2 * math.pi * lowpass / RATE)
    hi = 1 - math.exp(-2 * math.pi * highpass / RATE)
    for n in range(round(duration * RATE)):
        t = n / RATE
        u = t / duration
        if pitch is None:
            white = rng.uniform(-1, 1)
            fast += lo * (white - fast)
            slow += hi * (fast - slow)
            value = fast - slow
        else:
            freq = pitch * ((end_pitch or pitch) / pitch) ** u
            phase += 2 * math.pi * freq / RATE
            value = math.sin(phase)
        envelope = min(1, t / attack, (duration-t)/.012) * math.exp(-decay*u)
        out[round(start * RATE) + n] += value * volume * envelope

# Cue order matches assets/sound.js. Variants alternate on stone footfalls.
for heel in (119, 135):
    s=cue();layer(s,.085,.19,pitch=heel,end_pitch=54)
    layer(s,.13,.65,lowpass=2500,highpass=430)
    layer(s,.06,.23,start=.028,lowpass=5000,highpass=1900);bank.append(s)

s=cue();layer(s,.21,.63,lowpass=3900,highpass=690,attack=.025)
layer(s,.13,.13,pitch=155,end_pitch=295);bank.append(s)
s=cue();layer(s,.16,.37,pitch=130,end_pitch=48)
layer(s,.19,.73,lowpass=2500,highpass=240);bank.append(s)
s=cue();layer(s,.57,.67,lowpass=5200,highpass=800,decay=1.6,attack=.034)
for t in (.045,.088,.15,.27):layer(s,.06,.14,start=t,lowpass=2400,highpass=380)
bank.append(s)
s=cue()
for t,hz,gain in [(0,1570,.17),(0,3730,.055),(.057,2160,.14),(.057,4640,.04)]:
    layer(s,.24,gain,start=t,pitch=hz)
bank.append(s)
s=cue();layer(s,.63,.94,lowpass=2300,highpass=140,attack=.10,decay=2.5)
layer(s,.41,.22,pitch=89,end_pitch=43,attack=.05)
for t in (.08,.15,.22,.36):layer(s,.035,.41,start=t,highpass=1600)
bank.append(s)
s=cue()
for j,hz in enumerate([570,860,690]):layer(s,.105,.19,start=j*.085,pitch=hz,end_pitch=hz*.57)
bank.append(s)
s=cue()
for j,hz in enumerate([790,1055,1580]):layer(s,.31,.12,start=j*.055,pitch=hz)
bank.append(s)
s=cue();layer(s,.35,.41,pitch=146,end_pitch=42)
layer(s,.30,.94,lowpass=2600,highpass=130);layer(s,.19,.40,start=.09,highpass=600)
bank.append(s)
s=cue()
for j in range(7):layer(s,.085,.16,start=j*.022,pitch=rng.uniform(1100,3000),end_pitch=750)
layer(s,.17,.55,highpass=2100);bank.append(s)
s=cue()
for j,hz in enumerate([350,465]):layer(s,.18,.14,start=j*.075,pitch=hz,end_pitch=hz*1.08)
bank.append(s)
# A short dry shaker for cumin, distinct from the ice chime.
s=cue()
for j in range(4):
    layer(s,.072,.62,start=j*.067,lowpass=5300-j*350,highpass=1200,decay=3)
    layer(s,.054,.085,start=j*.067,pitch=240+j*74,end_pitch=145)
bank.append(s)
with wave.open(str(Path(__file__).resolve().parents[1]/'assets'/'parkur.wav'),'wb') as out:
    out.setparams((1,2,RATE,0,'NONE',''))
    for s in bank:out.writeframes(b''.join(struct.pack('<h',round(32760*math.tanh(x))) for x in s))
