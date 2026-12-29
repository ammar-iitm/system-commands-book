import glob,json,os,re,urllib.parse
L=json.load(open('lectures.json',encoding='utf8'))
for w in L:
    for l in w['lectures']:
        for it in l['items']:
            if it['x']=='cd' and it['t']=='01:35': it['x']='cd -'
            it['x']=re.sub(r'\s+',' ',it['x']).strip()
rd=lambda p:open(p,encoding='utf8').read()
join=lambda pattern:'\n'.join(rd(p) for p in sorted(glob.glob(pattern)))
icon=urllib.parse.quote(open('favicon.svg',encoding='utf8').read().strip(),safe='/:=')
icon_uri='data:image/svg+xml,'+icon
icon_links=f'<link rel="icon" type="image/svg+xml" href="{icon_uri}"><link rel="apple-touch-icon" href="{icon_uri}">'
# the lesson texts are plain HTML files, one per chapter; src/lib/lessons.js reads them in the browser
lessons=json.dumps([open(p,encoding='utf8').read() for p in sorted(glob.glob('src/lessons/*.html'))],ensure_ascii=False).replace('</','<\\/').replace('<!--','<\\!--')
# the question bank: one plain text file for each paper, and notes.txt; src/lib/bank.js reads them in the browser
name=lambda p:os.path.basename(p)[:-4]
papers={name(p):rd(p) for p in sorted(glob.glob('src/bank/*.txt'))}
bank=json.dumps({'notes':papers.pop('notes'),'papers':papers},ensure_ascii=False).replace('</','<\\/').replace('<!--','<\\!--')
# css files and app files go in by name, so 1-base.css comes before 2-frame.css. The app files share one scope.
css=join('src/css/*.css')
app="(function () {\n'use strict';\n"+join('src/app/*.js')+"\n})();"
js=lambda folder,*names:''.join(f'<script>{rd(f"src/{folder}/{n}.js")}</script>' for n in names)
html=f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>System Commands</title>{icon_links}<link rel="manifest" href="manifest.webmanifest"><meta name="theme-color" content="#2c001e">
<style>{css}</style></head><body>
<div class="frame"><aside class="rail" id="rail"><div class="rail-top"><a class="brand" href="#/home">System Commands</a><button type="button" class="ib" id="foldBtn"><i data-i="panel"></i></button></div><button type="button" class="ib" id="closeBtn" aria-label="Close the side column"><i data-i="close"></i></button><button type="button" class="ib" id="miniSearch" aria-label="Find a topic" title="Find a topic"><i data-i="search"></i></button>
<form id="search" role="search"><i data-i="search"></i><input id="q" type="text" placeholder="Find a topic" aria-label="Find a topic" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="false" aria-controls="results"><button type="button" id="qx" aria-label="Clear" hidden><i data-i="close"></i></button><div id="results" role="listbox" aria-label="Results" hidden></div></form>
<div class="railbox" id="railBox"></div><div class="railfoot" id="display"></div><div class="grip" id="grip" role="separator" tabindex="0" aria-orientation="vertical" aria-label="Width of the side column" title="Drag to change the width"></div></aside><div class="shade" id="shade"></div><div class="col"><header class="top"><button type="button" class="ib" id="menuBtn" aria-label="Open the side column"><i data-i="menu"></i></button>
<nav class="path" id="route" aria-label="Where you are"></nav><div class="top-r"><div id="tools"></div><button type="button" class="ib" id="focusBtn" aria-pressed="false" aria-label="Focus" title="Focus: only the page (F)"><i data-i="target"></i></button><button type="button" class="btn ghost" id="installBtn" hidden>Install</button><div class="course" id="course" role="group" aria-label="Course"></div></div></header><main id="main"></main><footer id="credit"></footer><div id="foot"></div></div></div>
<script>window.LECT={json.dumps(L,ensure_ascii=False)};</script>
{js('lib','icons','engine','learn','growth','growth2')}{js('data','content1','content2','content3','content4','weeks')}<script>window.LESSON_SRC={lessons};</script>
{js('lib','lessons')}{js('data','quiz_extra','practice','missions','projects','interview','i18n')}{js('data','labs-cases','labs-course')}<script>window.BANK_SRC={bank};</script>{js('lib','bank')}{js('lib','visuals')}<script>{join('src/pictures/*.js')}</script>{js('lib','labs')}
<script>{app}</script></body></html>'''
# index.html is a copy so the site works when served from a folder (e.g. GitHub Pages)
for name in ('navigating-linux-interactive-book.html','index.html'):
    open(name,'w',encoding='utf8',newline='\n').write(html)
print(len(html))
