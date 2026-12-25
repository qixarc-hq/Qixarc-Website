"""QIXARC product and story content; product updates supplied by the company."""
from html import escape
import json
from pathlib import Path
from urllib.parse import urlsplit

defaults = json.loads((Path(__file__).resolve().parents[1] / 'dist/site-defaults.json').read_text(encoding='utf-8'))
SCALER_SITE = 'https://www.scalerprofile.com/'
SERLOW_BETA = 'https://serlow-app.vercel.app/'
KEO_INSTAGRAM = {
    'keo-library': 'https://www.instagram.com/keolibrary_/',
    'keo-editor': 'https://www.instagram.com/keoeditor_/',
}
PRODUCTS_DESCRIPTION = 'Explore the QIXARC product lineup, including Scaler Profile, Zevaris AI, Serlow, Decision Sphere, KEO Library and KEO Editor.'
PRODUCTS_INTRO = 'Explore QIXARC products for messaging, teamwork, AI assistance, resource discovery and video editing.'

products = [
    ('scaler-profile', 'Scaler Profile', 'Early access scheduled', 'Messaging automation',
     'A focused platform for businesses and creators to manage WhatsApp, Instagram and email conversations, capture leads and automate follow-ups.',
     ['Channel replies and routing', 'Lead tracking and customer engagement', 'Workflow automation with human handoff'],
     'See the rollout schedule below and visit the website for access.'),
    ('serlow', 'Serlow', 'Play Store launch soon', 'Collaborative workspace',
     'A notes and visual workspace for capturing ideas, drawing on a canvas, recording meetings and collaborating in a pixel-art workplace.',
     ['Notes and canvas', 'Meeting recordings', 'A shared pixel-art workspace'],
     'The Android beta is available on the official Serlow website.'),
    ('zevaris-ai', 'Zevaris AI', 'Coming soon', 'AI assistance & automation',
     'An AI platform in development for businesses and individuals, bringing everyday automation, timely insights and intelligent assistance into one place.',
     ['AI assistance for practical tasks', 'Automation for routine work', 'Real-time analytics and recommendations'],
     'The brand and coming-soon presence are live. Work is underway on the AI, automation and analytics foundations.'),
    ('decision-sphere', 'Decision Sphere', 'Coming Soon', 'Agentic AI for mobile',
     'An agentic AI for mobile devices, being built to help you control your phone through voice commands or text input.',
     ['Execute phone tasks from spoken or typed instructions', 'Summarize messages and streamline everyday workflows', 'Explore options and get support with everyday decisions'],
     'Currently in development. These are planned capabilities; Decision Sphere is not yet available to use.'),
    ('keo-library', 'KEO Library', 'Coming soon', 'Open AI resource library',
     'An open AI library for people and agents to discover free resources. Find prompts, skills, apps, workflows and MCP tools for the task you’re working on.',
     ['Prompts and reusable skills', 'AI apps and workflows', 'Model Context Protocol (MCP) tools'],
     'Follow KEO Library for launch updates.'),
    ('keo-editor', 'KEO Editor', 'In development', 'Video editing',
     'A video editor built in Rust. Product demos and build updates show how the editing experience is taking shape ahead of early access.',
     [],
     'Follow KEO Editor for demos, build updates and early access news.')
]

def product_mark(slug, title):
    if slug == 'scaler-profile':
        return '<img src="/assets/scaler-profile.webp" alt="Scaler Profile emblem" width="720" height="600" loading="lazy">'
    sizes = {'zevaris-ai': (596, 329), 'serlow': (608, 461), 'decision-sphere': (478, 408),
             'keo-library': (1086, 1448), 'keo-editor': (1086, 1448)}
    width, height = sizes[slug]
    extension = 'webp' if slug in KEO_INSTAGRAM else 'png'
    return f'<img class="supplied-product-logo" src="/assets/{slug}-logo.{extension}" alt="{title} logo" width="{width}" height="{height}" loading="lazy" decoding="async">'

def product_page(hero, cta):
    sections = []
    for index, (slug, title, status, category, description, features, progress) in enumerate(products, 1):
        privacy = '<p class="product-privacy"><strong>Your phone. Your permissions.</strong> Decision Sphere is being designed around transparent, permission-based access. You choose exactly which mobile data and applications it can access.</p>' if slug == 'decision-sphere' else ''
        action = '<a class="text-link" href="/contact/">Ask about this product ↗</a>'
        extra = ''
        status_data = ''
        if slug == 'scaler-profile':
            action = f'<a class="button dark" href="{SCALER_SITE}" target="_blank" rel="noopener noreferrer">View website ↗</a>'
            status_data = ' data-scaler-status'
            early = defaults['launch']['early']
            full = defaults['launch']['full']
            extra = f'''<div class="scaler-launch" data-scaler-launch data-early="{early}" data-full="{full}">
                <p data-launch-stage aria-live="polite">Early access launches 2 December 2026 at midnight IST.</p>
                <output data-launch-clock aria-live="off" hidden></output>
                <p class="launch-dates">Full access follows on <time data-full-date datetime="{full}">10 December 2026</time>.</p>
                </div>'''
        elif slug == 'serlow':
            action = (f'<a class="button dark" href="{SCALER_SITE}" target="_blank" rel="noopener noreferrer">Scaler Profile early access ↗</a>'
                      f'<a class="text-link" href="{SERLOW_BETA}" target="_blank" rel="noopener noreferrer">View Serlow beta<span data-serlow-version></span> ↗</a>')
        elif slug in KEO_INSTAGRAM:
            action = f'<a class="text-link" href="{KEO_INSTAGRAM[slug]}">Follow {title} on Instagram ↗</a>'
        feature_list = '<ul>' + ''.join(f'<li>{feature}</li>' for feature in features) + '</ul>' if features else ''
        sections.append(f'''<article class="catalogue-product wrap" id="{slug}">
        <div class="catalogue-art art-{slug}">{product_mark(slug, title)}<span class="catalogue-number">0{index} / QIXARC</span></div>
        <div class="catalogue-copy"><span class="status-chip"{status_data}>{status}</span><h2>{title}</h2><span class="section-label">{category}</span><p>{description}</p>
        {feature_list}{privacy}<p class="product-progress">{progress}</p>{extra}
        <div class="product-actions">{action}</div></div></article>''')
    return ('Products', PRODUCTS_DESCRIPTION,
        hero('03', 'THE PRODUCT LINEUP', f'{len(products)} products.<br>One builder’s mindset.', PRODUCTS_INTRO) +
        '<nav class="wrap catalogue-index" aria-label="Product index">'+''.join(f'<a href="#{p[0]}">{p[1]} ↘</a>' for p in products)+'</nav>' + ''.join(sections) +
        cta('Curious about what comes next?', 'Tell us which product you are interested in and how you would use it.', '/contact/', 'Talk to QIXARC'))

def team_profiles():
    cards = []
    for person in defaults['team']:
        member_id, name, role, url, photo = (escape(person[key]) for key in ('id', 'name', 'role', 'portfolio', 'photo'))
        link = urlsplit(person['portfolio'].strip())
        usable = link.scheme in ('http', 'https') and bool(link.hostname) and not (link.username or link.password)
        href = f' href="{url}"' if usable else ''
        link_attrs = f'{href} target="_blank" rel="noopener noreferrer" aria-label="Open {name}’s portfolio in a new tab"'
        photo_src = f' src="{photo}"' if photo else ' hidden'
        mobile_photo = person['photo'].removesuffix('.webp') + '-mobile-320.webp'
        mobile_srcset = ''
        if person['photo'].startswith('/assets/') and (Path(__file__).resolve().parents[1] / 'dist' / mobile_photo.lstrip('/')).is_file():
            mobile_srcset = f' srcset="{escape(mobile_photo)} 320w, {photo} 576w"'
        initials = ''.join(part[0] for part in person['name'].split()[:2]).upper()
        placeholder_hidden = ' hidden' if photo else ''
        portfolio_hidden = ' hidden' if not usable else ''
        cards.append(f'''<article class="team-profile" data-team-id="{member_id}">
          <button class="team-card-toggle" type="button" aria-label="Flip card for {name}" hidden></button>
          <div class="team-card-tilt"><div class="team-card-lift"><div class="team-card-rotor">
            <div class="team-card-face team-card-front">
              <h3 data-team-name>{name}</h3><p data-team-role>{role}</p>
              <a class="team-profile-link" data-team-front-link{link_attrs}>View portfolio <span aria-hidden="true">↗</span></a>
            </div>
            <div class="team-card-face team-card-back">
              <div class="team-card-portrait">
                <span class="team-card-initials" aria-hidden="true"{placeholder_hidden}>{escape(initials)}</span>
                <picture>
                  <source data-team-mobile-photo media="(hover: none), (max-width: 767px)" sizes="(max-width: 767px) calc((100vw - 32px) * .63), 810px"{mobile_srcset}>
                  <img data-team-photo{photo_src} width="576" height="720" alt="" loading="lazy" decoding="async">
                </picture>
              </div>
              <div class="team-card-caption">
                <div><span data-team-name>{name}</span><span data-team-role>{role}</span></div>
                <a data-team-portfolio{link_attrs}{portfolio_hidden}>Open portfolio <span aria-hidden="true">↗</span></a>
              </div>
            </div>
          </div></div></div>
        </article>''')
    return '<div class="team-profiles" id="team"><div class="section-label">THE PEOPLE / OUR LEADERSHIP</div><h2>Meet the team.</h2><div class="team-profile-grid" data-team-grid>' + ''.join(cards) + '</div></div>'


def home_products():
    featured_slugs = ('scaler-profile', 'keo-library', 'serlow', 'decision-sphere', 'keo-editor', 'zevaris-ai')
    short_descriptions = {'keo-library': 'Discovery', 'keo-editor': 'Editing'}
    products_by_slug = {product[0]: product for product in products}
    cards = []
    for slug in featured_slugs:
        _, title, status, category, _, _, _ = products_by_slug[slug]
        status_data = ' data-scaler-status' if slug == 'scaler-profile' else ''
        summary = short_descriptions.get(slug, category)
        cards.append(f'<a class="home-product-card" href="/products/#{slug}"><div class="home-product-art art-{slug}">{product_mark(slug,title)}</div><div class="home-product-info"><span class="section-label"{status_data}>{status}</span><h3>{title} <span aria-hidden="true">↗</span></h3><p>{summary}</p></div></a>')
    return '<section class="work wrap section" id="products"><div class="section-heading"><div><div class="section-label">02 / OUR PRODUCTS</div><h2>Built to solve.<br>Designed to grow.</h2></div><p>Explore the QIXARC product lineup.</p></div><div class="home-product-grid">'+''.join(cards)+'</div></section>'

chapters = [
    ('2024', 'Curiosity becomes practice.', 'Hi, I’m QBit. Our story starts with Kabibalan S, a B.Tech Information Technology student in Tamil Nadu. His approach is simple: learn by building software around real problems.', 'The first foundation', 'Kabibalan began his B.Tech in Information Technology at Hindusthan Institute of Technology in 2024. His work spans software development, AI, SaaS and automation.'),
    ('2025', 'An idea gets a name.', 'In 2025, Kabibalan founded QIXARC. It gave his work a shared home: a technology startup for software, AI-powered applications and automation.', 'From builder to founder', 'QIXARC brings product development, architecture and business strategy together. The focus is practical software that turns ideas into useful digital experiences.'),
    ('2025', 'Real problems guide the work.', 'Next came AI applications and business automation. The goal wasn’t to add technology for its own sake. It was to reduce repetitive work and make room for the decisions people need to make.', 'Learning through building', 'Hands-on development and GitHub contributions became part of the learning process. Software, interfaces and workflows grew together through practical work.'),
    ('2026', 'A family of products.', 'Now the story has four product directions: Scaler Profile for conversations, Serlow for teamwork, Decision Sphere for voice- and text-controlled mobile assistance, and Zevaris AI for intelligent assistance. They are at different stages of development.', 'One vision, distinct problems', 'See the Products page for Scaler Profile’s rollout dates. Serlow is in Android beta, with a Play Store launch to follow. Decision Sphere is coming soon: a mobile agentic AI being designed around permissions you control. Zevaris AI is coming soon, with its core platform being built.'),
    ('NEXT', 'The next chapter is open.', 'And where do we go from here? The ambition is to grow QIXARC into a technology company with products that reach people around the world. I’ll be here to help you explore what we build next.', 'An ambition, not a finish line', 'The roadmap looks toward Kabibalan’s expected graduation in 2028 and continued product development. The next chapter is about turning prototypes and early builds into experiences people can use.')
]

def story_timeline():
    milestones = ''.join(f'''<li class="story-milestone" data-milestone="{i}">
        <span class="milestone-dot" aria-hidden="true"></span>
        <div class="milestone-date"><span>{c[0]}</span><span>/ 0{i+1}</span></div>
        <div class="milestone-copy"><h3>{c[1]}</h3><p>{c[4]}</p>
</div></li>''' for i,c in enumerate(chapters))
    return '''<section class="wrap story-timeline" aria-labelledby="story-timeline-title">
        <div class="timeline-caption"><span class="section-label">02 / THE JOURNEY</span><span class="section-label">QIXARC / MILESTONES</span></div>
        <h2 id="story-timeline-title">One idea.<br>A story<br>in motion.</h2>
        <p class="timeline-intro">From the first foundations to what comes next. Follow the moments that shape QIXARC.</p>
        <div class="timeline-route"><div class="timeline-track" aria-hidden="true"><span class="timeline-fill"></span></div>
        <div class="timeline-qbit" aria-hidden="true"><div class="timeline-qbit-float"><span class="timeline-qbit-antenna"></span><span class="timeline-qbit-face"><i></i><i></i></span><span class="timeline-qbit-beam"></span></div></div>
        <ol>''' + milestones + '</ol></div></section>'

def story_page(hero, cta):
    return ('Story', 'Let QBit guide you through QIXARC’s beginnings, founder Kabibalan S, and the products taking shape today.',
        hero('02', 'THE QIXARC STORY', 'Every idea<br>starts somewhere.', 'Meet QBit, your guide to the people, questions and products behind QIXARC.') +
        '<section class="wrap story-experience" aria-label="QBit tells the QIXARC story"><div class="story-host"><span class="section-label">QBIT / YOUR STORYTELLER</span><div class="story-bot"><div class="story-bot-fallback" aria-hidden="true"><span>● &nbsp; ●</span></div><canvas id="qbit-story-canvas" aria-label="Animated QBit robot"></canvas></div><p>“Come along. I’ll show you<br>how the pieces connect.”</p><button class="text-link" id="story-motion" type="button" aria-pressed="false" hidden>Pause QBit Ⅱ</button></div><div class="story-reader qbit-intro" id="story-reader"><span class="section-label">MEET QBIT / YOUR QIXARC COMPANION</span><h2>A little curiosity.<br>A friendly guide.</h2><p class="qbit-narration">“Hi, I’m QBit — the little blue companion you’ll meet around QIXARC. I’m here to help you find your way, explore what we’re building and get to know the people and ideas behind it.”</p><div class="story-context"><h3>Small bot. Shared curiosity.</h3><p>QBit brings a friendly face to our love of design and technology. With a curious expression and a little motion, our digital mascot makes exploring QIXARC feel more personal.</p><h3>Always nearby.</h3><p>Look for QBit in the bottom-right corner to explore the website’s sections. Here on the Story page, follow our blue companion along the timeline as QIXARC’s journey unfolds.</p></div><a class="text-link" href="#story-timeline-title">Follow our journey <span aria-hidden="true">↓</span></a></div></section>' +
        story_timeline() + '<p class="wrap story-source">Story milestones based on <a href="https://kabibalansportfolio.vercel.app/" target="_blank" rel="noopener">Kabibalan’s portfolio ↗</a>.</p>' +
        cta('Meet the products in the story.', 'Explore their purpose, progress and next steps.', '/products/', 'Explore the lineup'))
