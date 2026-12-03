import json, re, base64, sys, os, urllib.parse
B = os.path.dirname(os.path.abspath(__file__))
S = os.path.dirname(B)
p = json.load(open(f'{B}/parts.json'))
OUT = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else f'{S}/out/prototype-v3.html'

BG = {'#FFFFFF': 'var(--base)', '#FFF': 'var(--base)', '#F4F5F6': 'var(--tint)', '#EAEBED': 'var(--border)',
      '#E6F4F6': 'var(--brand-tint)', '#F4F5F699': 'var(--glass)', '#F4F5F600': 'var(--canvas0)'}
FG = {'#070707': 'var(--ink)', '#0D0D0D': 'var(--ink)', '#5D5E63': 'var(--soft)', '#929297': 'var(--light)',
      '#31858C': 'var(--brand-ink)'}
BD = {'#EAEBED': 'var(--border)'}

def fix_decl(d):
    if ':' not in d: return d
    k, v = d.split(':', 1)
    kk = k.strip().lower()
    def sub(mp):
        return re.sub(r'#[0-9A-Fa-f]{3,8}\b', lambda m: mp.get(m.group(0).upper(), m.group(0)), v)
    if kk in ('background', 'background-color'): return k + ':' + sub(BG)
    if kk == 'color': return k + ':' + sub(FG)
    if kk.startswith('border') or kk.startswith('outline'): return k + ':' + sub(BD)
    return d

def fix_style(s):
    # keep data: URIs intact (they contain ';')
    parts = re.split(r';(?![^()]*\))', s)
    return ';'.join(fix_decl(x) for x in parts)

def theme(html):
    html = re.sub(r'style="([^"]*)"', lambda m: 'style="' + fix_style(m.group(1)) + '"', html)
    html = re.sub(r"style='([^']*)'", lambda m: "style='" + fix_style(m.group(1)) + "'", html)
    return html

# ---- HOME ----
h = p['HOME'].strip()
h = re.sub(r'^<section[^>]*>', '', h); h = re.sub(r'</section>\s*$', '', h)
# Блок «Анализы на НаПоправку» убран с главной: вход в витрину через плитку «Сдача анализов»
i = h.find('Анализы на НаПоправку')
start = h.rfind('<div style="align-items:start;align-self:stretch;background-color:#FFFFFF;border-radius:16px', 0, i)
depth = 0; end = None
for m in re.finditer(r'<(/?)div\b[^>]*>', h[start:]):
    depth += -1 if m.group(1) else 1
    if depth == 0: end = start + m.end(); break
card = h[start:end]
# иллюстрации категорий из этого блока (прозрачные webp 300×300) переиспользуем на странице «Анализы»
CATIMG = {}
_lbl = {'vitamins': 'Витамины', 'biochemistry': 'Био', 'hormones': 'Гормоны', 'hematology': 'Гемато',
        'infections': 'Инфекции', 'allergy': 'Аллерго', 'tumor_markers': 'Онкомаркеры', 'general': 'Общеклини'}
_pos = []
for m in re.finditer(r'data:image/webp;base64,[A-Za-z0-9+/=]+', card):
    pre = card[:m.start()]; pre = re.sub(r'<[^>]+>', ' ', pre[:pre.rfind('<')]); pre = ' '.join(pre.replace('\u00ad', '').split())
    _pos.append((pre, m.group(0)))
for pre, uri in _pos:
    last = pre.split()[-1]
    for cid, lb in _lbl.items():
        if lb in last: CATIMG.setdefault(cid, []).append(uri)
h = h[:start] + h[end:]
DH = 220 + 8  # высота карточки + gap
h = h.replace('height:1290px', f'height:{1290-DH+14}px', 1).replace('height:1258px', f'height:{1258-DH+14}px', 1)  # +14: точки карусели
h = h.replace('<div style="background-color:#F4F5F6;', '<div class="homefix" style="background-color:#F4F5F6;', 1)
_i = h.find('Сдача<br>анализов'); _k = h.rfind('data-act="search"', 0, _i)
h = h[:_k] + 'data-act="allan" role="button" tabindex="0" aria-label="Сдача анализов"' + h[_k+len('data-act="search"'):]
# Figma 439:109476: «Сдача анализов» открывает второй ряд плиток и помечена «новое»
_i = h.find('Сдача<br>анализов')
_ts = h.rfind('<div style="align-items:start;background-color:#F4F5F6;border-radius:12px', 0, _i)
_d = 0
for _m in re.finditer(r'<(/?)div\b[^>]*>', h[_ts:]):
    _d += -1 if _m.group(1) else 1
    if _d == 0: _te = _ts + _m.end(); break
tile = h[_ts:_te]
tile = tile.replace('<div style="align-items:start;', '<div class="newt" style="align-items:start;', 1)
tile = tile[:-len('</div>')] + '<span class="newb">новое</span></div>'
h = h[:_ts] + h[_te:]
_row2 = '<div style="align-items:center;box-sizing:border-box;display:flex;gap:8px">'
_r = h.find(_row2, _ts)
assert _r > 0
h = h[:_r + len(_row2)] + tile + h[_r + len(_row2):]
# Figma 439:109476: в «Записи в клиники» 6 плиток — лишние 4 убираем
for _lb in ['Справки,<br>больничные', '>Психологи<', 'Онлайн-<br>консультации', 'Вызов <br>врача']:
    _i = h.find(_lb); assert _i > 0, _lb
    _ts = h.rfind('<div style="align-items:start;background-color:#F4F5F6;border-radius:12px', 0, _i)
    _d = 0
    for _m in re.finditer(r'<(/?)div\b[^>]*>', h[_ts:]):
        _d += -1 if _m.group(1) else 1
        if _d == 0: _te = _ts + _m.end(); break
    assert _te > _i, _lb
    h = h[:_ts] + h[_te:]
# Figma 439:109476: под «Рекомендациями» индикатор страниц карусели (3 точки, активная оранжевая)
_i = h.find('>Рекомендации<'); assert _i > 0
_rs = list(re.finditer(r'<div style="[^"]*background-color:#FFFFFF[^"]*"', h[:_i]))[-1].start()
_d = 0
for _m in re.finditer(r'<(/?)div\b[^>]*>', h[_rs:]):
    _d += -1 if _m.group(1) else 1
    if _d == 0: _re = _rs + _m.start(); break
# точки карусели уже есть в разметке из Figma (svg), второй ряд не добавляем
# бейдж «онлайн» у «Консилиума врачей» поверх картинки
h = h.replace('right:0.25px;top:-2px"', 'right:0.25px;top:-2px;z-index:3"', 1)
h = theme(h)


# ---- карточки лаб в детальке (Figma 439:111091): «Забор до …» → БШ часов, «Записаться на 1 анализ»
CLOCK = '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" style="flex-shrink:0" aria-hidden="true"><path d="M9.99951 1.66602C14.6018 1.66602 18.3323 5.3968 18.3325 9.99902C18.3325 14.6014 14.6019 18.332 9.99951 18.332C5.39729 18.3319 1.6665 14.6013 1.6665 9.99902C1.66668 5.39691 5.3974 1.66619 9.99951 1.66602ZM9.99951 3.33203C6.31787 3.33221 3.3327 6.31738 3.33252 9.99902C3.33252 13.6808 6.31776 16.6658 9.99951 16.666C13.6814 16.666 16.6665 13.6809 16.6665 9.99902C16.6663 6.31727 13.6813 3.33203 9.99951 3.33203ZM9.99951 5.83301C10.4597 5.83301 10.8325 6.20578 10.8325 6.66602V9.6543L13.0884 11.9102C13.4138 12.2356 13.4138 12.7634 13.0884 13.0889C12.763 13.4137 12.2359 13.4138 11.9106 13.0889L9.41064 10.5889C9.25447 10.4326 9.1665 10.22 9.1665 9.99902V6.66602C9.1665 6.20589 9.53942 5.83318 9.99951 5.83301Z" fill="#929297"/></svg>'  # Figma 24/Outlined/Clock
CHR = '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" style="flex-shrink:0" aria-hidden="true"><path d="M8.3335 14.166L12.5002 9.99935L8.3335 5.83268" stroke-width="1.67" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/></svg>'  # Figma Chevron 20
WHERE = re.sub(r"(<div style='[^']*' class=\"cp\")", lambda m: f'<button class="lhrs" type="button" data-act="hours"><span class="ci">{CLOCK}</span><b class="hz">Забор до 19:30</b>{CHR}</button>' + m.group(1), p['WHERE'])
assert WHERE.count('class="lhrs"') == 10, WHERE.count('class="lhrs"')
WHERE = WHERE.replace('Записаться сейчас', 'Записаться на 1 анализ')
# данные филиалов из карточек — для выбора филиала с детальки (ТЗ 2.6)
WLABS = []
for chunk, base in zip(WHERE.split('class="cp" data-base=')[:-1], re.findall(r'class="cp" data-base="(\d+)"', WHERE)):
    txt = re.findall(r'>([^<>]{2,})<', chunk)
    ai = max(i for i, t in enumerate(txt) if t.startswith('г. Санкт-Петербург'))
    mt = re.findall(r'background-color:(#[0-9A-Fa-f]{6});border-radius:100px[^>]*></div></div><div[^>]*>([^<]+), (\d+ м)<', chunk)
    c, st, d = mt[0]
    nm = txt[ai - 1]
    br = 'inv' if nm.startswith('Invitro') else 'kdl' if nm.startswith('KDL') else 'gem' if nm.startswith('Гемотест') else 'rem'
    WLABS.append({'base': int(base), 'n': nm, 'a': txt[ai], 'metro': st, 'mc': c, 'md': d, 'brand': br})
_i = [0]
def _wk(m):
    _i[0] += 1
    return m.group(0) + f' data-wk="{_i[0] - 1}"'
WHERE = re.sub(r'data-clinic-add=""', _wk, WHERE)
assert _i[0] == len(WLABS) == 10, (_i[0], len(WLABS))
# чипсы-фильтры «Где сдать» переключаются как на карте (Figma 518:32466)
WHERE, _n = re.subn(r'(<div style="align-items:center;background-color:#FFFFFF;border-radius:16px;[^"]*outline:1px solid #EAEBED;[^"]*") data-act="soon"', r'\1 class="wfc" data-act="wf" role="button" aria-pressed="false"', WHERE)
assert _n >= 2, _n
# чипсы «Где сдать» как в макете 439:111092: сортировка иконкой, «Оплата баллами», «Район или метро»
def _elem(h, start):
    depth, i = 0, start
    while True:
        o, c = h.find('<div', i), h.find('</div>', i)
        if o != -1 and o < c: depth += 1; i = o + 4
        else:
            depth -= 1; i = c + 6
            if depth == 0: return h[start:i]
_pos = [m.start() for m in re.finditer(r'<div style="[^"]*" class="wfc"', WHERE)][:3]
_ch = [_elem(WHERE, s) for s in _pos]
assert 'Популярные' in _ch[0] and 'Район' in _ch[1] and 'Оплата' in _ch[2], [re.findall(r'>([^<>]{2,})<', c) for c in _ch]
_sort = re.sub(r"<div style='[^']*'>Популярные</div>", '', _ch[0]).replace('class="wfc" data-act="wf" role="button" aria-pressed="false"', 'data-act="sort" role="button" aria-label="Сортировка"')
WHERE = WHERE[:_pos[0]] + _sort + _ch[2] + _ch[1] + WHERE[_pos[2] + len(_ch[2]):]


# ---- таббар: вкладки кликабельные, активная подсвечивается (Главная / Мои записи)
TB = p['TABBAR']
_row = TB.find('" data-act="soon"><div style="box-sizing:border-box;flex-shrink:0;height:54px;position:relative;width:72px">')
assert _row > 0
TB = TB[:_row] + '" class="tbrow">' + TB[_row + len('" data-act="soon">'):]
TB = TB.replace('<div style="background-color:#EDEDED;border-radius:100px;bottom:0px;box-sizing:border-box;left:0px;position:absolute;right:0px;top:0px"></div>', '', 1)
TB = TB.replace('#F3AA00', '#070707')
_rs = TB.find('class="tbrow">') + len('class="tbrow">')
_tabs, _i = [], _rs
for _k in range(5):
    _e = _elem(TB, _i); _tabs.append(_e); _i += len(_e)
_keys = [('home', 'Главная'), ('orders', 'Мои записи'), ('tm', 'Онлайн-консультации'), ('tracker', 'Трекер здоровья'), ('profile', 'Профиль')]
_new = ''.join(e.replace('<div ', f'<div class="tbi" data-tab="{k}" role="button" tabindex="0" aria-label="{n}" ', 1).replace('>', '><i class="tbon"></i>', 1) for e, (k, n) in zip(_tabs, _keys))
TB = TB[:_rs] + _new + TB[_i:]
p['TABBAR'] = TB

# ---- «Где сдать»: шапка карточки открывает детальку клиники, «Записаться на 1 анализ» работает (ТЗ 2.6)
_cards = list(re.finditer(r'(border-radius:32px;box-sizing:border-box;display:flex;flex-direction:column;gap:16px;outline:1px solid #EAEBED;outline-offset:-1px;overflow:clip;padding:24px;width:343px"><div style="align-items:start;box-sizing:border-box;display:flex;gap:16px")', WHERE))
assert len(_cards) == 10, len(_cards)
for _k, _m in reversed(list(enumerate(_cards))):
    WHERE = WHERE[:_m.end()] + f' class="wcl" data-wcl="{_k}" role="button" tabindex="0"' + WHERE[_m.end():]
_n = WHERE.count('data-act="soon"><div style=\'align-content:center;box-sizing:border-box;color:#31858C;flex-shrink:0;font-family:"Montserrat", system-ui, sans-serif;font-feature-settings:"liga" 0;font-size:16px;font-weight:600;line-height:16px;text-align:center;width:max-content\'>Записаться на 1 анализ')
WHERE = WHERE.replace('data-act="soon"><div style=\'align-content:center;box-sizing:border-box;color:#31858C;flex-shrink:0;font-family:"Montserrat", system-ui, sans-serif;font-feature-settings:"liga" 0;font-size:16px;font-weight:600;line-height:16px;text-align:center;width:max-content\'>Записаться на 1 анализ', 'data-act="one1"><div style=\'align-content:center;box-sizing:border-box;color:#31858C;flex-shrink:0;font-family:"Montserrat", system-ui, sans-serif;font-feature-settings:"liga" 0;font-size:16px;font-weight:600;line-height:16px;text-align:center;width:max-content\'>Записаться на 1 анализ')
assert _n == 10, _n
# Рэмси: реальный филиал на пл. Конституции, как на детальке клиники (Figma 619:20514)
_ri = WHERE.find('Рэмси Диагностика на Московском')
_rc = WHERE.rfind('<div style="align-items:start;background-color:#FFFFFF;border-radius:32px', 0, _ri)
_rcard = _elem(WHERE, _rc)
_rnew = _rcard.replace('Рэмси Диагностика на Московском', 'Рэмси Диагностика на Конституции')
_rnew = re.sub(r'г\. Санкт-Петербург, [^<]+', 'г. Санкт-Петербург, пл. Конституции, д. 7', _rnew, count=1)
_PH = '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" style="flex-shrink:0" aria-hidden="true"><path d="M17.6572 12.291C17.1465 11.6101 16.4584 11.0827 15.6682 10.7666L15.628 10.7506C14.4626 10.2844 13.1386 10.4596 12.1345 11.2126L11.6851 11.5497C11.4362 11.7363 11.0881 11.7116 10.8681 11.4917L8.50971 9.13324C8.28978 8.91331 8.26504 8.56512 8.45166 8.3163L8.78876 7.86683C9.54181 6.86276 9.71693 5.53872 9.2508 4.37339L9.23473 4.33321C8.91862 3.54294 8.39126 2.85483 7.71035 2.34414L7.47215 2.1655C6.70762 1.5921 5.71043 1.43028 4.80381 1.73248L4.56712 1.81138C3.26673 2.24484 2.24632 3.26526 1.81285 4.56565C1.44618 5.66567 1.40082 6.84756 1.68205 7.97246C2.21817 10.1169 3.32707 12.0756 4.89011 13.6386L6.36272 15.1112C7.92576 16.6743 9.88444 17.7832 12.0289 18.3193C13.1538 18.6005 14.3357 18.5552 15.4357 18.1885C16.7361 17.755 17.7565 16.7346 18.19 15.4342L18.2689 15.1976C18.5711 14.2909 18.4093 13.2937 17.8359 12.5292L17.6572 12.291ZM6.45034 4.02414L6.21215 3.8455C5.99891 3.68556 5.72077 3.64043 5.46789 3.72472L5.2312 3.80361C4.55788 4.02805 4.02953 4.55641 3.80509 5.22973C3.56473 5.95081 3.53498 6.72565 3.71935 7.46314C4.16316 9.2384 5.08116 10.8598 6.37504 12.1537L7.84765 13.6263C9.14152 14.9202 10.763 15.8382 12.5382 16.282C13.2757 16.4664 14.0506 16.4366 14.7716 16.1963C15.445 15.9718 15.9733 15.4435 16.1978 14.7702L16.2767 14.5335C16.3609 14.2806 16.3158 14.0025 16.1559 13.7892L15.9772 13.551C15.6976 13.1782 15.3209 12.8895 14.8882 12.7164L14.8481 12.7004C14.3632 12.5064 13.8123 12.5793 13.3945 12.8926L12.9451 13.2297C11.8602 14.0434 10.3421 13.9355 9.3832 12.9766L7.02479 10.6182C6.06588 9.65926 5.958 8.14117 6.77166 7.0563L7.10876 6.60683C7.42208 6.18907 7.49494 5.63817 7.301 5.15332L7.28493 5.11313C7.11186 4.68047 6.82314 4.30373 6.45034 4.02414Z" fill-rule="evenodd" clip-rule="evenodd" fill="#929297"/></svg>'  # Figma phone
_rnew = re.sub(r'(<button class="lhrs" type="button" data-act="hours"><span class="ci">.*?</span><b class="hz">[^<]*</b>)(.*?</button>)', lambda m: m.group(1) + m.group(2) + f'<button class="lhrs" type="button" data-act="wcall"><span class="ci">{_PH}</span><b>+7 (812) 622-45-56</b><i class="ldot"></i><b>Позвонить</b>{CHR}</button>', _rnew, count=1, flags=re.S)
assert 'wcall' in _rnew
_rnew = _rnew.replace('Обводный канал, 500 м', 'Московская, 1 км').replace('Лиговский проспект, 900 м', 'Парк Победы, 1,6 км').replace('#702785', '#0078C9')
WHERE = WHERE[:_rc] + _rnew + WHERE[_rc + len(_rcard):]
# 4702:65515/65599: карточки «Где сдать» скруглены на 16, без значка на логотипе
WHERE = WHERE.replace('background-color:#FFFFFF;border-radius:32px', 'background-color:#FFFFFF;border-radius:16px')
WHERE = re.sub(r'<svg[^>]*style="left:32px;top:32px;[^"]*">.*?</svg>', '', WHERE, flags=re.S)
# бесплатная клиника в конце списка (ТЗ 2.5: бесплатные карточки в конце, без кнопок)
_fc = _rnew.replace('Рэмси Диагностика на Конституции', 'Городская поликлиника № 51').replace('пл. Конституции, д. 7', 'пр. Космонавтов, д. 33–35').replace('Московская, 1 км', 'Московская, 1,8 км')
_fc = re.sub(r'<div[^>]*>Парк Победы, 1,6 км</div>', '', _fc)
_fc = _fc.replace('data-wcl="9"', 'data-wcl="free"')
_b = _fc.find('<div style="align-items:start;align-self:stretch;box-sizing:border-box;display:flex;flex-direction:column;gap:8px"><div style="align-items:center;align-self:stretch;background-color:#61B7C6')
assert _b > 0
_fc = _fc[:_b] + _fc[_b + len(_elem(_fc, _b)):]
_fc = re.sub(r'<div style=\'[^\']*\' class="cp" data-base="\d+">[^<]*</div>', '<div class="cpfree">Бесплатно по ОМС</div>', _fc)
_fc = re.sub(r'<button class="lhrs".*?</button>', '', _fc, flags=re.S)
_fc = re.sub(r'background-image:url\(data:[^)]*\)(, url\(data:[^)]*\))?', 'background-image:url(@@FREELOGO@@)', _fc, count=1)
_fc = _fc.replace('data-clinic-add=""', '')
# поликлиника ОМС убрана из «Где сдать» (Артем, 26.11: «Такого не нужно вообще нигде»)
for _w in WLABS:
    if _w['brand'] == 'rem':
        _w.update({'n': 'Рэмси Диагностика на Конституции', 'a': 'г. Санкт-Петербург, пл. Конституции, д. 7', 'metro': 'Московская', 'mc': '#0078C9', 'md': '1 км'})


# ---- мок-данные приведены к макетам (Figma 562:61332, 562:46676, 466:134038): число клиник и цены
FIGMA_MOCK = {  # имя (начало) -> (клиник, цена или None)
    '25-ОН витамин D': (96, None), 'Витамин В12 (цианокобаламин)': (88, None), 'Витамин B9 (Фолиевая кислота)': (81, None),
    'Витамин В6': (74, None), 'Витамин А (ретинол)': (63, None),
    'Ферритин': (84, None), 'Пролактин': (71, None), 'Тестостерон': (63, None), 'Железо сыворотки': (58, 396),
    'Сифилис RPR': (47, None), 'Опухолевый маркёр HE4': (39, None), 'Хеликобактер пилори': (22, None), 'Глюкоза': (84, 369),
}
DATA = json.loads(json.dumps(p['DATA']))
for it in DATA['items']:
    hit = next((v for k, v in FIGMA_MOCK.items() if it['name'] == k or it['name'].startswith(k)), None)
    if hit:
        it['clinics'] = hit[0]
        if hit[1]: it['price'] = hit[1]
    elif it['cat'] == 'vitamins':  # остальные витамины ниже, чтобы порядок совпадал с макетом
        it['clinics'] = round(it['clinics'] * 0.7)
# один и тот же анализ в разных категориях — одна цена и одно число клиник
_first = {}
for it in DATA['items']:
    f = _first.setdefault(it['name'], it)
    it['price'], it['clinics'] = f['price'], f['clinics']

def b64(path, mime='image/png'):
    return f'data:{mime};base64,' + base64.b64encode(open(path, 'rb').read()).decode()

A = f'{S}/assets'
ASSET = {k: b64(f'{A}/{k}.png') for k in ['woman', 'man', 'child', 'basket', 'pin', 'gift', 'prep', 'passport', 'res1', 'res2', 'res3', 'callback', 'wave', 'empty-search'] if os.path.exists(f'{A}/{k}.png')}
CLIMG = {k: b64(f'{A}/clinic/{k}.jpg', 'image/jpeg') for k in ['h-ramsay', 'm-ramsay', 'h-invitro', 'm-invitro', 'h-poly', 'm-poly', 'a1', 'a2', 'a3', 'thumb', 'doc']}
FREELOGO = 'data:image/svg+xml,' + urllib.parse.quote("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 48 48'><rect width='48' height='48' fill='#E6F4F6'/><path d='M16 34V16h16v18M21 34v-5h6v5M24 19v6M21 22h6' fill='none' stroke='#31858C' stroke-width='2' stroke-linejoin='round' stroke-linecap='round'/></svg>", safe="/:=' ")
WHERE = WHERE.replace('@@FREELOGO@@', FREELOGO)
SUCCESS = open(f'{A}/success.svg').read().strip()
FAIL = open(f'{A}/failed.svg').read().strip()

# ---- places from map labels ----
svg = p['MAPSVG']
ABBR = {'пр.': 'проспект', 'ул.': 'улица', 'бул.': 'бульвар'}
def nice(lbl):
    ws = lbl.split()
    out = [w.lower() if w.lower() in ABBR else w[:1].upper() + w[1:].lower() for w in ws]
    return ' '.join(out), ' '.join(ABBR.get(w, w) for w in out)
METRO = {'Комендантский проспект': '#8E479C', 'Старая Деревня': '#8E479C', 'Пионерская': '#0078C9', 'Чёрная речка': '#0078C9'}
POI = ['Лукойл', 'Тайга', 'Гипер Лента', 'МазаПарк', 'Табриз', 'Основа Дети', 'Серафимовское кладбище']
places, seen, streetpts = [], set(), []
for m in re.finditer(r'<text x="([\d.]+)" y="([\d.]+)"[^>]*>(.*?)</text>', svg, re.S):
    x, y, t = float(m.group(1)), float(m.group(2)), m.group(3).strip()
    if t == 'М': continue
    if t in METRO:
        places.append({'t': 'metro', 'n': t, 'x': x, 'y': y - 26, 'c': METRO[t]})
    elif t in POI:
        places.append({'t': 'poi', 'n': t, 'x': x, 'y': y})
    else:
        n, full = nice(t)
        core = [w for w in n.split() if w.lower() not in ABBR][0]
        loc = core[:-2] + 'ой' if core.endswith('ая') else (core[:-2] + 'ом' if core.endswith(('ый', 'ий')) else core)
        streetpts.append({'t': 'street', 'n': n, 'full': full, 'loc': loc, 'x': x, 'y': y})
        if n not in seen:
            seen.add(n); places.append({'t': 'street', 'n': n, 'full': full, 'loc': n, 'x': x, 'y': y})
order = {'metro': 0, 'street': 1, 'poi': 2}
places.sort(key=lambda q: (order[q['t']], q['n']))
for k, q in enumerate(places): q['i'] = k

def js(v):
    return json.dumps(v, ensure_ascii=False).replace('</', '<\\/')

consts = '\n'.join([
    'const DATA=' + js(DATA) + ';',
    'const IC=' + js(p['IC']) + ';',
    'const WHERE=' + js(theme(WHERE)) + ';',
    'const WLABS=' + json.dumps(WLABS, ensure_ascii=False) + ';',
    'const MAP=' + js('<div class="mapmini">' + p['MAP'] + '</div>') + ';',
    'const PEOPLE=' + js([theme(x) for x in p['PEOPLE']]) + ';',
    'const LOGO=' + js(p['LOGO']) + ';',
    'const ASSET=' + js(ASSET) + ';',
    'const CATIMG=' + js(CATIMG) + ';',
    'const SUCCESS=' + js(SUCCESS) + ';',
    'const CLIMG=' + js(CLIMG) + ';',
    'const CHEVW=' + js(p['CHEVW']) + ';',
    'const SEARCHIC=' + js(p['SEARCHIC']) + ';',
    'const CLEARIC=' + js(p['CLEARIC']) + ';',
    'const PLACES=' + js(places) + ';',
    'const STREETPTS=' + js(streetpts) + ';',
])

css = open(f'{B}/app.css').read()
mapuri = 'url("data:image/svg+xml,' + urllib.parse.quote(svg, safe=" =:/,.-'") + '")'
css = css.replace('/*@@MAPBG@@*/', mapuri)

shell = open(f'{B}/shell.html').read()
rep = {
    '@@CSS@@': css, '@@HOME@@': h, '@@SB@@': theme(p['SB']), '@@BACK@@': theme(p['BACK']),
    '@@SEARCHIC@@': p['SEARCHIC'], '@@CLEARIC@@': p['CLEARIC'], '@@TABBAR@@': theme(p['TABBAR']).replace('#F4F5F6 0%, #F4F5F600 82%', 'var(--fgrad) 0%, var(--fgrad0) 82%').replace('background-color:#EDEDED','background-color:var(--tab-on)').replace('inset 0 1px 0 #FFFFFF, inset 0 -1.5px 0 #FFFFFF','inset 0 1px 0 var(--tab-hl), inset 0 -1.5px 0 var(--tab-hl)').replace('#E6E6E6 0px 40px 30px -40px inset','var(--tab-hl2) 0px 40px 30px -40px inset'),
    '@@CHEVW@@': p['CHEVW'], '@@BASKET@@': p['BASKET'], '@@HOMEIND@@': p['IC']['homeind'],
    '@@FAILSVG@@': FAIL, '@@CONSTS@@': consts, '@@JS@@': open(f'{B}/app.js').read().replace('/*@@MODULES@@*/', open(f'{B}/clinic.js').read() + '\n' + open(f'{B}/orders.js').read() + '\n' + open(f'{B}/book.js').read() + '\n' + open(f'{B}/chg.js').read() + '\n' + open(f'{B}/rx.js').read() + '\n' + open(f'{B}/swipe.js').read()),
}
out = shell
for k in ['@@CSS@@', '@@HOME@@', '@@SB@@', '@@BACK@@', '@@SEARCHIC@@', '@@CLEARIC@@', '@@TABBAR@@', '@@CHEVW@@',
          '@@BASKET@@', '@@HOMEIND@@', '@@FAILSVG@@', '@@JS@@', '@@CONSTS@@']:
    assert k in out, k
    out = out.replace(k, rep[k])
os.makedirs(os.path.dirname(OUT), exist_ok=True)
open(OUT, 'w').write(out)
print(OUT, len(out), 'places', len(places), 'streetpts', len(streetpts))
