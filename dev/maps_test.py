# Makes small made-up city maps in the real format (PMTiles, the layer names of Protomaps) for the phone tests:  python3 maps_test.py <folder>
import sys, os, math, gzip, json
import mapbox_vector_tile as mvt
from shapely.geometry import LineString, Polygon, Point, box
from shapely.affinity import affine_transform
from shapely.strtree import STRtree
from pmtiles.writer import Writer
from pmtiles.tile import zxy_to_tileid, TileType, Compression
out=sys.argv[1]; os.makedirs(out,exist_ok=True)
CITY={'tokyo':[139.70,35.62,139.82,35.72],'kyoto':[135.74,34.98,135.79,35.03]}
def feats(b,far):
    w,s,e,n=b; F=[]; A=lambda l,g,**p: F.append((l,g,p))
    A('earth',box(w,s,e,n),kind='earth'); cx,cy=(w+e)/2,(s+n)/2
    A('water',Polygon([(e-.02,s),(e,s),(e,n),(e-.01,n),(e-.015,cy)]),kind='ocean'); A('water',Point(e-.006,cy),kind='bay',name='試験湾',**{'name:en':'Test Bay'})
    A('landuse',Polygon([(cx-.01,cy),(cx,cy+.004),(cx+.004,cy+.012),(cx-.008,cy+.011)]),kind='park')
    A('roads',LineString([(w,s),(cx,cy+.002),(e,n-.01)]),kind='highway',name='試験高速',**{'name:en':'Test Expressway'})
    A('roads',LineString([(w,n-.02),(cx,cy-.006),(e,s+.03)]),kind='rail')
    A('places',Point(cx,cy),kind='locality',name='試験市',min_zoom=4,**{'name:en':'Testville'})
    if far: return F
    d=.0016; i=0; x=w
    while x<e: A('roads',LineString([(x,s),(x,n)]),kind='major_road' if i%8==0 else 'minor_road',name='通り%d'%i,**{'name:en':'Street %d'%i}); x+=d; i+=1
    y=s; i=0
    while y<n: A('roads',LineString([(w,y),(e,y)]),kind='major_road' if i%7==0 else 'minor_road'); y+=d; i+=1
    for i,(a,c) in enumerate([(.3,.3),(.5,.45),(.65,.7),(.25,.75)]): A('pois',Point(w+(e-w)*a,s+(n-s)*c),kind='station',min_zoom=12,name='試験駅%d'%i,**{'name:en':'Test Station %d'%i})
    A('pois',Point(cx,cy+.006),kind='park',min_zoom=13,name='試験公園',**{'name:en':'Test Park'})
    x=w+.0003
    while x<e-.02:
        y=s+.0003
        while y<n: A('buildings',box(x,y,x+.0008,y+.0009),kind='building'); y+=d*2
        x+=d*2
    return F
def make(name,b,zs,far):
    F=feats(b,far); T=STRtree([f[1] for f in F]); tiles={}
    for z in zs:
        N=2**z; X=lambda lo: int((lo+180)/360*N); Y=lambda la: int((1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*N)
        for x in range(X(b[0]),X(b[2])+1):
            for y in range(Y(b[3]),Y(b[1])+1):
                L=lambda t: math.degrees(math.atan(math.sinh(math.pi*(1-2*t/N)))); w,e,n,s=x/N*360-180,(x+1)/N*360-180,L(y),L(y+1)
                px,py=(e-w)*.05,(n-s)*.05; q=box(w-px,s-py,e+px,n+py); layers={}
                for k in T.query(q):
                    l,g,p=F[k]; g=g.intersection(q)
                    if g.is_empty or (l=='buildings' and z<14) or (p.get('kind')=='minor_road' and z<12): continue
                    layers.setdefault(l,[]).append({'geometry':affine_transform(g,[4096/(e-w),0,0,4096/(n-s),-w*4096/(e-w),-s*4096/(n-s)]),'properties':p})
                if layers: tiles[zxy_to_tileid(z,x,y)]=gzip.compress(mvt.encode([{'name':k,'features':v} for k,v in layers.items()]))
    f=open(f'{out}/{name}.pmtiles','wb'); W=Writer(f)
    for i in sorted(tiles): W.write_tile(i,tiles[i])
    E7=lambda v:int(v*1e7)
    W.finalize({'tile_type':TileType.MVT,'tile_compression':Compression.GZIP,'min_zoom':min(zs),'max_zoom':max(zs),'min_lon_e7':E7(b[0]),'min_lat_e7':E7(b[1]),'max_lon_e7':E7(b[2]),'max_lat_e7':E7(b[3]),'center_zoom':max(zs),'center_lon_e7':E7(b[0]),'center_lat_e7':E7(b[1])},{})
    f.close(); return {'id':name,'size':os.path.getsize(f'{out}/{name}.pmtiles'),'z':max(zs)}
c=[make('base',[135,34,141,37],range(0,10),True)]+[make(k,b,range(0,16),False) for k,b in CITY.items()]
json.dump({'date':'20270101','cities':c},open(out+'/index.json','w')); print(c)
