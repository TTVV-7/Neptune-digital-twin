# The Great Sphinx, by distance fields: x east (the way it faces), y north, z up; metres. Nose of the paws at +x.
# python3 scripts/wonders/sphinx.py (needs numpy, scipy, scikit-image, trimesh, fast-simplification): writes giza-sphinx.gz: points, triangles (u32), then each point (i16, 1/200 m) and each triangle (u16).
import os
import numpy as np, trimesh, fast_simplification
from skimage import measure
from scipy import ndimage as ndi
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../drive/public/cities/wonders/giza-sphinx.gz')
s=.3
X,Y,Z=np.mgrid[-41:41:s,-13:13:s,-1.5:23:s].astype('f4')
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def smax(a,b,k): return -smin(-a,-b,k)
def ell(c,r):
    p=[(X-c[0])/r[0],(Y-c[1])/r[1],(Z-c[2])/r[2]]; l=np.sqrt(sum(q*q for q in p)); return (l-1)*min(r)
def box(c,b,r):
    q=[abs(X-c[0])-b[0]+r,abs(Y-c[1])-b[1]+r,abs(Z-c[2])-b[2]+r]
    return np.sqrt(sum(np.maximum(v,0)**2 for v in q))+np.minimum(np.maximum(np.maximum(q[0],q[1]),q[2]),0)-r
def cap(a,b,ra,rb):
    a,b=np.array(a,'f4'),np.array(b,'f4'); d=b-a; t=np.clip(((X-a[0])*d[0]+(Y-a[1])*d[1]+(Z-a[2])*d[2])/(d@d),0,1)
    return np.sqrt((X-a[0]-t*d[0])**2+(Y-a[1]-t*d[1])**2+(Z-a[2]-t*d[2])**2)-(ra+(rb-ra)*t)
# body: a long block, back sagging a little behind the shoulders, haunches either side
body=box((-9,0,4.6),(25,5.0,5.4),2.6)
body=smin(body,ell((11,0,6.5),(8,5.6,7.0)),3)               # chest and shoulders
body=smin(body,ell((-26,0,5.5),(9,6.6,6.0)),3)
for y in (-1,1):
    body=smin(body,ell((-24,y*5.6,3.2),(9,2.4,4.6)),1.2)      # haunch
    body=smin(body,cap((-20,y*7.0,1.0),(-6,y*7.2,.9),1.5,1.4),.7)  # hind paw
    body=smin(body,box((24,y*4.3,1.7),(14.5,1.9,1.9),.9),.8)  # fore paws
    body=smin(body,ell((38,y*4.3,1.7),(2.4,2.2,1.9)),.8)
body=smin(body,cap((-33,-6.5,1.2),(-14,-9.2,1.0),.8,.6),.5)  # tail round the south side
neck=cap((14,0,9),(15.2,0,14.5),3.2,2.7)
g=smin(body,neck,1.6)
# head: face forward, the nemes cloth flaring to the shoulders
head=ell((15.6,0,17.0),(2.9,2.45,3.5))
nem=box((14.3,0,16.2),(2.3,3.9,3.6),1.4)
flare=abs(Y)-(2.6+np.clip((19.6-Z)*.42,0,2.6)); nem=smax(nem,flare,.5); nem=smax(nem,(Z-20.1)+.25*(X-14)**2*.12+Y**2*.05,.6)
g=smin(g,smin(head,nem,.35),.5)
g=smax(g,-ell((18.6,0,17.0),(.75,.55,.8)),.3)                 # where the nose was
for y in (-1,1):
    g=smax(g,-ell((18.2,y*1.05,17.75),(.55,.55,.28)),.2)     # eyes
    g=smin(g,ell((17.9,y*1.05,18.25),(.55,.75,.2)),.2)
    g=smin(g,ell((15.6,y*2.75,17.3),(.6,.45,.95)),.15)       # ears
g=smin(g,ell((18.05,0,15.55),(.5,.95,.22)),.15); g=smax(g,-ell((18.5,0,15.35),(.4,.9,.07)),.05)
# wind-worn layers, deep in the body, none on the head
wear=np.sin(Z*2.6+.35*np.sin(X*.25)+.3*np.sin(Y*.8))+.6*np.sin(Z*5.3+X*.12)
n=ndi.gaussian_filter(np.random.default_rng(4).normal(size=X.shape).astype('f4'),4); n/=n.std()
soft=np.clip((14.5-Z)/2,0,1)*np.clip((Z-2)/2,0,1)
g=g+soft*(.13*wear*(.7+.5*n)+.2*n)+.05*n
v,f,_,_=measure.marching_cubes(np.pad(g,1,constant_values=9),0,spacing=(s,)*3)
v=v+np.array([-41-s,-13-s,-1.5-s])
v,f=fast_simplification.simplify(v.astype('f4'),f.astype('i4'),target_count=16000)
m=trimesh.Trimesh(v,f); m=max(m.split(only_watertight=False),key=lambda q:len(q.faces)); 
if m.volume<0: m.invert()
print(len(m.vertices),len(m.faces),m.bounds)
import gzip
q=np.round(m.vertices*200).astype('<i2'); idx=m.faces.astype('<u2')
d=np.array([len(q),len(idx)],'<u4').tobytes()+q.tobytes()+idx.tobytes()
open(OUT,'wb').write(gzip.compress(d,9,mtime=0))
print(os.path.getsize(OUT))
