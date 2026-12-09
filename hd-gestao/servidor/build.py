# Gera dist/worker.mjs (worker.js com o esquema embutido). Uso: python3 build.py
import os
d = os.path.dirname(os.path.abspath(__file__))
w = open(os.path.join(d, 'worker.js')).read().replace('__ESQUEMA__', open(os.path.join(d, 'schema.sql')).read().replace('`', ''))
os.makedirs(os.path.join(d, 'dist'), exist_ok=True)
open(os.path.join(d, 'dist', 'worker.mjs'), 'w').write(w)
print('dist/worker.mjs', len(w))
