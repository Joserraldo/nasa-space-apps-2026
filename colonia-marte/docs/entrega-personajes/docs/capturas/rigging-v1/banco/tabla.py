import json,sys
for f in json.load(open(sys.argv[1]))['filas']:
    print(f['n']); [print(f"   {m:13s} estira p95 {v['p95']} p99 {v['p99']} max {v['max']} encoge {v['p1']} |", ' '.join(f"{z} {a:+d}/{b:+d}" for z,(a,b) in v['zonas'].items())) for m,v in f.items() if m!='n']
