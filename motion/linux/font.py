import json
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.basePen import decomposeQuadraticSegment
f=TTFont('anton.ttf');gs=f.getGlyphSet();cm=f.getBestCmap();G={}
for ch in "ABCDEFGHIJKLMNOPQRSTUVWXYZÊÇÃÉ0123456789&?!. ":
    if ord(ch) not in cm: print('missing',ch);continue
    p=DecomposingRecordingPen(gs);g=gs[cm[ord(ch)]];g.draw(p);o=[]
    for op,a in p.value:
        if op=='moveTo':o+=['m',*a[0]];st=a[0]
        elif op=='lineTo':o+=['l',*a[0]]
        elif op=='curveTo':o+=['b',*a[2],*a[0],*a[1]]
        elif op=='qCurveTo':
            if a[-1] is None:
                q=list(a[:-1]);s=((q[-1][0]+q[0][0])/2,(q[-1][1]+q[0][1])/2);o+=['m',*s];a=(*q,s)
            for c,e in decomposeQuadraticSegment(a):o+=['q',*e,*c]
        elif op=='closePath':o+=['l',*st] if st else []
    G[ch]={'ha':g.width,'o':' '.join(str(round(v,1)) if not isinstance(v,str) else v for v in o)}
u=f['head'].unitsPerEm
json.dump(dict(glyphs=G,resolution=u,familyName='Anton',ascender=f['hhea'].ascent,descender=f['hhea'].descent,underlineThickness=50,underlinePosition=-100,boundingBox=dict(xMin=0,xMax=u,yMin=-200,yMax=u)),open('anton.json','w'))
print(u,len(G))
