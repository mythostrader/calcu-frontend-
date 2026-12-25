# Run from the project folder: python3 scripts/build-dark-css.py
import os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src'))
# Builds dark.css: the screens are written for a light page, so dark mode swaps their colours.
import re,glob
src=''.join(open(f).read() for f in glob.glob('**/*.ts*',recursive=True)+glob.glob('**/*.jsx',recursive=True))
D=':root[data-theme="dark"]'
slate={50:'#16213a',100:'#1b2842',200:'#263750',300:'#334766',400:'#7486a3',500:'#93a3bd',600:'#a8b6cc',700:'#c4cfe0',800:'#dde5f2',900:'#f1f5ff',950:'#f8faff'}
hues={'blue':('#93c5fd','#122447','#1a3263','#27457f'),'indigo':('#a5b4fc','#1d1f47','#282b61','#373b82'),
'sky':('#7dd3fc','#0b2a40','#0f3a58','#155075'),'cyan':('#67e8f9','#082c35','#0c3d49','#115463'),
'emerald':('#6ee7b7','#0a2b22','#0e3b2e','#14533f'),'teal':('#5eead4','#0a2b2a','#0e3b39','#14524e'),
'green':('#86efac','#0c2b17','#113b20','#18522d'),'lime':('#bef264','#1b2a0a','#263a0e','#365214'),
'amber':('#fcd34d','#302208','#43300b','#5f4410'),'yellow':('#fde047','#2e2608','#40350b','#5b4b10'),
'orange':('#fdba74','#33190a','#48230d','#662f12'),'red':('#fca5a5','#35141a','#4a1b23','#682631'),
'rose':('#fda4af','#35121f','#4a182b','#68213c'),'violet':('#c4b5fd','#231a47','#312461','#443282'),
'purple':('#d8b4fe','#291747','#392061','#4f2c82'),'fuchsia':('#f0abfc','#321440','#451c58','#602779'),
'pink':('#f9a8d4','#361229','#4b1939','#692350')}
remap={'--color-white':'#111a2e'}
remap.update({f'--color-slate-{k}':v for k,v in slate.items()})
for h,(_,a,b,c) in hues.items():
    remap.update({f'--color-{h}-50':a,f'--color-{h}-100':b,f'--color-{h}-200':c})

def lum(h):
    h=h[1:]
    if len(h)==3: h=''.join(x*2 for x in h)
    r,g,b=(int(h[i:i+2],16)/255 for i in (0,2,4))
    return .2126*r+.7152*g+.0722*b
esc=lambda c: re.sub(r'([\[\]#/:.%])',r'\\\1',c)
classes=sorted(set(re.findall(r'(?<![\w:-])((?:bg|text|border)-\[#[0-9a-fA-F]{3,6}\](?:/\d+)?)',src)))
rules={}; darkbg=['.bg-slate-900\\/95','.bg-slate-800','.bg-slate-900','.bg-slate-950','.keep-colors','.light-pages']
for c in classes:
    kind=c.split('-')[0]; hexv=re.search(r'#[0-9a-fA-F]+',c).group(); l=lum(hexv)
    op=c.split(']/')[1] if ']/' in c else None
    out=None
    if kind=='bg':
        if l>.75: out='background-color:'+('#111a2e' if l>.985 else '#0b1220' if l>.93 else '#1b2c4b')
        elif l<.2 and not op: darkbg.append('.'+esc(c))
    elif kind=='text' and l<.2: out='color:#e2e8f5'
    elif kind=='text' and l<.5 and hexv.lower() in ('#718198','#64748b','#5c6b84'): out='color:#93a3bd'
    elif kind=='border' and l>.7: out='border-color:#263750'
    if out: rules.setdefault(out,[]).append('.'+esc(c))

css=['/* Generated: dark mode for screens that were designed light. Screen only, so printing and PDFs stay white. */','@media screen {']
# Remember the real colours, for areas that are already dark.
css.append('  :root {'+' '.join(f'--orig-{k[8:]}: var({k});' for k in remap)+'}')
css.append(f'  {D} {{ color-scheme: dark; }}')
css.append(f'  {D} body {{ background-color:#0b1220; '+' '.join(f'{k}: {v};' for k,v in remap.items())+' }')
# Full-page wrappers also carry a dark class but hold the light screens, so they are not "dark areas".
css.append(f'  {D} div.min-h-screen.bg-slate-950 {{ background-color:#0b1220; color:#dde5f2; }}')
css.append(f'  {D} :is({", ".join(darkbg)}):not(div.min-h-screen) {{ '+' '.join(f'{k}: var(--orig-{k[8:]});' for k in remap)+' }')
# White text is always meant to stay white.
css.append(f'  {D} .text-white, {D} [class*="hover:text-white"]:hover {{ color:#fff; }}')
for h,(pale,*_) in hues.items():
    css.append(f'  {D} :is('+', '.join(f'.text-{h}-{n}' for n in (600,700,800,900,950))+f') {{ color:{pale}; }}')
    css.append(f'  {D} :is('+', '.join(f'.hover\\:text-{h}-{n}:hover' for n in (600,700,800,900))+f') {{ color:{pale}; }}')
for decl,sel in rules.items():
    css.append(f'  {D} :is({", ".join(sel)}) {{ {decl}; }}')
    hov=[ '.hover\\:'+s[1:]+':hover' for s in sel]
    css.append(f'  {D} :is({", ".join(hov)}) {{ {decl}; }}')
# The CRM has its own stylesheet (a light theme), so its light colours are swapped rule by rule.
COL=re.compile(r'#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b|rgba?\([^)]*\)|\bwhite\b')
def parse(c):
    if c=='white': return 1,1
    if c[0]=='#': return lum(c),1
    n=[float(x) for x in re.findall(r'[\d.]+',c)]
    return (.2126*n[0]+.7152*n[1]+.0722*n[2])/255, n[3] if len(n)>3 else 1
def swap(prop,val):
    cols=[parse(c) for c in COL.findall(val)]
    cols=[l for l,a in cols if a>.5]
    if not cols: return None
    l=sum(cols)/len(cols)
    if prop.startswith('background') and l>.75: return 'background: '+('#111a2e' if l>.985 else '#16213a')
    if prop=='color' and l<.5: return 'color: '+('#e2e8f5' if l<.25 else '#93a3bd')
    if prop.startswith('border') and l>.7: return 'border-color: #263750'
css.append(f'  {D} .crm-pro-root {{ --bg-main:#0b1220; --bg-card:#111a2e; --bg-card-hover:#16213a; --text-main:#e2e8f5; --text-muted:#93a3bd; --border:#263750; --border-focus:#334766; background:#0b1220; color:#e2e8f5; }}')
z=re.sub(r'/\*.*?\*/','',open('crm/zoho-theme.css').read(),flags=re.S)
z=re.sub(r'@(media|keyframes)[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}','',z)
for sel,body in re.findall(r'([^{}]+)\{([^{}]*)\}',z):
    out=[]
    for d in body.split(';'):
        if ':' not in d: continue
        prop,val=(x.strip() for x in d.split(':',1))
        if prop in ('background','background-color','background-image','color','border','border-color','border-top','border-bottom','border-left','border-right'):
            r=swap(prop,val)
            if r: out.append(r+(' !important' if '!important' in val else ''))
    if out:
        css.append('  '+', '.join(f'{D} {x.strip()}' for x in sel.split(',') if x.strip())+' { '+'; '.join(out)+'; }')
# Colours written straight into the CRM's markup. The browser stores them as rgb(), which is what we match.
jsx=''.join(open(f).read() for f in glob.glob('crm/**/*.jsx',recursive=True))
def rgb(h):
    h=h[1:]
    if len(h)==3: h=''.join(x*2 for x in h)
    return 'rgb(%d, %d, %d)'%tuple(int(h[i:i+2],16) for i in (0,2,4))
groups={}
for h in sorted({x.lower() for x in re.findall(r'#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b',jsx)}):
    l=lum(h); c=rgb(h)
    if l>.85:
        d='background: '+('#111a2e' if l>.985 else '#16213a')
        groups.setdefault(d,[]).extend([f'[style*="background: {c}"]',f'[style*="background-color: {c}"]'])
    if l>.75: groups.setdefault('border-color: #263750',[]).append(f'[style*="solid {c}"]')
    if l<.35:
        d='color: '+('#e2e8f5' if l<.2 else '#a9b8d0')
        groups.setdefault(d,[]).extend([f'[style^="color: {c}"]',f'[style*="; color: {c}"]'])
for d,sel in groups.items():
    css.append(f'  {D} .crm-pro-root :is({", ".join(sel)}) {{ {d} !important; }}')
css.append('}')
open('dark.css','w').write('\n'.join(css)+'\n')
print(len(classes),'custom colour classes;',len(darkbg),'dark areas kept')
