#!/usr/bin/env python3
"""cut.py <mp3> <out dir> <ids,comma> <t1,t2,...>  cut at the silence nearest each approximate pause time"""
import sys,subprocess,re,os
mp3,out,ids,ts=sys.argv[1],sys.argv[2],sys.argv[3].split(','),[float(x) for x in sys.argv[4].split(',')] if len(sys.argv)>4 and sys.argv[4] else []
assert len(ts)==len(ids)-1
dur=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',mp3]))
log=subprocess.run(['ffmpeg','-hide_banner','-i',mp3,'-af','silencedetect=noise=-38dB:d=0.1','-f','null','-'],capture_output=True,text=True).stderr
sil=list(zip([float(x) for x in re.findall(r'silence_start: ([\d.]+)',log)],[float(x) for x in re.findall(r'silence_end: ([\d.]+)',log)]))
cuts=[0.0]
for t in ts:
    c=[(s,e) for s,e in sil if s-0.35<=t<=e+0.35]
    if c:
        s,e=max(c,key=lambda x:x[1]-x[0]);cuts.append((s+e)/2);note=f'silence {s:.2f}-{e:.2f}'
    else:cuts.append(t);note='NO SILENCE'
    print(f'  pause ~{t:.2f} -> cut {cuts[-1]:.2f} ({note})')
cuts.append(dur)
af='silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.05,areverse,silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.12,areverse,afade=t=in:d=0.01,loudnorm=I=-16:TP=-1.5:LRA=11'
for i,id_ in enumerate(ids):
    f=os.path.join(out,id_+'.mp3')
    subprocess.check_call(['ffmpeg','-hide_banner','-loglevel','error','-y','-ss',f'{cuts[i]:.3f}','-to',f'{cuts[i+1]:.3f}','-i',mp3,'-af',af,'-ac','1','-ar','44100','-b:a','64k',f])
    d=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f]))
    print(f'{id_:10s} {cuts[i]:6.2f}-{cuts[i+1]:6.2f} -> {d:.2f}s')
