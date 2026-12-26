#!/usr/bin/env python3
"""oracle70.py OUTDIR [TMAX=184]: the ORIGINAL at its native rate. One run of the whole demo under Unicorn with a CPU fast enough (NS = 2 ns per instruction, against 20 in the
other oracles) that every frame function finishes inside one retrace period, so its single 0x3da wait gives one picture per 70 Hz refresh. The parts without a new reference (intro,
scenes 1 and 7-10) run on a slow CPU (200 ns) to save host time. Per call of the frame functions of scenes 2-6, 11, 12: time word, row, order, clock, instructions spent, and the
SHA-1 of the displayed 320x200 indices and of the DAC -> OUTDIR/calls.json (written after each scene); the data object at each scene's first call -> OUTDIR/NAME_obj2.bin; call
numbers in KEEP also raw -> OUTDIR/NAME_KKKK.bin (64000 + 768 bytes)."""
import sys,os,struct,json,hashlib,time
import harness as H,emucore as E,vga
from emucore import *
out=sys.argv[1]; tmax=float(sys.argv[2]) if len(sys.argv)>2 else 184; os.makedirs(out,exist_ok=True)
FAST=float(os.environ.get('FAST',2)); SLOW=200.0
SC=dict(s02=(0x102ce6,0x102ffb,4),s03=(0x100b9c,0x1010e7,6),s04=(0x1010e8,0x10158f,8),s05=(0x10314d,0x1034a4,10),s06=(0x101834,0x101d0f,12),s11=(0x101d10,0x102206,22),s12=(0x106263,0x1063ab,24))
KEEP={0,1,2,10,100,400,900}
d4=lambda a:struct.unpack('<I',bytes(mu.mem_read(a,4)))[0]
def speed(ns):   # change the CPU speed without a jump of the clock
    if ns!=H.NS_PER_INSN: H.insn[0]=H.insn[0]*H.NS_PER_INSN/ns; H.NS_PER_INSN=ns; H.CHUNK=10000 if ns<10 else 2000
def on_poll(uc):   # end the instruction chunk when a timer interrupt is due, so that it is not delivered late from inside a long retrace wait
    if H.nextirq[0] is not None and H.clock()>=H.nextirq[0]: uc.emu_stop()
vga.POLL[0]=8; vga.ON_POLL[0]=on_poll
calls={}; T=time.time()
def dump(): json.dump(calls,open(out+'/calls.json','w'))
def hook(k,a,r):
    L=calls[k]=[]; pend=[None]
    def pre(uc,adr,sz,_):
        if not L: open(f'{out}/{k}_obj2.bin','wb').write(bytes(mu.mem_read(0x200000,0x2c620)))
        pend[0]=[d4(0x200ab9),d4(0x200abd),d4(0x200ac1),round(H.clock(),6)]
    def post(uc,adr,sz,_):
        p=pend[0]; pend[0]=None
        if p is None: return
        ix,pal=vga.frame_idx(); b=ix.tobytes(); n=len(L)
        L.append(p+[round(H.clock(),6),hashlib.sha1(b).hexdigest()[:16],hashlib.sha1(pal).hexdigest()[:16]])
        if n in KEEP: open(f'{out}/{k}_{n:04d}.bin','wb').write(b+pal)
    mu.hook_add(UC_HOOK_CODE,pre,begin=a,end=a); mu.hook_add(UC_HOOK_CODE,post,begin=r,end=r)
for k,(a,r,o) in SC.items(): hook(k,a,r)
fast=set(range(4,15))|{22,23,24,25}
mu.reg_write(UC_X86_REG_EIP,E.ENTRY)
last=-1
while H.clock()<tmax:
    if not H.step_one(): break
    o=d4(0x200ac1)
    if o!=last and o<64 and H.clock()>0.5:
        speed(FAST if o in fast else SLOW); last=o; dump(); print('order',o,'clock %.3f'%H.clock(),'host %.0f s'%(time.time()-T),{k:len(v) for k,v in calls.items() if v},flush=True)
dump(); print('end: clock %.3f'%H.clock(),{k:len(v) for k,v in calls.items()},'host %.0f s'%(time.time()-T))
