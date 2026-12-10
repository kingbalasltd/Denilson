import json,os
A=json.load(open('assets.json'))
h=open('app.html').read().replace('/*ASSETS*/','const IMG='+json.dumps(A)+';')
os.makedirs('dist',exist_ok=True)
open('dist/index.html','w').write(h)
fundir=h[h.index('function fundir('):h.index('function mudou(')]
w=open('worker.src.js').read().replace('/*FUNDIR*/',fundir).replace('/*HTML*/',json.dumps(h))
open('dist/worker.mjs','w').write(w)
print(len(h)//1024,'KB html', len(w)//1024,'KB worker')
