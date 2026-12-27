import json,os
os.makedirs('P',exist_ok=True)
def w(n,preset=None,**p):
    p['name']=n; p.setdefault('detail','low'); p.setdefault('rig','game_lite'); p.setdefault('faceShapes',False)
    d={"kind":"ara-character","version":1,"params":p}
    if preset: d["preset"]=preset
    json.dump(d,open(f'P/{n}.json','w'))
veh=lambda **k:dict(color=k.pop('color','#8a8f96'),accentColor=k.pop('accent','#15171a'),seatColor='#1a1a1c',finish='gloss',variant='classic',**k)
w('rider','The Dispatch Rider',detail='medium',vehicle='motorcycle',vehicleStyle=veh(color='#14b8a6',accent='#101316',body='scooter',deliveryBox=True))
for n,base,b,c,l in [('saloon','sports_car','saloon','#ffffff','none'),('police','sports_car','saloon','#ffffff','police'),('taxi','sports_car','saloon','#ffffff','taxi'),('van','suv','van','#ffffff','none'),('bus','suv','bus','#2f9e5a','none'),('suv','suv',None,'#ffffff','none'),('hatch','car',None,'#ffffff','none')]:
    s=veh(color=c,livery=l)
    if b:s['body']=b
    w('v_'+n,None,vehicle=base,vehicleStyle=s,rig='game_lite',gender=1)
import random
peds=[('p1','The Cool Kid'),('p2','The Party Girl'),('p3','Detective'),('p4','Businesswoman'),('p5','The Gym Instructor'),('p6','The Photographer'),('p7','Teen'),('p8','Elder'),('p9','The Getaway Driver'),('p10','The Gallery Owner')]
for n,p in peds: w(n,p,weapon='none',vehicle='none')
w('r_bike','The Dispatch Rider',detail='medium',vehicle='bicycle',vehicleStyle=veh(color='#14b8a6',accent='#101316'))
w('r_moto','The Dispatch Rider',detail='medium',vehicle='motorcycle',vehicleStyle=dict(veh(color='#14b8a6',accent='#101316'),variant='sport'))
