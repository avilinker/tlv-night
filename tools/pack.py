"""Wrap binary assets as base64 JSON next to the page: pack.py SRC_DIR (keeps SRC files outside public/)."""
import base64,json,os,shutil
P=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');S=os.path.join(P,'assets-src')
for d in ('models','tex'):
    for f in sorted(os.listdir(os.path.join(P,'public',d))):
        if f.endswith(('.bin','.glb','.exr')):
            os.makedirs(os.path.join(S,d),exist_ok=True);shutil.move(os.path.join(P,'public',d,f),os.path.join(S,d,f))
for d in ('models','tex'):
    for f in os.listdir(os.path.join(S,d)): json.dump({'b64':base64.b64encode(open(os.path.join(S,d,f),'rb').read()).decode()},open(os.path.join(P,'public',d,f+'.json'),'w'))
