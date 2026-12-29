"""Dependency-free localized static page generator, run on publication/export."""
import hashlib
import guides
import html
import json
import posixpath
import re
from datetime import date
from pathlib import Path
from urllib.parse import quote, urlparse
from xml.etree import ElementTree as ET

LANGS = ('zh', 'en', 'ru')
BRAND_LOGO = 'images/branding/ouke-logo-v1.png'
TEXT = {
    'zh': ['首页','产品中心','关于我们','联系我们','联系销售','查看产品','图片待添加','所有产品','产品规格','暂无产品','复制邮箱','联系方式待补充','返回产品列表','打开联系页面'],
    'en': ['Home','Products','About','Contact','Contact sales','Explore products','Image coming soon','All products','Specifications','No products yet','Copy email','Contact details coming soon','Back to products','Open contact page'],
    'ru': ['Главная','Продукция','О нас','Контакты','Связаться с нами','Смотреть продукцию','Изображение готовится','Вся продукция','Характеристики','Продукция пока не добавлена','Скопировать адрес','Контакты будут добавлены','К списку продукции','Открыть страницу контакта'],
}

def esc(value):
    return html.escape(str(value or ''), quote=True)

def tr(value, lang):
    return value if isinstance(value,str) else (value or {}).get(lang) or (value or {}).get('zh','')

def filename(kind, identifier):
    # Stable, filesystem-safe, collision resistant even for imported Unicode IDs.
    slug=re.sub(r'[^a-z0-9-]+','-',identifier.lower()).strip('-')[:55] or 'item'
    digest=hashlib.sha256(identifier.encode()).hexdigest()[:10]
    return f'{kind}-{slug}-{digest}.html'

def base_url(site):
    value=site.get('publicUrl','').strip().rstrip('/')
    if value:
        parsed=urlparse(value)
        if parsed.scheme!='https' or not parsed.hostname or parsed.username or parsed.password or parsed.query or parsed.fragment or re.search(r'\s',value):
            raise ValueError('正式网站地址必须是完整 HTTPS 地址，可包含部署子目录，不能带参数、空格或账号密码')
    return value

def card_sizes(columns):
    return f'(max-width: 560px) 90vw, (max-width: 900px) 45vw, min({90 / columns:g}vw, {1280 / columns:g}px)'

CONTACT_LABELS = {
    'zh': ('联系电话', '销售邮箱', 'WhatsApp / 电话', '复制'),
    'en': ('Phone', 'Sales email', 'WhatsApp / Phone', 'Copy'),
    'ru': ('Телефон', 'Электронная почта', 'WhatsApp / Телефон', 'Копировать'),
}


def contact_values(site, key):
    return [value.strip() for value in site.get(key+'s', [site.get(key, '')]) if value.strip()]


def dial_number(value):
    return re.sub(r'[ ().-]', '', value)


def whatsapp_number(site):
    number = dial_number(site.get('whatsapp', '')).lstrip('+')
    return '+' + number if re.fullmatch('[1-9][0-9]{6,14}', number) else ''


def copy_value(value, label, lang):
    copy = CONTACT_LABELS[lang][3]
    return (f'<span class="copy-field"><bdi dir="ltr" class="contact-value">{esc(value)}</bdi>'
            f'<button type="button" class="copy-control" data-contact-copy hidden '
            f'aria-label="{esc(copy+" · "+label+" · "+value)}">{icon("copy")}<span>{copy}</span></button></span>')


def facebook_profile(site):
    value = site.get('facebook', '').strip()
    if re.fullmatch(r'https://(?:(?:www|m)\.)?facebook\.com/[^\s\\\\]+', value, re.I):
        return value
    return ''


def facebook_link(site):
    url = facebook_profile(site)
    if not url:
        return ''
    return (f'<a class="facebook-link" href="{esc(url)}" rel="noopener noreferrer">'
            '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">'
            '<circle cx="12" cy="12" r="12" fill="#0866ff"/>'
            '<path fill="white" d="M13.7 24v-9.7h3.2l.5-3.7h-3.7V8.3c0-1.1.3-1.9 1.9-1.9h2V3.1a23 23 0 0 0-3-.2c-3 0-5 1.8-5 5.1v2.6h-3v3.7h3V24z"/></svg>'
            'Facebook</a>')


def share_image(source):
    # Social previews use JPEG siblings. Keep WebP for ordinary page views.
    if source and re.fullmatch(r'images/(?:[\w-]+/)*[\w-]+\.webp',source):
        jpeg = source[:-5]+'.jpg'
        if (Path(__file__).parent/jpeg).is_file():
            return jpeg
    return source


def image_size(source):
    """Read the intrinsic size from a local upload header, without an imaging dependency."""
    if not re.fullmatch(r'images/(?:[\w-]+/)*[\w-]+\.(?:png|webp|jpe?g)',source,re.I):
        return None
    try:
        with (Path(__file__).parent/source).open('rb') as f:
            header=f.read(30)
            if len(header)<24: return None
            if header.startswith(b'\x89PNG\r\n\x1a\n'):
                return int.from_bytes(header[16:20],'big'),int.from_bytes(header[20:24],'big')
            if header[8:12]==b'WEBP' and len(header)>=30:
                kind=header[12:16]
                if kind==b'VP8X':
                    return 1+int.from_bytes(header[24:27],'little'),1+int.from_bytes(header[27:30],'little')
                if kind==b'VP8 ':
                    return int.from_bytes(header[26:28],'little')&16383,int.from_bytes(header[28:30],'little')&16383
                if kind==b'VP8L':
                    bits=int.from_bytes(header[21:25],'little')
                    return 1+(bits&16383),1+((bits>>14)&16383)
            if header.startswith(b'\xff\xd8'):
                f.seek(2)
                while f.read(1)==b'\xff':
                    marker=f.read(1)
                    while marker==b'\xff': marker=f.read(1)
                    if marker in (b'',b'\xda',b'\xd9'): break
                    length=int.from_bytes(f.read(2),'big')
                    if length<2: break
                    if marker[0] in (0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf):
                        frame=f.read(5)
                        if len(frame)==5:
                            return int.from_bytes(frame[3:5],'big'),int.from_bytes(frame[1:3],'big')
                        break
                    f.seek(length-2,1)
    except OSError:
        return None


def meta_options(site):
    token=site.get("metaDomainVerification","").strip()
    pixel=site.get("metaPixelId","").strip()
    policy=site.get("privacyUrl","").strip()
    if token and not re.fullmatch("[A-Za-z0-9_-]{6,128}",token):
        raise ValueError("Meta 域名验证只需填写 content 中的验证码")
    if pixel and not re.fullmatch("[0-9]{5,24}",pixel):
        raise ValueError("Pixel ID 只能填写 Meta 提供的数字编号")
    if policy:
        link=urlparse(policy)
        if link.scheme!="https" or not link.hostname or link.username or link.password or re.search(r'\s',policy):
            raise ValueError("隐私政策请填写完整的 HTTPS 地址")
    return token, pixel if policy else "", policy


def organization(site,base,brand):
    entity = {'@context':'https://schema.org','@type':'Organization',
              '@id':base+'/#organization','url':base+'/','name':brand,
              'alternateName':['OUKE METAL','天津欧刻金属'],'logo':base+'/'+BRAND_LOGO}
    if facebook_profile(site):
        entity['sameAs']=[facebook_profile(site)]
    data=json.dumps(entity,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')
    return f'<script type="application/ld+json">{data}</script>'


def contact_groups(site, lang):
    phone_label, email_label, shared, _ = CONTACT_LABELS[lang]
    number = whatsapp_number(site)
    phones = contact_values(site, 'phone')
    same = [p for p in phones if number and dial_number(p).lstrip('+') == number[1:]]
    numbers = []
    if number:
        label = site.get('whatsappLabel', {}).get(lang, '').strip()
        numbers.append(('chat', label or (shared if same else 'WhatsApp'), number))
    numbers.extend(('phone', phone_label, p) for p in phones if p not in same)
    emails = [('mail', email_label, email) for email in contact_values(site, 'email')]
    profiles = []
    for field, title in [('telegram','Telegram'), ('linkedin','LinkedIn'),
                         ('instagram','Instagram'), ('youtube','YouTube')]:
        value = site.get(field, '').strip()
        url = urlparse(value)
        if url.scheme == 'https' and url.hostname and not url.username and not url.password:
            profiles.append(('globe', title, value))

    def group(rows):
        items = ''.join(f'<div class="contact-row"><dt>{icon(symbol)}{esc(label)}</dt>'
                        f'<dd>{copy_value(value, label, lang)}</dd></div>' for symbol, label, value in rows)
        return f'<dl class="contact-group">{items}</dl>'

    return ''.join(group(rows) for rows in (numbers, emails, profiles) if rows)


def icon(name):
    paths={
        'copy':'M9 9h12v12H9zM15 5V3H3v12h2',
        'phone':'M6 3H3a2 2 0 0 0-1 2c1 9 8 16 17 17 1 0 2-1 2-2v-4l-5-2-2 2a16 16 0 0 1-6-6l2-2-2-5Z',
        'globe':'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM2 12h20M12 2C6 8 6 16 12 22M12 2c6 6 6 14 0 20',
        'arrow':'M4 12h16m-6-6 6 6-6 6',
        'down':'M12 3v18m-6-6 6 6 6-6',
        'factory':'M3 21V9l6 4V9l6 4 1-10h4l1 18H3Zm4-4h1m3 0h1m3 0h2',
        'ruler':'M2 16 16 2l6 6L8 22Zm5-5 3 3m0-6 2 2m1-5 3 3M4 14l2 2',
        'quality':'m12 2 8 3v6c0 5-4 9-8 11-4-2-8-6-8-11V5l8-3Zm-4 9 3 3 5-5',
        'box':'m12 2 9 5v10l-9 5-9-5V7l9-5ZM3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5',
        'search':'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6',
        'video':'M3 6h12v12H3zm12 4 6-4v12l-6-4',
        'chat':'M21 11.5a9 9 0 0 1-13 8L3 21l1.5-5A9 9 0 1 1 21 11.5ZM8 12h.1m3.9 0h.1m3.9 0h.1',
        'mail':'M2 5h20v14H2zm0 0 10 8L22 5',
        'file':'M14 2H5v20h14V7Zm0 0v6h5M9 12h6m-6 4h6',
    }
    return f'<svg class="ico" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="{paths[name]}"/></svg>'

def product_specs(p,lang,translations):
    for key,spec in p['specs'].items():
        label=tr(spec.get('label'),lang) or translations.get(lang,{}).get(key,key)
        value=tr(spec.get('value',spec),lang)
        if value: yield key,label,value

def buyer_index(data,lang,routes,translations):
    # Only public, current-language product information is needed for selection and comparison.
    items=[]
    for p in data['products']:
        items.append(dict(id=p['id'],name=tr(p['name'],lang),category=p['category'],
                          url=routes['products'][p['id']],
                          specs=[(k,l,v) for k,l,v in product_specs(p,lang,translations)
                                 if k not in ('confirmation','enquiry')]))
    return 'window.OUKE_PRODUCTS = '+json.dumps(items,ensure_ascii=True,separators=(',',':'))+';\n'

def build(data, translations, preview=False):
    dimensions={}
    base=base_url(data['site'])
    verification,pixel,policy=meta_options(data['site'])
    show_needs=any(section['id']=='find-by-need' and section['visible'] and section['items']
                   for section in data['sections'])
    categories={c['id']:c for c in data['categories']}
    products={p['id']:p for p in data['products']}
    routes={'home':'index.html','catalog':'catalog.html','contact':'contact.html',
            'categories':{key:filename('category',key) for key in categories},
            'products':{key:filename('product',key) for key in products}}
    pages=[('home',None),('catalog',None),('contact',None)]+[('categories',key) for key in categories]+[('products',key) for key in products]
    articles=guides.register(data,routes,pages)
    def pagefile(kind,key): return routes[kind][key] if key is not None else routes[kind]
    def render(lang,kind,key,destination,legacy=False):
        w=TEXT[lang];brand=tr(data['site']['brand'],lang)
        relative=lambda target: posixpath.relpath(target,posixpath.dirname(destination) or '.')
        href=lambda typ='home',ident=None,language=lang: relative(language+'/'+pagefile(typ,ident))
        t=lambda value: tr(value,lang)
        site=data['site']
        def u(zh,en,ru): return (zh,en,ru)[LANGS.index(lang)]
        sections={s['id']:s for s in data['sections'] if s['visible'] and (s['items'] or s['type']=='categories')}
        caption=u('产品系列示意，非实物照片','Product illustrations, not photographs','Иллюстрации продукции, не фотографии')
        factory_caption=u('根据本厂实拍创作的插画','Illustrations based on our workshop photos','Иллюстрации по фотографиям нашего цеха')
        def source_note(src):
            if src and src.startswith('images/generated/'): return caption
            if src and src.startswith('images/factory-illustrations/'): return factory_caption
            return ''
        def image(src,alt,hero=False,thumbnail_sizes=None,group_note=''):
            if not src:
                return f'<div class="placeholder" role="img" aria-label="{w[6]}"><span>＋</span>{w[6]}</div>'
            note=source_note(src)
            label=f'<span class="image-caption">{note}</span>' if note and note!=group_note else ''
            loading=' loading="eager" fetchpriority="high"' if hero else ' loading="lazy"'
            variants=data.get('imageVariants',{}).get(src,{})
            responsive=''
            if variants:
                candidates=', '.join(f'{relative(path)} {width}w' for width,path in sorted(variants.items(),key=lambda item:int(item[0])))
                sizes=thumbnail_sizes or '(max-width: 900px) 90vw, min(45vw, 640px)'
                sizes='(max-width: 800px) 100vw, 52vw' if hero else 'auto, '+sizes
                responsive=f' srcset="{esc(candidates)}" sizes="{esc(sizes)}"'
            fallback=variants.get('800',src) if thumbnail_sizes else src
            if fallback not in dimensions:
                dimensions[fallback]=image_size(fallback)
            size=dimensions[fallback]
            geometry=f' width="{size[0]}" height="{size[1]}"' if size and all(size) else ''
            return f'<img src="{esc(relative(fallback))}" alt="{esc(alt)}"{geometry}{loading}{responsive}>{label}'
        def card(item,url=None,extra='',sizes=card_sizes(3),group_note='',catalog=False):
            raw=t(item.get('title',item.get('name',{})))
            name=esc(raw)
            title=f'<a href="{esc(url)}">{name}</a>' if url else name
            media=''
            if item.get('image') or catalog:
                inner=image(item.get('image'),raw,thumbnail_sizes=sizes,group_note=group_note)
                if url and item.get('image'):
                    inner=f'<a class="card-image-link" href="{esc(url)}">{inner}</a>'
                media=f'<div class="media">{inner}</div>'
            pid=esc(item['id']) if catalog else ''
            attr=f' data-item="{pid}"' if catalog else ''
            code=f'<span class="part-code">{pid}</span>' if catalog else ''
            text=esc(t(item.get('description',{})))
            return f'<article class="card"{attr}>{media}<div class="card-body">{code}<h3>{title}</h3><p>{text}</p>{extra}</div></article>'
        def pick(pid):
            return f'<button hidden class="pick" type="button" data-pick="{esc(pid)}" aria-pressed="false">{u("加入询价","Add to enquiry","В запрос")}</button>'
        def catalog_cards(items):
            cards=[]
            for p in items:
                url=href('products',p['id'])
                size=p['specs'].get('diameter')
                fact=f'<div class="diameter">{esc(t(size.get("value",size)))}</div>' if size else ''
                extra=f'{fact}<div class="card-tools"><a href="{url}">{w[8]}{icon("arrow")}</a>{pick(p["id"])}</div>'
                cards.append(card(p,url,extra,catalog=True))
            return ''.join(cards) or f'<p>{w[9]}</p>'
        number=whatsapp_number(site)
        whatsapp_info=('<div class="quick-number">WhatsApp '+copy_value(number,'WhatsApp',lang)+'</div>') if number else ''
        def inquiry_url(pid=None,intent=None):
            parts=[]
            if pid: parts.append('product='+quote(pid,safe=''))
            if intent: parts.append('intent='+intent)
            return href('contact')+('?'+'&amp;'.join(parts) if parts else '')
        title=t(site['heroTitle']);description=t(site['heroText'])
        fb=facebook_link(site)
        follow=u('关注我们','Follow us','Мы в соцсетях')
        social=f'<div class="social-profiles"><strong>{follow}</strong>{fb}</div>' if fb else ''
        home_meta = site.get('homeSeo', {}).get(lang, {}) if kind == 'home' else {}
        arrow=icon('arrow')
        if kind=='home':
            first_link='#find-by-need' if show_needs else href('catalog')
            first_label=u('按需求找产品','Find a product','Подбор продукции') if show_needs else w[5]
            hero_src=site.get('heroImage')
            hero_alt=title
            if hero_src and hero_src.endswith('wire-processing-1448.webp'):
                hero_alt=u('镀锌丝放线与制网应用示意','Galvanized wire feeding into mesh production equipment','Подача оцинкованной проволоки на станок для изготовления сетки')
            elif hero_src=='images/factory-illustrations/galvanized-wire-hero.jpg':
                hero_alt=u('镀锌丝收线设备与线轴插画','Illustration of a wire winding machine and reel','Намоточный станок и катушка проволоки')
            body=f'''<main><section class="hero-new"><div class="wrap hero-grid">
              <div class="hero-copy"><span class="kicker">{esc(home_meta.get('brandLine') or 'OUKE METAL WORKS')}</span>
              <h1>{esc(title)}</h1><p>{esc(description)}</p>
              <div class="actions"><a class="button" href="{href("contact")}">{w[4]}{arrow}</a>
              <a class="button secondary" href="{first_link}">{first_label}{icon("down")}</a></div></div>
              <div class="hero-media media">{image(hero_src,hero_alt,hero=True)}</div></div></section>'''
            features=[
                ('factory','factory',u('自有镀锌丝工厂','Wire manufacturing','Свой завод')),
                ('ruler','categories',u('选型与定制','Products & custom work','Подбор изделий')),
                ('quality','order-guide',u('规格与验收','Order & inspection','Приёмка и заказ')),
                ('box','purchase-faq',u('样品与交付','Samples & delivery','Образцы и доставка'))]
            jumps=''.join(f'<a href="#{dest}">{icon(symbol)}{text}</a>' for symbol,dest,text in features if dest in sections)
            if jumps: body+=f'<div class="feature-bar"><div class="wrap features">{jumps}</div></div>'
            for section in sections.values():
                sid=section['id']
                is_series=section['type']=='categories'
                entries=list(categories.values()) if is_series else section['items']
                notes={source_note(i.get('image')) for i in entries if i.get('image')}
                common=next(iter(notes)) if len(notes)==1 else ''
                subtitle=esc(t(section['description']))
                note=f'<small class="shared-note">{common}</small>' if common else ''
                heading=f'<div class="section-heading"><h2>{esc(t(section["title"]))}</h2><div><p>{subtitle}</p>{note}</div></div>'
                extras=''
                if sid=='factory':
                    extras=f'<a class="text-action" href="{inquiry_url(intent="visit")}">{icon("video")}{u("咨询视频看厂","Ask about a video tour","Запросить видеопоказ завода")}{arrow}</a>'
                if sid=='order-guide':
                    extras=f'<a class="text-action" href="{inquiry_url(intent="sample")}">{u("咨询样品和试单","Ask about a sample or trial order","Узнать об образцах и пробной партии")}{arrow}</a>'
                if sid=='categories':
                    extras=f'<a class="text-action" href="{href("catalog")}">{w[7]}{arrow}</a>'
                cards=[]
                for idx,item in enumerate(entries):
                    sizes=card_sizes(section['columns'])
                    if is_series:
                        cid=item['id']
                        series_url=href('categories',cid)
                        ids=[p['id'] for p in products.values() if p['category']==cid]
                        preferred={'galvanized_wire':'GW-001','industrial_filtration':'FT-005','custom_fabrication':'CF-001','metal_mesh':'MX-001'}.get(cid)
                        rep=next((pid for pid in ids if item.get('image') and products[pid]['image']==item['image']),preferred)
                        if rep not in ids: rep=next(iter(ids),None)
                        label=u('查看全系列','View series','Вся серия')
                        sublink=f'<a class="series-link" href="{series_url}">{label} ({len(ids)}){arrow}</a>'
                        cards.append(card(item,href('products',rep) if rep else series_url,sublink,sizes,common))
                    elif sid in ('purchase-faq','order-guide'):
                        name=esc(t(item['title']));text=esc(t(item['description']))
                        media=f'<div class="media">{image(item["image"],t(item["title"]),thumbnail_sizes=sizes,group_note=common)}</div>' if item.get('image') else ''
                        if sid=='purchase-faq':
                            cards.append(f'<details><summary>{name}</summary>{media}<p>{text}</p></details>')
                        else:
                            cards.append(f'<div class="order-step">{media}<h3><span>{idx+1:02d}</span>{name}</h3><p>{text}</p></div>')
                    else:
                        ids=[pid for pid in item.get('productIds',[]) if pid in products]
                        tags=''.join(f'<a class="tag" href="{href("products",pid)}">{esc(t(products[pid]["name"]))}</a>' for pid in ids)
                        cards.append(card(item,href('products',ids[0]) if ids else None,f'<div class="tags">{tags}</div>' if tags else '',sizes,common))
                classes='content-section '+('series' if is_series else section['type'])
                body+=f'<section id="{esc(sid)}" class="{classes}" style="--columns:{section["columns"]};--ratio:{section["ratio"]}"><div class="wrap">{heading}<div class="cards">{"".join(cards)}</div>{extras}</div></section>'
            body+=f'''<section id="about" class="about"><div class="wrap about-grid">
              <div><span class="kicker">{w[2]}</span><h2>{esc(brand)}</h2><p>{esc(t(site["about"]))}</p></div>
              <div class="about-actions"><h2>{u("产品选型与询价","Product selection and quotes","Подбор продукции и расчёт цены")}</h2>
              <div class="actions"><a class="button" href="{href("contact")}">{w[4]}{arrow}</a></div>{whatsapp_info}
              <a class="trade-link" href="{inquiry_url(intent="trade")}">{u("批量采购与经销合作","Wholesale & distribution","Оптовые закупки и сотрудничество")}{arrow}</a></div>
              </div></section></main>'''
        elif kind in ('catalog','categories'):
            title=t(categories[key]['title']) if kind=='categories' else u('镀锌丝、工业滤芯与金属丝网','Galvanized Wire, Filters & Wire Mesh','Оцинкованная проволока, фильтры и сетки')
            description=t(categories[key]['description']) if kind=='categories' else u('查找热镀锌丝、轴装细丝、不锈钢过滤网和按图定制的网件。按用途或编号搜索，对比规格后可合并询价。','Browse galvanized wire in coils or on spools, stainless steel filter elements and custom mesh parts. Search by use or code, compare sizes and request a combined quote.','Проволока в бухтах и на катушках, фильтроэлементы из нержавеющей стали и изделия из сетки по чертежу. Найдите товар по назначению или коду, сравните размеры и запросите цены.')
            filters=''.join(f'<a class="tag {"selected" if cid==key else ""}" href="{href("categories",cid) if cid else href("catalog")}">{esc(label)}</a>' for cid,label in [(None,w[7])]+[(cid,t(c['title'])) for cid,c in categories.items()])
            group=sections.get('wire-applications' if key=='galvanized_wire' else 'filtration-applications' if key=='industrial_filtration' else '')
            facets=''
            if group:
                for entry in group['items']:
                    ids=[pid for pid in entry['productIds'] if pid in products and products[pid]['category']==key]
                    if ids:
                        facets+=f'<button type="button" data-uses="{esc(json.dumps(ids))}" aria-pressed="false">{esc(t(entry["title"]))}</button>'
            hint=u('搜索产品、用途或编号','Search by name, use or code','Поиск по названию, задаче или коду')
            items=[p for p in products.values() if key is None or p["category"]==key]
            body=f'''<main class="wrap page collection"><div class="catalog-intro">
              <div><h1>{esc(title)}</h1><p>{esc(description)}</p></div>
              <label class="search" hidden>{icon("search")}<input type="search" aria-label="{hint}" placeholder="{hint}" maxlength="100"></label>
              </div><div class="filters">{filters}</div><div class="use-filter" hidden>{facets}</div>
              <p class="found" role="status" hidden></p><div class="cards">{catalog_cards(items)}</div>
              <div class="catalog-help"><a class="button" href="{inquiry_url(intent="help")}">{u("不确定规格？咨询选型","Get help choosing","Помощь с подбором")}{arrow}</a>
              <a class="text-action" href="{inquiry_url(intent="trade")}">{u("批量采购与经销合作","Wholesale & distribution","Оптовые закупки")}{arrow}</a></div></main>'''
        elif kind in ('guides','articles'):
            url=base+'/'+lang+'/'+pagefile(kind,key) if base and not preview else ''
            title,description,body=guides.render(kind,key,articles,products,lang,t,u,href,image,url,'factory' in sections)
        elif kind=='products':
            p=products[key];title=t(p['name'])
            specs=list(product_specs(p,lang,translations))
            description=t(p.get('description',{})) or title+' — '+', '.join(v for k,l,v in specs)
            enquiry_text=next((v for k,l,v in specs if k=='enquiry'),'')
            rows=''.join(f'<tr><th scope="row">{esc(label)}</th><td>{esc(value)}</td></tr>' for field,label,value in specs if field!='enquiry')
            inquiry=inquiry_url(key)
            lead=u('先告诉我们用途、大致数量和目的地。规格可以一起核对。','Start with the application, approximate quantity and destination. We can confirm the rest together.','Начните с назначения, объёма и места поставки. Остальное уточним вместе.')
            if p['category']=='industrial_filtration':
                lead=u('可先发设备型号或旧件照片。确认适配前，再核对尺寸、介质和运行条件。','Start with a model number or a photo. We’ll need dimensions, fluid and operating conditions to confirm suitability.','Начните с модели или фото изделия. Для подбора уточним размеры, среду и условия работы.')
            elif p['category']=='custom_fabrication':
                lead=u('可先发一张带尺寸的照片或图纸，附上预计数量。','Start with a dimensioned photo or drawing and an estimated quantity.','Для начала пришлите фото с размерами или чертёж и примерное количество.')
            quick=''.join(f'<span>{esc(l)} <strong>{esc(v)}</strong></span>' for k,l,v in specs if k=='diameter')
            quick=f'<div class="facts">{quick}</div>' if quick else ''
            checklist=f'<details class="checklist"><summary>{u("详细询价清单","Detailed enquiry checklist","Что уточнить для расчёта")}</summary><p>{esc(enquiry_text)}</p></details>' if enquiry_text else ''
            sheet=u('下载规格 PDF','Download PDF','Скачать PDF')
            sample=u('咨询样品或试单','Ask about samples','Запросить образец')
            guide=''
            if key in ('FT-005','CF-004'):
                guide=f'''<aside class="measure"><h3>{u("更换滤芯怎么量？","Measuring a replacement","Как снять размеры")}</h3>
                <svg viewBox="0 0 320 118" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
                <rect x="23" y="23" width="154" height="55" rx="3"/><path d="M34 23v55m132-55v55M34 33h132M34 40h132M34 47h132M34 54h132M34 61h132M34 68h132"/>
                <circle cx="253" cy="50" r="37"/><circle cx="253" cy="50" r="14"/>
                <path stroke="#197561" d="M23 84v18m154-18v18M23 94h154m39 0h74m-74-37v44m74-44v44m-51-51h28"/>
                <g font-size="12" text-anchor="middle" fill="currentColor" stroke="none"><text x="100" y="113">L</text><text x="253" y="113">OD</text><text x="253" y="33">ID</text></g></svg>
                <p>{u("L 总长（注明是否含接口），OD 外径，ID 内径。请拍下铭牌、两端接口和密封处。","L = overall length (state if connectors are included), OD = outside diameter, ID = inside diameter. Photograph the nameplate, both ends and seals.","L — общая длина (уточните, с соединением или без), OD — наружный, ID — внутренний диаметр. Сфотографируйте маркировку, торцы и уплотнения.")}</p></aside>'''
            body=f'''<main class="wrap page product" data-product="{esc(key)}" data-company="{esc(brand)}" data-email="{esc(next(iter(contact_values(site,'email')),''))}">
              <a class="back" href="{href("categories",p["category"])}">← {esc(t(categories[p["category"]]["title"]))}</a>
              <div class="detail"><div class="product-media"><div class="media">{image(p["image"],title,hero=True)}</div>{guide}</div>
              <div class="product-info"><span class="eyebrow">{esc(key)}</span><h1>{esc(title)}</h1><p class="intro">{esc(description)}</p>{quick}
              <section class="quote-brief"><p>{lead}</p><div class="actions"><a class="button" href="{inquiry}">{w[4]}{arrow}</a></div>{whatsapp_info}
              <a class="sample" href="{inquiry_url(key,"sample")}">{sample}{arrow}</a>{checklist}</section>
              <div class="spec-head"><h2 id="specs">{w[8]}</h2><button type="button" data-pdf hidden>{icon("file")}{sheet}</button></div>
              <table>{rows}</table><div class="actions"><a class="button" href="{inquiry}">{w[4]}{arrow}</a>{pick(key)}</div></div></div>
              {guides.related(articles,key,lang,t,href)}<div class="print-contact">{esc(brand)} · {esc(next(iter(contact_values(site,'email')),''))}</div></main>'''
        else:
            title=w[3];description=w[3]+' — '+brand
            contacts=contact_groups(site,lang)
            hint=u('复制号码或邮箱，再用 WhatsApp、电话或邮件联系我们。','Copy a number or email address and contact us using your preferred app.','Скопируйте номер или адрес и свяжитесь с нами по телефону, в WhatsApp или по почте.')
            directory=f'<div class="contact-directory">{contacts}</div>' if contacts else ("" if fb else f'<p>{w[11]}</p>')
            body=f'''<main class="wrap page contact"><div class="contact-sheet">
              <h1>{w[3]}</h1><p class="contact-brand">{esc(brand)}</p>
              <aside class="enquiry-context" data-codes="{esc(json.dumps(list(products)))}" hidden><p></p></aside>
              {directory}<p class="contact-hint">{hint if contacts else ""}</p>{social}
              </div></main>'''
        current=' aria-current="page"'
        language_links=''.join(f'<a href="{href(kind,key,l)}" hreflang="{l}" lang="{l}" class="{"selected" if l==lang else ""}"{current if l==lang else ""}>{label}</a>' for l,label in zip(LANGS,('中文','EN','RU')))
        logo_path=relative(BRAND_LOGO)
        factory_nav=f'<a href="{href()}#factory">{u("工厂","Factory","Завод")}</a>' if 'factory' in sections else ''
        guide_nav=f'<a href="{href("guides")}">{guides.LABEL[lang]}</a>' if articles else ''
        header=f'<header class="site-header"><div class="wrap nav"><a class="brand" href="{href()}"><img class="brand-logo" src="{logo_path}" alt="OUKE" width="576" height="192"><span class="brand-name">{esc(brand)}</span></a><nav aria-label="{w[0]}"><a href="{href()}">{w[0]}</a><a href="{href("catalog")}">{w[1]}</a>{guide_nav}{factory_nav}<a href="{href()}#about">{w[2]}</a><a class="nav-contact" href="{href("contact")}">{w[3]}</a></nav><div class="languages">{language_links}</div></div></header>'
        footer=f'<footer><div class="wrap footer-grid"><div class="brand"><img class="brand-logo" src="{logo_path}" alt="OUKE" width="576" height="192"><span class="brand-name">{esc(brand)}</span></div><div class="footer-links"><a href="{href("catalog")}">{w[1]}</a>{guide_nav}<a href="{href("contact")}">{w[3]}</a>{fb}</div><p>© {date.today().year} {esc(brand)}</p></div></footer>'
        subject=' '.join(title.split())
        suffix=brand
        if kind in ('guides','articles') or (brand=='Tianjin Ouke Metal Products Co., Ltd.' and len(subject+' | '+brand)>65):
            suffix='OUKE METAL'
        page_title=home_meta.get('title') or (subject if suffix=='OUKE METAL' and len(subject+' | '+suffix)>65 else subject+' | '+suffix)
        description = home_meta.get('description') or description
        # Shorten only automatic search summaries, never the visible text, a unit or a sentence.
        if kind in ('catalog','categories','products') and len(description)>160:
            stops=[m.end() for m in re.finditer(r'[.!?。！？](?=\s|$)',description) if 48<=m.end()<=160]
            if stops: description=description[:stops[-1]]
        head=f'<meta name="description" content="{esc(description[:300])}">'
        if base and not (legacy and kind=='catalog'):
            canonical=base+'/'+lang+'/'+pagefile(kind,key)
            head+=f'<link rel="canonical" href="{esc(canonical)}">'
            head+=''.join(f'<link rel="alternate" hreflang="{l}" href="{esc(base+"/"+l+"/"+pagefile(kind,key))}">' for l in LANGS)
            head+=f'<link rel="alternate" hreflang="x-default" href="{esc(base+"/en/"+pagefile(kind,key))}">'
            head+=f'<meta property="og:url" content="{esc(canonical)}">'
        if preview or not base or (legacy and kind=='catalog'): head+='<meta name="robots" content="noindex,follow">'
        og_type='article' if kind=='articles' else 'website'
        head+=f'<meta property="og:type" content="{og_type}"><meta property="og:title" content="{esc(page_title)}"><meta property="og:description" content="{esc(description[:300])}">'
        if base:
            source=site.get('heroImage')
            if kind=='products': source=products[key].get('image')
            if kind=='categories': source=categories[key].get('image')
            if kind=='articles': source=articles[key].get('image')
            if kind=='guides': source=next(iter(articles.values())).get('image')
            cover=share_image(source or site.get('heroImage') or BRAND_LOGO)
            image_url=base+'/'+quote(cover, safe='/')
            locale=u('zh_CN','en_US','ru_RU')
            head+=f'<meta property="og:site_name" content="{esc(brand)}"><meta property="og:locale" content="{locale}">'
            head+=f'<meta property="og:image" content="{esc(image_url)}"><meta property="og:image:alt" content="{esc(title if kind in ("products","categories","articles","guides") and source else brand)}">'
            if kind=='home':
                head+=organization(site,base,brand)
            if kind=='articles':
                head+=guides.structured(title,description,lang,brand,canonical,image_url)
        if verification and destination=='index.html':
            head+=f'<meta name="facebook-domain-verification" content="{esc(verification)}">'
        script_names=['i18n.js','content.js','seo-routes.js','site.js','scroll-controls.js'] if legacy else ['localized.js','scroll-controls.js']
        if not legacy and kind in ('catalog','categories','products','contact'):
            script_names.append('enquiry.js')
        if not legacy and kind in ('catalog','categories','products'):
            script_names.extend([f'catalog-{lang}.js','buyer.js'])
            if kind=='products': script_names.append('datasheet.js')
        script_names.append('contact-actions.js')
        if pixel and base and not legacy:
            script_names.append('meta-consent.js')
            head+=f'<meta name="ouke-pixel" content="{pixel}"><meta name="ouke-policy" content="{esc(policy)}">'
        scripts=''.join(f'<script src="{relative("js/"+name)}"></script>' for name in script_names)
        guide_css=f'<link rel="stylesheet" href="{relative("css/guides.css")}">' if articles else ''
        return f'<!doctype html>\n<html lang="{lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="format-detection" content="telephone=no,email=no,address=no"><title>{esc(page_title)}</title>{head}<link rel="stylesheet" href="{relative("css/site.css")}">{guide_css}</head><body><div id="app">{header}{body}{footer}</div>{scripts}</body></html>'
    output={}
    for lang in LANGS:
        output[f'js/catalog-{lang}.js']=buyer_index(data,lang,routes,translations)
        for kind,key in pages:
            destination=lang+'/'+pagefile(kind,key)
            output[destination]=render(lang,kind,key,destination)
    for kind in ('home','catalog','contact'):
        destination=pagefile(kind,None);output[destination]=render('zh',kind,None,destination,True)
    for old,key in [('galvanized-wire','galvanized_wire'),('wire-mesh','wire_mesh'),('barbed-wire','barbed_wire')]:
        destination='products/'+old+'.html'
        output[destination]=render('zh','categories' if key in categories else 'catalog',key if key in categories else None,destination,True)
    output['js/seo-routes.js']='window.SEO_ROUTES = '+json.dumps(routes,ensure_ascii=True)+';'
    if base:
        ET.register_namespace('','http://www.sitemaps.org/schemas/sitemap/0.9')
        ns='{http://www.sitemaps.org/schemas/sitemap/0.9}'
        tree=ET.Element(ns+'urlset')
        for lang in LANGS:
            for kind,key in pages:
                ET.SubElement(ET.SubElement(tree,ns+'url'),ns+'loc').text=base+'/'+lang+'/'+pagefile(kind,key)
        output['sitemap.xml']=ET.tostring(tree,encoding='unicode',xml_declaration=True)
    output['robots.txt']='User-agent: *\nAllow: /\n'+('Sitemap: '+base+'/sitemap.xml\n' if base else '# Configure publicUrl and publish to generate sitemap.xml.\n')
    return output

def publish(root,data):
    guides.validate(data, publishing=True)
    translations=json.loads((root/'data/translations.json').read_text(encoding='utf-8'))
    output=build(data,translations)
    output['js/content.js']='window.SITE_DATA = '+json.dumps(guides.public_data(data),ensure_ascii=False)+';'
    manifest=root/'data/seo-manifest.json'
    previous=json.loads(manifest.read_text(encoding='utf-8')) if manifest.exists() else []
    for name,content in output.items():
        target=root/name;target.parent.mkdir(parents=True,exist_ok=True)
        temp=target.with_suffix(target.suffix+'.tmp');temp.write_bytes(content.encode('utf-8'));temp.replace(target)
    # Only remove known generated pages within this project, never user media.
    for name in set(previous)-set(output):
        target=(root/name).resolve()
        if target.is_relative_to(root.resolve()) and (name=='sitemap.xml' or re.fullmatch(r'(zh|en|ru)/(?:guides/)?[^/]+\.html',name)):
            target.unlink(missing_ok=True)
    manifest.write_text(json.dumps(list(output)),encoding='utf-8')
    return list(output)

if __name__=='__main__':
    from pathlib import Path
    root=Path(__file__).resolve().parent
    print('Generated',len(publish(root,json.loads((root/'data/published.json').read_text(encoding='utf-8')))),'files')
