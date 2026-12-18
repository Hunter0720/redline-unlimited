"""Import REDLINE downloads into a user-selected Obsidian vault. Python 3, no dependencies."""
import argparse, hashlib, json, pathlib, time, os
p=argparse.ArgumentParser()
p.add_argument('--vault',required=True,type=pathlib.Path)
p.add_argument('--downloads',type=pathlib.Path,default=pathlib.Path.home()/'Downloads')
a=p.parse_args()
if not a.vault.is_dir() or not (a.vault/'.obsidian').is_dir(): p.error('Choose an existing Obsidian vault root')
if not a.downloads.is_dir(): p.error('Downloads folder does not exist')
out=a.vault/'REDLINE'/'Test Reports'
out.mkdir(parents=True,exist_ok=True)
def write(path,data):
    tmp=path.with_suffix(path.suffix+'.tmp')
    tmp.write_bytes(data)
    os.replace(tmp,path)
print('Watching',a.downloads,'->',out,flush=True)
while True:
    for f in a.downloads.glob('redline-complete-test-*.json'):
        try:
            raw=f.read_bytes()
            d=json.loads(raw)
            if d.get('kind')!='complete-driving-report' or d.get('status')!='finished': continue
            if not isinstance(d.get('samples'),list) or d.get('sampleCount')!=len(d['samples']): continue
            key=hashlib.sha256(raw).hexdigest()[:24]
            dest=out/(key+'.json')
            note=out/(key+'.md')
            if dest.exists() and note.exists(): continue
            lines=['# REDLINE driving report','', 'Build: '+str(d.get('build')), 'Exported: '+str(d.get('exportedAt')), 'Samples: '+str(d.get('sampleCount')), '', 'Raw data: [['+dest.name+']]', '', '## Test results','']
            for result in d.get('results',[]):
                lines.append('- '+str(result.get('name','Test'))+': '+('completed' if result.get('completed') else 'incomplete')+'; '+str(result.get('duration'))+' s')
            lines+=['','## Engineering diagnostics','','```json',json.dumps(d.get('engineering'),indent=2),'```']
            write(dest,raw)
            write(note,('\n'.join(lines)+'\n').encode('utf-8'))
            print('Imported',f.name,flush=True)
        except (OSError,ValueError,TypeError,AttributeError) as e:
            print('Waiting or invalid:',f.name,str(e),flush=True)
    time.sleep(5)
