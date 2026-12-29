"""Optional buying guides. All editorial text is plain text, including tables."""
from html import escape
import json
import re
from urllib.parse import quote, urlsplit

LANGS = ('zh', 'en', 'ru')
LABEL = dict(zip(LANGS, ('技术指南', 'Technical Guides', 'Технические руководства')))
DIAGRAMS = ('', 'spool', 'filter')


def validate(data, publishing=False):
    articles = data.get('guides', [])
    if not isinstance(articles, list):
        raise ValueError('技术指南必须是列表')
    known = {p['id'] for p in data['products']}
    slugs = set()
    for index, article in enumerate(articles, 1):
        prefix = f'第 {index} 篇技术指南'
        def check(ok, message):
            if not ok:
                raise ValueError(prefix + '：' + message)
        check(isinstance(article, dict), '内容格式错误')
        slug = article.get('slug')
        check(isinstance(slug, str) and len(slug) <= 80 and
              re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*', slug) and
              not re.fullmatch(r'index|con|aux|prn|nul|com\d|lpt\d',slug),
              '网址简称请用小写英文字母、数字及中间的短横线，最长 80 个字符，不能使用 index 等保留字')
        check(slug not in slugs, '网址简称重复')
        slugs.add(slug)
        check(isinstance(article.get('visible'), bool), '请检查显示设置')
        strict = publishing and article['visible']
        def text(value, label):
            check(isinstance(value,dict) and all(isinstance(value.get(l),str) for l in LANGS), label+'需要三语字段')
            if strict:
                for l in LANGS:
                    check(value[l].strip(), label+'缺少 '+l+' 内容，未写完请先隐藏文章')
        def photo(item):
            v = item.get('image','')
            check(isinstance(v,str) and (not v or re.fullmatch(
                r'images/(?:[\w-]+/)*[\w-]+\.(?:jpg|jpeg|png|webp)', v, re.I)), '请选择站内图片')
        photo(article)
        for k,label in [('title','标题'),('description','摘要'),('enquiry','询价示例')]:
            text(article.get(k),label)
        ids = article.get('productIds')
        check(isinstance(ids,list) and all(isinstance(p,str) and p in known for p in ids)
              and len(ids)==len(set(ids)), '关联产品无效或重复')
        blocks = article.get('blocks')
        check(isinstance(blocks,list) and (blocks or not strict), '请添加正文段落')
        for n,block in enumerate(blocks,1):
            check(isinstance(block,dict) and block.get('diagram','') in DIAGRAMS, '段落格式错误')
            photo(block)
            text(block.get('heading'),f'段落 {n} 小标题')
            text(block.get('text'),f'段落 {n} 正文')
            rows = block.get('table',[])
            check(isinstance(rows,list) and (not strict or len(rows)!=1), '表格需包含表头和数据行')
            for row in rows:
                check(isinstance(row,list) and len(row)==3, '请为表格每行提供三列')
                for cell in row:
                    text(cell,f'段落 {n} 的表格')
        refs=article.get('sources',[])
        check(isinstance(refs,list), '参考资料格式错误')
        for ref in refs:
            check(isinstance(ref,dict) and isinstance(ref.get('url'),str),'参考资料格式错误')
            text(ref.get('label'),'参考资料名称')
            url=ref['url']
            if url or strict:
                u=urlsplit(url)
                check(u.scheme=='https' and u.hostname and u.username is None and u.password is None
                      and not re.search(r'[\s\\<>"\x00-\x1f]',url), '参考资料需要有效的 HTTPS 链接')


def public_data(data):
    """Keep hidden sections, articles and their private media references in the editor."""
    public={**data,'sections':[s for s in data['sections'] if s['visible']]}
    if 'guides' in data:
        public['guides']=[a for a in data['guides'] if a['visible']]
    if 'imageVariants' in data:
        visible={data['site'].get('heroImage')}
        visible.update(p.get('image') for p in data['products']+data['categories'])
        visible.update(item.get('image') for section in public['sections'] for item in section['items'])
        for article in public.get('guides',[]):
            visible.add(article.get('image'))
            visible.update(block.get('image') for block in article['blocks'])
        public['imageVariants']={src:v for src,v in data['imageVariants'].items() if src in visible}
    return public


def register(data, routes, pages):
    articles = {a['slug']:a for a in data.get('guides',[]) if a['visible']}
    if articles:
        routes['guides']='guides/index.html'
        routes['articles']={k:'guides/'+k+'.html' for k in articles}
        pages.append(('guides',None))
        pages.extend(('articles',k) for k in articles)
    return articles


def related(articles, pid, lang, t, href):
    links = ''.join(f'<a href="{href("articles", slug)}">{escape(t(a["title"]))}<span aria-hidden="true"> ↗</span></a>'
                    for slug,a in articles.items() if pid in a['productIds'])
    return f'<aside class="guide-related"><h2>{LABEL[lang]}</h2>{links}</aside>' if links else ''


def structured(title, description, language, brand, url, image_url):
    doc={'@context':'https://schema.org','@type':'Article','headline':title,'description':description,
         'inLanguage':language,'mainEntityOfPage':url,'image':image_url,
         'author':{'@type':'Organization','name':brand},'publisher':{'@type':'Organization','name':brand}}
    raw=json.dumps(doc,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')
    return f'<script type="application/ld+json">{raw}</script>'


def render_table(rows, t, title):
    if not rows:
        return ''
    headings=[escape(t(c)) for c in rows[0]]
    cells=''.join(f'<th scope="col">{h}</th>' for h in headings)
    def row(values):
        parts=[]
        for i,cell in enumerate(values):
            tag='td' if i else 'th'
            scope='' if i else ' scope="row"'
            label=f'<span class="guide-cell-label" aria-hidden="true">{headings[i]}</span>'
            parts.append(f'<{tag}{scope}>{label}{escape(t(cell))}</{tag}>')
        return '<tr>'+''.join(parts)+'</tr>'
    body=''.join(row(r) for r in rows[1:])
    return (f'<div class="guide-table" role="region" tabindex="0" aria-label="{escape(title)}">'
            f'<table class="guide-comparison"><thead><tr>{cells}</tr></thead><tbody>{body}</tbody></table></div>')


def diagram(kind, u):
    if not kind:
        return ''
    if kind=='spool':
        label=u('线轴正视与侧视图','Wire spool, end and side views','Катушка, вид с торца и сбоку')
        outlines=('<circle cx="116" cy="114" r="82"/><circle cx="116" cy="114" r="35" stroke-dasharray="6 4"/>'
                  '<circle cx="116" cy="114" r="13"/><rect x="302" y="32" width="14" height="164" rx="2"/>'
                  '<rect x="508" y="32" width="14" height="164" rx="2"/><rect x="316" y="79" width="192" height="70"/>'
                  '<path d="M316 101h192m-192 26h192" stroke-dasharray="7 4"/>')
        marks='M103 114h26m-13 0L72 69H55 M204 32h40M204 196h40M234 32v164 M316 45h192M316 39v12M508 39v12 M302 202v27M522 202v27M302 221h220 M457 79v70m-7-70h14m-14 70h14'
        letters=[('A',46,62),('B',254,122),('C',410,34),('D',410,245),('E',480,121)]
        names=u(['轴孔直径','挡边外径','两挡边内侧净宽','线轴总宽','筒芯外径'],
                ['Bore diameter','Flange diameter','Inside traverse','Overall width','Barrel diameter'],
                ['Посадочный диаметр','Диаметр щеки','Расстояние между щеками','Полная ширина','Диаметр барабана'])
    else:
        label=u('滤芯外形尺寸','Filter element dimensions','Размеры фильтроэлемента')
        outlines=('<rect x="28" y="63" width="306" height="109" rx="5"/><path d="M48 63v109M314 63v109"/>'
                  +''.join(f'<path d="M48 {i}h266"/>' for i in range(72,170,10))+
                  '<circle cx="472" cy="115" r="76"/><circle cx="472" cy="115" r="31"/>')
        marks='M28 180v38M334 180v38M28 205h306 M396 127v91M548 127v91M396 205h152 M441 115h62m-62-8v16m62-16v16'
        letters=[('L',180,232),('OD',472,232),('ID',472,105)]
        names=u(['总长','外径','内径'],['Overall length','Outside diameter','Inside diameter'],
                ['Общая длина','Наружный диаметр','Внутренний диаметр'])
    keys=''.join(f'<text x="{x}" y="{y}">{letter}</text>' for letter,x,y in letters)
    hints=''.join(f'<li><b>{letters[i][0]}</b> {name}</li>' for i,name in enumerate(names))
    caption=u('测量位置示意，非比例图','Measurement points, not to scale','Схема измерений, без масштаба')
    return f'''<figure class="guide-diagram"><svg viewBox="0 0 576 258" role="img" aria-label="{label}">
      <g stroke="currentColor" stroke-width="2" fill="none">{outlines}</g>
      <path d="{marks}" stroke="#00735f" stroke-width="2.2" fill="none"/>
      <g text-anchor="middle" fill="#006452" font-size="21" font-weight="700">{keys}</g></svg>
      <figcaption>{caption}<ul>{hints}</ul></figcaption></figure>'''


def render(kind, key, articles, products, lang, t, u, href, image, url, has_factory):
    e=escape
    label=LABEL[lang]
    read=u('阅读指南','Read guide','Читать')
    def cover(a, large=False):
        if not a.get('image'):
            return ''
        return '<div class="media guide-photo">'+image(a['image'],t(a['title']),hero=large,
            thumbnail_sizes=None if large else '(max-width: 650px) 92vw, min(45vw, 565px)')+'</div>'
    if kind=='guides':
        desc=u('选镀锌丝、量线轴、换工业滤芯。按采购任务查找对照表、测量图和可复制的询价示例。',
               'Choose a coating, check a spool or match a replacement filter. Each guide includes a comparison table and a sample enquiry you can adapt.',
               'Как выбрать покрытие, измерить катушку и подобрать фильтроэлемент. В каждом руководстве есть таблица и пример запроса поставщику.')
        cards=[]
        for i,a in enumerate(articles.values(),1):
            link=href('articles',a['slug'])
            media=cover(a)
            photo=f'<a href="{link}" tabindex="-1" aria-hidden="true">{media}</a>' if media else ''
            cards.append(f'''<article class="guide-card{' no-photo' if not media else ''}">{photo}
                <div><span class="eyebrow">{i:02} / {len(articles):02}</span>
                <h2><a href="{link}">{e(t(a["title"]))}</a></h2><p>{e(t(a["description"]))}</p>
                <a class="guide-next" href="{link}">{read} →</a></div></article>''')
        body=f'''<main class="wrap guide-library"><div class="guide-heading"><span class="eyebrow">OUKE METAL</span>
            <h1>{label}</h1><p>{e(desc)}</p></div><div class="guide-cards">{"".join(cards)}</div></main>'''
        return label,desc,body
    a=articles[key]
    title=t(a['title'])
    desc=t(a['description'])
    toc=[]
    content=[]
    for i,b in enumerate(a['blocks'],1):
        heading=t(b['heading'])
        toc.append(f'<a href="#step-{i}"><b>{i:02}</b>{e(heading)}</a>')
        paras=''.join(f'<p>{e(p.strip())}</p>' for p in re.split(r'\n\s*\n',t(b['text'])) if p.strip())
        photo='<div class="media guide-photo">'+image(b['image'],heading)+'</div>' if b.get('image') else ''
        content.append(f'''<section id="step-{i}"><h2>{e(heading)}</h2>{paras}
            {diagram(b.get("diagram"),u)}{photo}{render_table(b.get("table"),t,heading)}</section>''')
    product_links=''.join(f'<a href="{href("products",p)}"><b>{e(p)}</b> {e(t(products[p]["name"]))}<span aria-hidden="true">→</span></a>'
                          for p in a['productIds'] if p in products)
    product_head=u('查看相关产品','Related products','Продукция по теме')
    selected=f'<section class="guide-products"><h2>{product_head}</h2>{product_links}</section>' if product_links else ''
    refs=''.join(f'<li><a href="{e(ref["url"])}" target="_blank" rel="noopener noreferrer">{e(t(ref["label"]))} ↗</a></li>'
                 for ref in a.get('sources',[]) if ref.get('url'))
    sources=(f'<section class="guide-sources"><h2>{u("技术参考","Technical references","Технические источники")}</h2>'
             f'<ul>{refs}</ul></section>') if refs else ''
    jump=u('询价示例','Sample enquiry','Пример запроса')
    contact=u('查看联系方式','Contact sales','Контакты отдела продаж')
    copy=u('复制示例','Copy enquiry','Скопировать запрос')
    agenda=u('本文内容','In this guide','В этом руководстве')
    share_label=u('分享到 Facebook','Share on Facebook','Поделиться в Facebook')
    share=(f'<a class="guide-share" href="https://www.facebook.com/sharer/sharer.php?u={quote(url,safe="")}" '
           f'target="_blank" rel="noopener noreferrer">{share_label} ↗</a>') if url else ''
    factory=''
    if has_factory and any(p in products and products[p]['category']=='galvanized_wire' for p in a['productIds']):
        factory=f'<a class="guide-next" href="{href()}#factory">{u("看工厂如何收线与包装","See our winding and packing process","Как мы наматываем и упаковываем проволоку")} →</a>'
    intro=cover(a,True)
    body=f'''<main class="wrap guide-reader"><a class="back" href="{href('guides')}">← {label}</a>
      <article><div class="guide-cover{' no-photo' if not intro else ''}"><div>
       <span class="eyebrow">OUKE METAL</span><h1>{e(title)}</h1><p>{e(desc)}</p>
       <a href="#enquiry" class="guide-next">{jump} ↓</a></div>{intro}</div>
       <div class="guide-layout"><aside><div><strong>{agenda}</strong>{"".join(toc)}<a href="#enquiry">{jump} ↓</a>{share}</div></aside>
        <div class="guide-body">{"".join(content)}{factory}
        <section id="enquiry" class="guide-enquiry"><h2>{jump}</h2>
          <div class="copy-field"><p class="contact-value">{e(t(a["enquiry"]))}</p>
          <div class="actions"><button type="button" hidden class="button" data-contact-copy><span>{copy}</span></button>
          <a class="guide-next" href="{href('contact')}">{contact} →</a></div></div></section>
        {selected}{sources}<a class="guide-next" href="{href('guides')}">← {label}</a>
        </div></div></article></main>'''
    return title,desc,body
