#!/usr/bin/env python3
"""Build the editorial taxonomy, quality scores, pick notes and LQIP colours for FXLab Gallery."""
import json, glob, os, re, math, datetime
from PIL import Image, ImageStat

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUB = os.path.join(ROOT, 'public')
OUT = os.path.join(PUB, 'data', 'gallery')
os.makedirs(OUT, exist_ok=True)

CAT8 = [
    ('3d', '3D & Spatial', '#34d399'),
    ('motion', 'Motion & Video', '#f59e0b'),
    ('audio', 'Audio & Music', '#e879f9'),
    ('games', 'Games & Playable', '#fb7185'),
    ('web', 'Web & UI', '#38bdf8'),
    ('agents', 'Agents & Tools', '#a78bfa'),
    ('dataviz', 'Data & Diagrams', '#818cf8'),
    ('visuals', 'Visual Art & Image', '#22d3ee'),
]
THEMES = ['Nature', 'Architecture', 'Character', 'Product & Brand', 'Editorial & Type',
          'Science & Tech', 'Education', 'Productivity', 'Play & Social', 'Experimental']

TITLE_THEME_RULES = [
    ('Nature', ['nature', 'forest', 'moss', 'ocean', 'water', 'river', 'planet', 'moon', 'snow', 'bird', 'tree', 'flower', 'garden', 'volcano', 'lake', 'canyon', 'cloud', 'rain', 'sea', 'underwater', 'under the sea', 'leaf', 'earth', 'landscape', 'wild', 'fish', 'koi', 'marsh', 'swamp', 'desert']),
    ('Architecture', ['house', 'building', 'architecture', 'station', 'bridge', 'tower', 'city', 'room', 'interior', 'cathedral', 'sagrada', 'baths', 'floor plan', 'pavilion', 'street', 'village', 'castle', 'town', 'island']),
    ('Character', ['character', 'robot', 'mecha', 'creature', 'cat', 'dog', 'boy', 'girl', 'warrior', 'soldier', 'goku', 'dragon', 'monster', 'figure', 'anime', 'avatar', 'pet', 'crowd', 'people', 'person', 'hero', 'gothic', 'phoenix', 'crown']),
    ('Product & Brand', ['product', 'brand', 'packaging', 'poster', 'pricing', 'landing page', 'portfolio', 'sneaker', 'supercar', 'perfume', 'sauce', 'iphone', 'ios app', 'airbnb', 'product page', 'shop', 'store']),
    ('Editorial & Type', ['type', 'typography', 'font', 'editorial', 'poster', 'magazine', 'book', 'text', 'letter', 'calligraphy', 'print', 'page', 'layout', 'ascii', 'poem', 'story', 'zine', 'newspaper']),
    ('Science & Tech', ['science', 'physics', 'simulation', 'data', 'chart', 'map', 'visualization', 'visualisation', 'globe', 'orbit', 'space', 'satellite', 'apollo', 'stock', 'btc', 'weather', 'climate', 'molecule', 'robot', 'pcb', 'circuit', 'encoder', 'renderer', 'shader', 'engine', 'quantum', 'math', 'algorithm']),
    ('Education', ['explain', 'tour', 'guide', 'lesson', 'tutorial', 'learn', 'teach', 'diagram', 'breakdown', 'how to', '101', 'course', 'museum', 'archive', 'history', 'timeline', 'lecture']),
    ('Productivity', ['agent', 'workflow', 'automation', 'mcp', 'dashboard', 'task', 'calendar', 'workspace', 'assistant', 'coding', 'debug', 'cli', 'terminal', 'plugin', 'playbook', 'benchmark', 'sdk']),
    ('Play & Social', ['game', 'gameplay', 'playable', 'puzzle', 'racer', 'racing', 'shooter', 'adventure', 'sprite', 'arcade', 'challenge', 'quiz', 'party', 'multiplayer', 'doodle', 'sumo', 'fighter', 'rpg', 'toy']),
]
CAT_THEME_FALLBACK = {'3d': 'Experimental', 'motion': 'Experimental', 'audio': 'Experimental',
                      'games': 'Play & Social', 'web': 'Product & Brand', 'agents': 'Productivity',
                      'dataviz': 'Science & Tech', 'visuals': 'Experimental'}

def has(text, words):
    return any(w in text for w in words)

def classify_astra(cat, text, tools, stack, shares):
    if cat == '3d': c = '3d'
    elif cat == 'av': c = 'motion'
    elif cat == 'compare': c = 'visuals'
    elif cat == 'games': c = 'games'
    elif cat == 'more': c = 'visuals'
    elif cat == 'visuals': c = 'visuals'
    elif cat == 'agents': c = 'agents'
    elif cat == 'ui': c = 'web'
    elif cat == 'education': c = 'motion'
    elif cat == 'engineering': c = 'agents'
    elif cat == 'official': c = 'motion'
    elif cat == 'dataviz': c = 'dataviz'
    else: c = 'visuals'
    # Only the mixed containers (more / compare) and AV/3D need semantic re-routing;
    # curated category signals stay stable so counts remain balanced.
    if cat in ('3d', 'games', 'ui', 'agents', 'visuals', 'dataviz', 'engineering', 'official', 'education'):
        return c
    audio_sig = ['music', 'song', 'suno', 'soundtrack', 'voiceover', 'audio', 'sound design', 'composer', 'instrument', 'piano', 'guitar', 'melody', 'vocal', 'sound effect']
    game_sig = ['browser game', 'playable', 'gameplay', 'video game', 'racing game', 'fighting game', 'puzzle game', 'roguelike', 'shooter', 'arcade game', 'game from one prompt', 'game built', 'play in the browser']
    dataviz_sig = ['dataviz', 'dashboard', 'data visualization', 'data visualisation', 'scatterplot', 'tactical map', 'infographic', 'knowledge graph', 'timeline comparing', 'issue tracker visualization', 'map of', '3d map', 'globe', 'chart', 'interactive map', 'solar system', 'satellite tracker']
    agent_sig = ['agent', 'mcp', 'workflow', 'automation', 'benchmark', 'esp32', 'sdk', 'playbook', 'tool calling', 'driven through']
    web_sig = ['landing page', 'website', 'microsite', 'web app', 'webapp', 'interface redesign', 'design system', 'component library', 'onboarding flow', 'dark mode toggle', 'portfolio site', 'portfolio', 'pricing page', 'product page']
    three_d_sig = ['blender', 'three.js', 'webgpu', 'webgl', 'glsl', 'unreal', '3d scene', '3d model', '3d house', 'voxel', 'spatial', 'global illumination', '3d render']
    motion_sig = ['film', 'animation', 'motion design', 'video', 'reel', 'trailer', 'short clip', 'timelapse', 'music video']
    if cat == 'av':
        return 'audio' if has(text, audio_sig) else 'motion'
    if has(text, game_sig): return 'games'
    if has(text, dataviz_sig): return 'dataviz'
    if has(text, agent_sig): return 'agents'
    if has(text, web_sig): return 'web'
    if has(text, three_d_sig): return '3d'
    if has(text, motion_sig): return 'motion'
    if cat == 'compare':
        if has(text, audio_sig): return 'audio'
        return 'visuals'
    return c

def classify_curated(uid, col, text, forms, stacks):
    if col == 'web3d': return '3d'
    if col == 'golden-line': return '3d'
    if col == 'facade-crafter': return '3d'
    if col == 'fable': return 'web'
    if col == 'aholo':
        if has(text, ['game', 'playable', 'puzzle', 'play ', 'racing', 'boss', 'sumo', 'flip', 'meshmatch', 'guess']): return 'games'
        if has(text, ['music', 'audio', 'sound']): return 'audio'
        if has(text, ['data', 'map', 'simulation']): return 'dataviz'
        if has(text, ['ui', 'interface', 'app', 'tool', 'platform']): return 'web'
        if has(text, ['animation', 'film', 'video']): return 'motion'
        if has(text, ['art', 'illustration', 'poster', 'visual']): return 'visuals'
        return '3d'
    return 'visuals'

def classify_live(uid, cat):
    if uid in ('looseleaf', 'keyboard'): return 'web'
    if cat == '3d': return '3d'
    if cat == 'ui': return 'web'
    if cat == 'games': return 'games'
    if cat == 'av': return 'motion'
    return 'visuals'

def themes_for(cat8, text, tool_text):
    out = []
    for theme, kws in TITLE_THEME_RULES:
        if has(text, kws) or has(tool_text, kws):
            out.append(theme)
        if len(out) >= 3: break
    if not out: out = [CAT_THEME_FALLBACK[cat8]]
    return out

def lenses_for(kind, old_cat, cat8, forms, stacks_text, text):
    lenses = ['explore']
    if cat8 in ('3d', 'visuals', 'games', 'web', 'motion', 'dataviz') or kind == 'live':
        lenses.append('designer')
    code_sig = kind == 'live' or any(f in forms for f in ['Demo', 'Code']) or has(stacks_text, ['threejs', 'gpu', 'native', 'python', 'engines', 'web', 'code-video', 'webgpu', 'webgl', 'three.js', 'glsl'])
    if code_sig: lenses.append('code')
    builder_sig = kind == 'live' or any(f in forms for f in ['Prompt', 'Recipe', 'Code', 'Demo']) or old_cat in ('agents', 'compare') or has(text, ['prompt', 'workflow', 'one shot', 'mcp', 'agent', 'rebuilt', 'from one'])
    if builder_sig: lenses.append('builder')
    return lenses

def clamp(v, lo, hi): return max(lo, min(hi, v))

def build():
    works = {}
    # live
    ls = open(os.path.join(ROOT, 'src/components/gallery/LiveShowcases.tsx')).read()
    live_re = re.findall(r"id: '([^']+)',\s*label: '([^']+)',[\s\S]*?cat: '([^']+)'", ls)
    live_ids = [x[0] for x in live_re]
    for order, (uid, label, cat) in enumerate(live_re):
        c8 = classify_live(uid, cat)
        themes = themes_for(c8, (uid + ' ' + label + ' ' + {'starfall':'village island day night seasons', 'nebula':'space galaxy','phoenix':'phoenix crown','mecha':'robot mecha','grand-atelier':'piano music room','kage':'shrine kyoto night','abyss':'underwater ocean','ocean':'ocean water','water':'ocean water','snow':'snow winter','building':'building hong kong architecture','ascii-3d':'ascii typography sculpture','keyboard':'keyboard product config'}.get(uid, '')).lower(), '')
        works[f'live:{uid}'] = {'kind':'live','source':'live','cat8':c8,'themes':themes,'lenses':['explore','designer','code'],'oldCat':cat,'rank':order+1,'forms':['Live'],'preview':True,'animated':True}
    # curated
    for fname, col in [('aholo-top50.json','aholo'),('web3d-top20.json','web3d'),('golden-line.json','golden-line'),('fable-76.json','fable'),('facade-crafter.json','facade-crafter'),('openpixel.json','openpixel')]:
        rows = json.load(open(os.path.join(PUB,'data','works',fname)))
        for r in rows:
            key = r['uid']; forms = [l.get('label','') for l in (r.get('links') or [])]
            text = (r.get('title','') + ' ' + r.get('summary','')).lower()
            stacks_text = ' '.join(r.get('tags') or []).lower()
            c8 = (r.get('cat8') or 'visuals') if col == 'openpixel' else classify_curated(key, col, text, forms, stacks_text)
            thumb = r.get('thumb','')
            themes = ['Architecture', 'Experimental'] if col == 'facade-crafter' else themes_for(c8, text, stacks_text)
            lenses = ['explore', 'designer', 'builder', 'code'] if col == 'facade-crafter' else lenses_for('work','',c8,forms,stacks_text,text)
            works[key] = {'kind':'work','source':col,'cat8':c8,'themes':themes,'lenses':lenses,'oldCat':col,'rank':r.get('rank',99),'forms':forms,'preview':bool(thumb),'animated':bool(r.get('preview')),'likes':r.get('likes') or 0,'posted':''}
    # astra
    max_likes = 1; max_rank = 1
    astra_rows = []
    for f in sorted(glob.glob(os.path.join(PUB,'data','astra-works','*.json'))):
        if f.endswith('meta.json'): continue
        astra_rows += json.load(open(f))
    for r in astra_rows:
        key = 'astra:' + r['id']; cat = r['category']; title = (r.get('title') or {}).get('en') or ''
        what = (r.get('what') or {}).get('en') or ''
        text = (title + ' ' + what + ' ' + ' '.join(r.get('tools') or [])).lower()
        stacks = r.get('stack') or []; tools = r.get('tools') or []; shares = r.get('shares') or []
        forms = [s[0].upper()+s[1:] for s in shares if s in ('demo','code','prompt','recipe','notes')]
        c8 = classify_astra(cat, text, tools, stacks, shares)
        thumb = r.get('thumb','')
        works[key] = {
            'kind':'work','source':'astra','cat8':c8,
            'themes':themes_for(c8, text, ' '.join(tools).lower()),
            'lenses':lenses_for('work', cat, c8, forms, ' '.join(stacks).lower(), text),
            'oldCat':cat,'rank':r.get('rank',9999),'forms':forms,'preview':bool(thumb),'animated':False,
            'likes':r.get('likes') or 0,'posted':r.get('posted') or '',
        }
        md = re.match(r'(\d{4})-(\d{2})-(\d{2})', r.get('posted') or '')
        works[key]['_date'] = md.group(0) if md else ''
        max_likes = max(max_likes, r.get('likes') or 0)
        max_rank = max(max_rank, r.get('rank') or 0)

    # Editorial seed picks: 24, balanced across sources / categories / lenses
    PICKS = [
        # Ordered for a balanced weekly 12: sources rotate, categories stay diverse.
        ('facade-crafter', 'A WebGPU procedural storefront studio: sketch massing boxes and watch PBR facades regenerate live.', 'code'),
        ('op-aurora', 'A ribbon of polar light over a snowbound cabin — draw in the sky to steer the aurora.', 'designer'),
        ('op-black-hole', 'An accretion disk, gravitational lensing and drifting starlight in a 240×135 canvas.', 'explore'),
        ('op-kintsugi', 'Golden repair as a tactile ritual: break a bowl, then trace the seams in lacquer.', 'code'),
        ('op-thousand-li', 'A pixel scroll of rivers and mountains after Wang Ximeng — drag to unroll the view.', 'designer'),
        ('op-crown-knight', 'A tiny sword duel with real timing and a crown left on the line — pixel play done right.', 'builder'),
        ('op-rain-instrument', 'Move bottles and bowls under the eaves and the rainfall becomes an instrument.', 'explore'),
        ('op-jellyfish', 'A drifting jellyfish study with soft translucency and effortless motion.', 'designer'),
        ('op-rainbow-bridge', 'The Qingming bridge folded into a living pixel scroll — colour, crowd and current.', 'designer'),
        ('live:starfall', 'A living diorama that switches between day, night and four seasons in real time.', 'designer'),
        ('live:phoenix', 'Seven Chinese phoenix crowns drawn entirely in ASCII — an instant signature piece.', 'designer'),
        ('golden-line', 'A Three.js + WebGPU steam train ride with an art-directed, sepia film look.', 'designer'),
        ('fable-001', 'Suminagashi marbling recreated as a tactile, paper-coloured web toy.', 'designer'),
        ('aholo-16', 'Hinge Hunt turns an object-matching prompt into a polished, readable game loop.', 'designer'),
        ('astra:dimillian-361417', 'Afterlight brings real-time global illumination to a browser tab without a plugin.', 'code'),
        ('live:ascii-3d', 'A rotating ASCII torus knot that shows how far typography can go as a 3D medium.', 'designer'),
        ('fable-048', 'A complete cross-stitch studio in a single HTML file. Useful, charming, and genuinely playable.', 'builder'),
        ('astra:slopwater-underwater-game', 'Slopwater is a complete underwater exploration game built from a single prompt.', 'builder'),
        ('web3d-10', 'OpenGlobus shows what a lightweight planetary browser can feel like at 60fps.', 'code'),
        ('aholo-38', 'Retro Flip: a pixel-art shop simulator with a strong identity and real gameplay.', 'designer'),
        ('web3d-01', 'Instanced octahedral trees — a clean, reproducible Web3D reference with real source.', 'code'),
        ('astra:adrianabelarde-414464', 'Garden House unfolds a floor plan into a walkable 3D home — a clear idea, beautifully executed.', 'builder'),
        ('live:nebula', 'A GPU particle galaxy with a restrained, cinematic interface. A masterclass in atmosphere.', 'designer'),
        ('fable-012', 'Murmuration at dusk — a minimal HTML study with remarkable compositional restraint.', 'designer'),
        ('astra:sutro-baths-blender-6-3', 'The Sutro Baths rebuilt in Blender: strong art direction and surprising historical detail.', 'designer'),
        ('live:mecha', 'An exploded-view mecha breakdown with clean controls and zero visual noise.', 'code'),
        ('astra:jaytel-738907', 'The Airbnb iOS app rebuilt in one shot — a credible product-design benchmark.', 'designer'),
        ('live:grand-atelier', 'A playable grand piano with real acoustics and a hand-built 3D room. Rare craft.', 'designer'),
        ('astra:arm-assembly-64k-demo', 'A 64 KiB ARM assembly demo. A reminder that constraints can produce the best craft.', 'code'),
        ('live:kage', 'Kyoto at night through a quiet interactive shrine scene — mood first, tech second.', 'designer'),
        ('astra:josegarciaor-322548', 'Detecting motion from Wi-Fi signals with ESP32 — a genuine “wait, that works?” moment.', 'builder'),
        ('live:abyss', 'A descent from sunlight to the deep sea in one continuous WebGL scene.', 'designer'),
        ('astra:muratcan-815676', 'The Apollo 11 archive as a 3D information space: data made spatial and explorable.', 'builder'),
        ('live:building', 'A procedural Hong Kong building generator with live architectural controls.', 'code'),
        ('live:ocean', 'A browser ocean tuned with FFT waves and cinematic camera presets.', 'code'),
        ('live:keyboard', 'A product configurator that feels like a shipped DTC store, not a demo.', 'designer'),
    ]
    pick_map = {k: {'order': i, 'note': n, 'lens': l} for i, (k, n, l) in enumerate(PICKS) if k in works}
    # score + editorial metadata
    for key, w in works.items():
        if key not in pick_map and not w.get('preview'):
            pass
        q = 0.0
        q += 28 if w.get('animated') else (22 if w.get('preview') else 0)
        # richness
        rich = min(1.0, len(set(w.get('forms') or [])) / 4.0)
        q += 16 * rich
        # rank signal: top of each source matters
        if w['kind'] == 'live': rank_sig = 1.0 - min(w['rank'], 40) / 80.0
        elif w['source'] == 'astra': rank_sig = max(0.0, 1.0 - math.log10(max(w['rank'],1)) / 4.5)
        else: rank_sig = max(0.0, 1.0 - min(w['rank'], 60) / 120.0)
        q += 22 * clamp(rank_sig, 0, 1)
        likes = max(0, w.get('likes') or 0)
        q += 16 * clamp(math.log10(likes + 1) / math.log10(max_likes + 1), 0, 1) if likes else 0
        # freshness (relative to 2026-12-13 Astra window)
        if w.get('_date') and w['_date'] >= '2026-12-10': q += 8
        elif w.get('_date'): q += 3
        # editorial boost
        if key in pick_map: q = max(q, 88) + (24 - pick_map[key]['order']) * 0.2
        # annotated curation bonus for collections with editor picks
        if w['source'] in ('fable', 'aholo', 'web3d', 'golden-line', 'openpixel'): q += 4
        w['score'] = round(clamp(q, 0, 100), 1)
        if key in pick_map:
            w['editorPick'] = True; w['editorNote'] = pick_map[key]['note']; w['pickLens'] = pick_map[key]['lens']; w['pickWeek'] = '2026-W51'
        w.pop('_date', None)

    # taxonomy.json
    TAX = {
        'generatedAt': datetime.datetime.utcnow().isoformat() + 'Z',
        'categories': [{'id': a, 'label': b, 'color': c} for a, b, c in CAT8],
        'themes': THEMES,
        'lenses': [
            {'id': 'explore', 'label': 'Explore', 'sub': 'Trending picks across every medium'},
            {'id': 'designer', 'label': 'Design', 'sub': 'Visual craft, motion and interaction'},
            {'id': 'builder', 'label': 'Build', 'sub': 'Prompts, recipes and reproducible ideas'},
            {'id': 'code', 'label': 'Code', 'sub': 'Runnable demos, Web3D and source'},
        ],
        'works': works,
    }
    json.dump(TAX, open(os.path.join(OUT, 'taxonomy.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
    # editorial.json
    picks = [{'key': k, 'note': pick_map[k]['note'], 'lens': pick_map[k]['lens'], 'week': '2026-W51'} for k in sorted(pick_map, key=lambda k: pick_map[k]['order'])]
    json.dump({'generatedAt': datetime.datetime.utcnow().isoformat() + 'Z', 'week': '2026-W51', 'picks': picks}, open(os.path.join(OUT,'editorial.json'),'w'), ensure_ascii=False, indent=1)
    # colours for LQIP
    colors = {}
    for f in glob.glob(os.path.join(PUB,'thumbs','**','*'), recursive=True):
        if not f.lower().endswith(('.webp','.jpg','.png')): continue
        rel = 'thumbs/' + os.path.relpath(f, os.path.join(PUB,'thumbs')).replace(os.sep, '/')
        try:
            im = Image.open(f).convert('RGB').resize((1,1), Image.BOX)
            r,g,b = im.getpixel((0,0)); colors[rel] = '#%02x%02x%02x' % (r,g,b)
        except Exception: pass
    json.dump(colors, open(os.path.join(OUT,'colors.json'),'w'), separators=(',',':'))
    # report
    from collections import Counter
    print('works', len(works), 'picks', len(picks), 'colors', len(colors))
    print('cat8', Counter(w['cat8'] for w in works.values()).most_common())
    print('lenses', Counter(l for w in works.values() for l in w['lenses']).most_common())
    print('themes', Counter(t for w in works.values() for t in w['themes']).most_common())
    print('missing preview', sum(1 for w in works.values() if not w.get('preview')))
    print('score>=80', sum(1 for w in works.values() if w['score']>=80))

if __name__ == '__main__':
    build()
