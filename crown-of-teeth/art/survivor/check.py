import json,numpy as np,base64
j=json.load(open("fighters.json"));buff=base64.b64decode(j["buffers"][0]["uri"].split(',')[-1])
def attr(i):
 a=j['accessors'][i];b=j['bufferViews'][a['bufferView']];return np.frombuffer(buff,dtype={5126:'<f4',5123:'<u2',5125:'<u4'}[a['componentType']],count=a['count']*{'VEC3':3,'VEC2':2,'SCALAR':1,'VEC4':4}[a['type']],offset=b.get('byteOffset',0)+a.get('byteOffset',0)).reshape(a['count'],-1)
p=attr(0);x,y,z=p.T
if __name__=='__main__':
 print([(a['name'],a.get('mesh')) for a in j['nodes'] if 'mesh'in a])
 print(p.shape,p.min(0),p.max(0))
 for h in np.arange(.9,1.9,.05):
  v=p[(np.abs(y-h)<.025)&(np.abs(x)<.23)]
  if v.size:print(round(h,2),v.min(0).round(3),v.max(0).round(3))
 for a in np.arange(.42,.91,.05):
  v=p[(abs(x-a)<.025)]
  if v.size:print(round(a,2),v.min(0).round(3),v.max(0).round(3))
 print('eye',attr(7).mean(0))
