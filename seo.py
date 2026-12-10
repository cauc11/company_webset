"""Dependency-free localized static page generator, run on publication/export."""
import hashlib
import html
import json
import posixpath
import re
from datetime import date
from urllib.parse import quote, urlparse
from xml.etree import ElementTree as ET

LANGS = ('zh', 'en', 'ru')
BRAND_LOGO = 'images/branding/ouke-logo-v1.png'
TEXT = {
    'zh': ['首页','产品中心','关于我们','联系我们','联系询价','查看产品','图片待添加','所有产品','产品规格','暂无产品','发送邮件询价','联系方式待补充','返回产品列表','打开联系页面'],
    'en': ['Home','Products','About','Contact','Request a quote','Explore products','Image coming soon','All products','Specifications','No products yet','Enquire by email','Contact details coming soon','Back to products','Open contact page'],
    'ru': ['Главная','Продукция','О нас','Контакты','Запросить цену','Смотреть продукцию','Изображение готовится','Вся продукция','Характеристики','Продукция пока не добавлена','Запрос по почте','Контакты будут добавлены','К списку продукции','Открыть страницу контакта'],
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
    'zh': ('联系电话', '联系邮箱', 'WhatsApp 同号'),
    'en': ('Phone', 'Email', 'Also on WhatsApp'),
    'ru': ('Телефон', 'Электронная почта', 'Этот же номер в WhatsApp'),
}
CHANNEL_LABELS = {
    'zh': ('在线聊天', '企业动态'),
    'en': ('Chat with us', 'Company updates'),
    'ru': ('Написать нам', 'Новости компании'),
}


def contact_values(site, key):
    return [value.strip() for value in site.get(key+'s', [site.get(key, '')]) if value.strip()]


def dial_number(value):
    return re.sub(r'[ ().-]', '', value)


def contact_groups(site, lang, subject):
    phone_title, email_title, same_whatsapp = CONTACT_LABELS[lang]
    whatsapp = dial_number(site.get('whatsapp', '')).lstrip('+')
    phones = []
    for phone in contact_values(site, 'phone'):
        number = dial_number(phone)
        link = f'<a data-contact-copy href="tel:{number}">{esc(phone)}</a>' if re.fullmatch(r'\+?[0-9]{3,15}', number) else esc(phone)
        badge = f'<span class="contact-note">{same_whatsapp}</span>' if whatsapp and number.lstrip('+') == whatsapp else ''
        phones.append(f'<li>{link}{badge}</li>')
    emails = [
        f'<li><a data-contact-copy data-inquiry="email" href="mailto:{quote(email)}?subject={quote(subject)}">{esc(email)}</a></li>'
        for email in contact_values(site, 'email')
    ]
    groups = ''.join(
        f'<section class="contact-method"><h3>{title}</h3><ul>{"".join(rows)}</ul></section>'
        for title, rows in ((phone_title, phones), (email_title, emails)) if rows
    )
    return f'<div class="contact-methods">{groups}</div>' if groups else ''


def build(data, translations):
    base=base_url(data['site'])
    show_needs=any(section['id']=='find-by-need' and section['visible'] and section['items']
                   for section in data['sections'])
    categories={c['id']:c for c in data['categories']}
    products={p['id']:p for p in data['products']}
    routes={'home':'index.html','catalog':'catalog.html','contact':'contact.html',
            'categories':{key:filename('category',key) for key in categories},
            'products':{key:filename('product',key) for key in products}}
    pages=[('home',None),('catalog',None),('contact',None)]+[('categories',key) for key in categories]+[('products',key) for key in products]
    def pagefile(kind,key): return routes[kind][key] if key is not None else routes[kind]
    def render(lang,kind,key,destination,legacy=False):
        w=TEXT[lang];brand=tr(data['site']['brand'],lang)
        relative=lambda target: posixpath.relpath(target,posixpath.dirname(destination) or '.')
        href=lambda typ='home',ident=None,language=lang: relative(language+'/'+pagefile(typ,ident))
        t=lambda value: tr(value,lang)
        def image(src,alt,hero=False,thumbnail_sizes=None):
            caption={'zh':'产品系列示意，非实物照片','en':'Product family illustration · not an actual product photo','ru':'Иллюстрация серии · не фото товара'}[lang]
            label=f'<span class="image-caption">{caption}</span>' if src and src.startswith('images/generated/') else ''
            loading=' loading="eager" fetchpriority="high"' if hero else ' loading="lazy"'
            if not src:
                return f'<div class="placeholder" role="img" aria-label="{w[6]}"><span>＋</span>{w[6]}</div>'
            variants=data.get('imageVariants',{}).get(src,{})
            responsive=''
            fallback=src
            if variants and not hero:
                candidates=', '.join(f'{relative(path)} {width}w' for width,path in sorted(variants.items(),key=lambda item:int(item[0])))
                sizes=thumbnail_sizes or '(max-width: 900px) 90vw, min(45vw, 640px)'
                responsive=f' srcset="{esc(candidates)}" sizes="auto, {sizes}"'
                if thumbnail_sizes:
                    fallback=variants.get('800',src)
            return f'<img src="{esc(relative(fallback))}" alt="{esc(alt)}"{loading}{responsive}>{label}'
        def card(item,url=None,extra='',link_image=False,sizes=card_sizes(3)):
            name=esc(t(item.get('title',item.get('name',{}))))
            title=f'<a href="{esc(url)}">{name}</a>' if url else name
            media_class='media' if item.get('image') else 'media is-empty'
            media=image(item.get('image'),t(item.get('title',item.get('name',{}))),thumbnail_sizes=sizes)
            if link_image and url and item.get('image'):
                media=f'<a class="card-image-link" href="{esc(url)}">{media}</a>'
            return f'<article class="card"><div class="{media_class}">{media}</div><div class="card-body"><h3>{title}</h3><p>{esc(t(item.get("description",{})))}</p>{extra}</div></article>'
        def catalog_cards(items):
            return ''.join(card(p,href('products',p['id']),f'<span class="eyebrow">{esc(p["id"])}</span><p>'+esc(' · '.join(t(v.get('value',v)) for v in list(p['specs'].values())[:2]))+f'</p><a href="{href("products",p["id"])}">{w[8]}</a>') for p in items) or f'<p>{w[9]}</p>'
        def contact_links():
            chat=[]
            profiles=[]
            number=re.sub(r'[ ()+-]','',data['site'].get('whatsapp',''))
            if re.fullmatch(r'[1-9]\d{6,14}',number):
                chat.append(('WhatsApp','https://wa.me/'+number+'?text='+quote(w[4]),' data-inquiry="whatsapp"'))
            for name in ('linkedin','telegram','facebook','instagram','youtube'):
                value=data['site'].get(name,'');url=urlparse(value)
                if url.scheme=='https' and url.hostname and not url.username and not url.password:
                    group=chat if name=='telegram' else profiles
                    group.append(({'linkedin':'LinkedIn','telegram':'Telegram','facebook':'Facebook','instagram':'Instagram','youtube':'YouTube'}[name],value,''))
            blocks=[]
            for kind,label,links in zip(('chat','profiles'),CHANNEL_LABELS[lang],(chat,profiles)):
                if not links: continue
                anchors=''.join(f'<a class="social-link" href="{esc(url)}"{attrs}>{name}</a>' for name,url,attrs in links)
                blocks.append(f'<section class="contact-channel contact-channel--{kind}"><h3>{label}</h3><div>{anchors}</div></section>')
            return ''.join(blocks)
        title=t(data['site']['heroTitle']);description=t(data['site']['heroText'])
        if kind=='home':
            first_link='#find-by-need' if show_needs else href('catalog')
            first_label={'zh':'按需求找产品','en':'Find products for your job','ru':'Подобрать продукцию'}[lang] if show_needs else w[5]
            hero_src=data['site'].get('heroImage')
            hero_alt=title
            hero_caption=''
            if hero_src=='images/factory-illustrations/galvanized-wire-hero.jpg':
                hero_alt={'zh':'镀锌丝收线设备与线轴插画','en':'Illustration of a galvanized wire winding machine and reel','ru':'Иллюстрация намоточного станка и катушки оцинкованной проволоки'}[lang]
                note={'zh':'根据本厂收线实景创作的插画','en':'Illustration based on our factory’s winding station','ru':'Иллюстрация по фото намоточного участка нашего завода'}[lang]
                hero_caption=f'<span class="image-caption">{note}</span>'
            body=f'<main><section class="hero-new"><div class="wrap hero-grid"><div><h1>{esc(title)}</h1><p>{esc(description)}</p><div class="actions"><a class="button" href="{first_link}">{first_label}</a><a class="button secondary" href="{href("contact")}">{w[4]}</a></div></div><div class="hero-media media">{image(hero_src,hero_alt,hero=True)}{hero_caption}</div></div></section>'
            for section in data['sections']:
                if not section['visible']: continue
                if section['type']=='categories':
                    preferred={'galvanized_wire':'GW-001','industrial_filtration':'FT-005',
                               'custom_fabrication':'CF-001','metal_mesh':'MX-001'}
                    series_label={'zh':'查看系列全部产品','en':'View all products in this series',
                                  'ru':'Все изделия этой серии'}[lang]
                    cards=[]
                    for category in categories.values():
                        cid=category['id']
                        series_url=href('categories',cid)
                        series_products=[p['id'] for p in products.values() if p['category']==cid]
                        representative=preferred.get(cid)
                        if representative not in series_products:
                            representative=next(iter(series_products),None)
                        target=href('products',representative) if representative else series_url
                        extra=f'<a class="tag" href="{series_url}">{series_label}</a>' if representative else ''
                        cards.append(card(category,target,extra,link_image=True,sizes=card_sizes(section['columns'])))
                else:
                    cards=[]
                    for item in section['items']:
                        ids=[pid for pid in item.get('productIds',[]) if pid in products]
                        tags=''.join(f'<a class="tag" href="{href("products",pid)}">{esc(t(products[pid]["name"]))}</a>' for pid in ids)
                        cards.append(card(item,href('products',ids[0]) if ids else None,tags,link_image=True,sizes=card_sizes(section['columns'])))
                cards=''.join(cards)
                body+=f'<section id="{esc(section["id"])}" class="content-section {"tinted" if section["type"]=="applications" else ""}" style="--columns:{section["columns"]};--ratio:{section["ratio"]}"><div class="wrap"><div class="section-heading"><h2>{esc(t(section["title"]))}</h2><p>{esc(t(section["description"]))}</p></div><div class="cards">{cards}</div></div></section>'
            body+=f'<section id="about" class="about"><div class="wrap"><span class="eyebrow">{esc(brand)}</span><h2>{w[2]}</h2><p>{esc(t(data["site"]["about"]))}</p><a class="button" href="{href("contact")}">{w[4]}</a></div></section></main>'
        elif kind in ('catalog','categories'):
            title=t(categories[key]['title']) if kind=='categories' else w[1]
            description=t(categories[key]['description']) if kind=='categories' else t(data['site']['heroText'])
            filters=f'<a class="tag" href="{href("catalog")}">{w[7]}</a>'+''.join(f'<a class="tag {"selected" if cid==key else ""}" href="{href("categories",cid)}">{esc(t(c["title"]))}</a>' for cid,c in categories.items())
            body=f'<main class="wrap page"><h1>{esc(title)}</h1><p>{esc(description)}</p><div class="filters">{filters}</div><div class="cards">{catalog_cards([p for p in products.values() if key is None or p["category"]==key])}</div></main>'
        elif kind=='products':
            p=products[key];title=t(p['name']);specs=[]
            for spec,value in p['specs'].items():
                label=t(value['label']) if 'label' in value else translations.get(lang,{}).get(spec,spec)
                specs.append((label,t(value.get('value',value))))
            description=title+' — '+'; '.join(label+': '+value for label,value in specs)
            enquiry=p['specs'].get('enquiry')
            enquiry_text=t(enquiry.get('value',enquiry)) if enquiry else ''
            table_specs=[pair for spec,pair in zip(p['specs'],specs) if spec!='enquiry' or not enquiry_text]
            rows=''.join(f'<tr><th>{esc(label)}</th><td>{esc(value)}</td></tr>' for label,value in table_specs)
            inquiry=href('contact')+'?product='+quote(p['id']+' '+title)
            brief=''
            if enquiry_text:
                label={'zh':'询价时请提供','en':'Include in your enquiry','ru':'Что указать в запросе'}[lang]
                brief=f'<section class="quote-brief"><h2>{label}</h2><p>{esc(enquiry_text)}</p><a class="button" href="{esc(inquiry)}">{w[4]}</a></section>'
            body=f'<main class="wrap page"><a href="{href("categories",p["category"])}">{w[12]}</a><div class="detail"><div class="media">{image(p["image"],title)}</div><div><span class="eyebrow">{esc(p["id"])}</span><h1>{esc(title)}</h1><p>{esc(t(p.get("description",{})))}</p>{brief}<h2>{w[8]}</h2><table>{rows}</table><a class="button" href="{esc(inquiry)}">{w[4]}</a></div></div></main>'
        else:
            title=w[3];description=w[3]+' — '+brand
            contacts=contact_groups(data['site'],lang,w[4])+contact_links()
            body=f'<main class="wrap page contact"><h1>{w[3]}</h1><p>{esc(t(data["site"]["about"]))}</p><div class="contact-panel"><h2>{esc(brand)}</h2>{contacts or "<p>"+w[11]+"</p>"}</div></main>'
        current=' aria-current="page"'
        language_links=''.join(f'<a href="{href(kind,key,l)}" hreflang="{l}" lang="{l}" class="{"selected" if l==lang else ""}"{current if l==lang else ""}>{label}</a>' for l,label in zip(LANGS,('中文','EN','RU')))
        logo_path=relative(BRAND_LOGO)
        header=f'<header class="site-header"><div class="wrap nav"><a class="brand" href="{href()}"><img class="brand-logo" src="{logo_path}" alt="OUKE" width="2172" height="724"><span class="brand-name">{esc(brand)}</span></a><nav aria-label="{w[0]}"><a href="{href()}">{w[0]}</a><a href="{href("catalog")}">{w[1]}</a><a href="{href()}#about">{w[2]}</a><a href="{href("contact")}">{w[3]}</a></nav><div class="languages">{language_links}</div></div></header>'
        footer=f'<footer><div class="wrap footer-grid"><div class="brand"><img class="brand-logo" src="{logo_path}" alt="OUKE" width="2172" height="724"><span class="brand-name">{esc(brand)}</span></div><div><a href="{href("catalog")}">{w[1]}</a><a href="{href("contact")}">{w[3]}</a></div><p>© {date.today().year} {esc(brand)}</p></div></footer>'
        head=f'<meta name="description" content="{esc(description[:300])}">'
        if base and not (legacy and kind=='catalog'):
            canonical=base+'/'+lang+'/'+pagefile(kind,key)
            head+=f'<link rel="canonical" href="{esc(canonical)}">'
            head+=''.join(f'<link rel="alternate" hreflang="{l}" href="{esc(base+"/"+l+"/"+pagefile(kind,key))}">' for l in LANGS)
            head+=f'<link rel="alternate" hreflang="x-default" href="{esc(base+"/en/"+pagefile(kind,key))}">'
            head+=f'<meta property="og:url" content="{esc(canonical)}">'
        if not base or (legacy and kind=='catalog'): head+='<meta name="robots" content="noindex,follow">'
        head+=f'<meta property="og:type" content="website"><meta property="og:title" content="{esc(title+" | "+brand)}"><meta property="og:description" content="{esc(description[:300])}">'
        script_names=['i18n.js','content.js','seo-routes.js','site.js','scroll-controls.js'] if legacy else ['localized.js','scroll-controls.js']
        if kind=='contact': script_names.append('contact-actions.js')
        scripts=''.join(f'<script src="{relative("js/"+name)}"></script>' for name in script_names)
        return f'<!doctype html>\n<html lang="{lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{esc(title+" | "+brand)}</title>{head}<link rel="stylesheet" href="{relative("css/site.css")}"></head><body><div id="app">{header}{body}{footer}</div>{scripts}</body></html>'
    output={}
    for lang in LANGS:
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
    translations=json.loads((root/'data/translations.json').read_text(encoding='utf-8'))
    output=build(data,translations)
    manifest=root/'data/seo-manifest.json'
    previous=json.loads(manifest.read_text(encoding='utf-8')) if manifest.exists() else []
    for name,content in output.items():
        target=root/name;target.parent.mkdir(parents=True,exist_ok=True)
        temp=target.with_suffix(target.suffix+'.tmp');temp.write_text(content,encoding='utf-8');temp.replace(target)
    # Only remove known generated pages within this project, never user media.
    for name in set(previous)-set(output):
        target=(root/name).resolve()
        if target.is_relative_to(root.resolve()) and (name=='sitemap.xml' or re.fullmatch(r'(zh|en|ru)/[^/]+\.html',name)):
            target.unlink(missing_ok=True)
    manifest.write_text(json.dumps(list(output)),encoding='utf-8')
    return list(output)

if __name__=='__main__':
    from pathlib import Path
    root=Path(__file__).resolve().parent
    print('Generated',len(publish(root,json.loads((root/'data/published.json').read_text(encoding='utf-8')))),'files')
