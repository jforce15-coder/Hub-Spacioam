# Apps Script junta todos los archivos en un solo espacio: un nombre declarado dos veces (const/let/var/función)
# tumba el script o deja que un archivo pise al otro. Lo corren la revisión del PR y «Publicar Apps Script».
import re, glob, collections, sys
d = collections.defaultdict(list)
for f in sorted(glob.glob((sys.argv[1] if len(sys.argv) > 1 else 'apps-script') + '/*.js')):
    for i, l in enumerate(open(f, encoding='utf-8')):
        m = re.match(r'(?:function\s+([A-Za-z_$][\w$]*)|(?:var|let|const)\s+([A-Za-z_$][\w$]*))', l)
        if m: d[m.group(1) or m.group(2)].append(f + ':' + str(i + 1))
dup = {k: v for k, v in d.items() if len(v) > 1}
if dup:
    for k, v in dup.items(): print('::error::Nombre declarado dos veces: ' + k + ' → ' + ', '.join(v))
    sys.exit(1)
print('Sin nombres duplicados.')
