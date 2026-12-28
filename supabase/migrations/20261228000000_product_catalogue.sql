begin;

create table public.qixarc_products (
  slug text primary key check (char_length(slug) <= 80 and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
    and slug not in ('top', 'nav-links', 'main', 'year') and slug not like 'qbit-%'),
  title text not null check (char_length(btrim(title)) between 1 and 100),
  status text not null check (char_length(btrim(status)) between 1 and 80),
  category text not null check (char_length(btrim(category)) between 1 and 100),
  description text not null check (char_length(btrim(description)) between 1 and 2500),
  homepage_summary text not null default '' check (char_length(homepage_summary) <= 180),
  features text[] not null default '{}' check (cardinality(features) <= 12 and octet_length(features::text) <= 12000),
  progress text not null default '' check (char_length(progress) <= 600),
  note_title text not null default '' check (char_length(note_title) <= 100),
  note text not null default '' check (char_length(note) <= 600),
  links jsonb not null default '[]' check (
    case when jsonb_typeof(links) = 'array'
      then jsonb_array_length(links) <= 6 and octet_length(links::text) <= 56000
      else false end
  ),
  image text not null check (image ~ '^(/assets/[a-zA-Z0-9._-]+\.(png|webp|jpe?g)|[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}\.webp)$'),
  image_alt text not null check (char_length(btrim(image_alt)) between 1 and 180),
  image_width integer not null check (image_width between 1 and 4096),
  image_height integer not null check (image_height between 1 and 4096),
  catalogue_order integer not null default 100 check (catalogue_order between 0 and 9999),
  homepage_order integer not null default 100 check (homepage_order between 0 and 9999),
  featured boolean not null default false,
  published boolean not null default false,
  revision bigint not null default 1 check (revision > 0)
);

create function public.qixarc_product_advance_revision() returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.revision := old.revision + 1;
  return new;
end;
$$;
revoke all on function public.qixarc_product_advance_revision() from public;
create trigger product_advance_revision before update on public.qixarc_products
for each row execute function public.qixarc_product_advance_revision();

alter table public.qixarc_products enable row level security;
revoke all on public.qixarc_products from public, anon, authenticated;
grant select on public.qixarc_products to anon, authenticated;
grant insert (slug, title, status, category, description, homepage_summary, features, progress, note_title, note,
  links, image, image_alt, image_width, image_height, catalogue_order, homepage_order, featured, published)
  on public.qixarc_products to authenticated;
grant update (title, status, category, description, homepage_summary, features, progress, note_title, note,
  links, image, image_alt, image_width, image_height, catalogue_order, homepage_order, featured, published)
  on public.qixarc_products to authenticated;

create policy "Anyone can read published products"
on public.qixarc_products for select to anon, authenticated using (published);

create policy "Admins can read product drafts"
on public.qixarc_products for select to authenticated using (
  exists (select 1 from public.qixarc_admins where user_id = (select auth.uid()))
);

create policy "Admins can create products"
on public.qixarc_products for insert to authenticated with check (
  exists (select 1 from public.qixarc_admins where user_id = (select auth.uid()))
);

create policy "Admins can edit products"
on public.qixarc_products for update to authenticated using (
  exists (select 1 from public.qixarc_admins where user_id = (select auth.uid()))
) with check (
  exists (select 1 from public.qixarc_admins where user_id = (select auth.uid()))
);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('qixarc-product-images', 'qixarc-product-images', true, 2097152, array['image/webp']);

create policy "Admins can upload product images"
on storage.objects for insert to authenticated with check (
  bucket_id = 'qixarc-product-images'
  and name ~ '^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}\.webp$'
  and exists (select 1 from public.qixarc_admins where user_id = (select auth.uid()))
);

-- Catalogue snapshot at migration time. Existing product URLs and order are retained.
insert into public.qixarc_products (slug, title, status, category, description, homepage_summary, features, progress, note_title, note, links, image, image_alt, image_width, image_height, catalogue_order, homepage_order, featured, published)
select slug, title, status, category, description, homepage_summary, features, progress, note_title, note, links, image, image_alt, image_width, image_height, catalogue_order, homepage_order, featured, published
from jsonb_populate_recordset(null::public.qixarc_products, $products$
[
  {
    "slug": "scaler-profile",
    "title": "Scaler Profile",
    "status": "Early access scheduled",
    "category": "Messaging automation",
    "description": "A focused platform for businesses and creators to manage WhatsApp, Instagram and email conversations, capture leads and automate follow-ups.",
    "homepage_summary": "Messaging automation",
    "features": [
      "Channel replies and routing",
      "Lead tracking and customer engagement",
      "Workflow automation with human handoff"
    ],
    "progress": "See the rollout schedule below and visit the website for access.",
    "note_title": "",
    "note": "",
    "links": [
      {
        "label": "Read the product case study",
        "url": "https://kabibalansportfolio.vercel.app/scaler.html",
        "primary": false
      },
      {
        "label": "View website",
        "url": "https://www.scalerprofile.com/",
        "primary": true
      }
    ],
    "image": "/assets/scaler-profile-opt.webp",
    "image_alt": "Scaler Profile emblem",
    "image_width": 720,
    "image_height": 600,
    "catalogue_order": 10,
    "homepage_order": 10,
    "featured": true,
    "published": true
  },
  {
    "slug": "zevaris-ai",
    "title": "Zevaris AI",
    "status": "Coming soon",
    "category": "AI assistance & automation",
    "description": "An AI platform in development for businesses and individuals, bringing everyday automation, timely insights and intelligent assistance into one place.",
    "homepage_summary": "AI assistance & automation",
    "features": [
      "AI assistance for practical tasks",
      "Automation for routine work",
      "Real-time analytics and recommendations"
    ],
    "progress": "The brand and coming-soon presence are live. Work is underway on the AI, automation and analytics foundations.",
    "note_title": "",
    "note": "",
    "links": [
      {
        "label": "Read the product case study",
        "url": "https://kabibalansportfolio.vercel.app/zevaris.html",
        "primary": false
      },
      {
        "label": "Ask about this product",
        "url": "/contact/",
        "primary": false
      }
    ],
    "image": "/assets/zevaris-ai-logo-opt.webp",
    "image_alt": "Zevaris AI logo",
    "image_width": 596,
    "image_height": 329,
    "catalogue_order": 20,
    "homepage_order": 60,
    "featured": true,
    "published": true
  },
  {
    "slug": "serlow",
    "title": "Serlow",
    "status": "Play Store launch pending",
    "category": "Collaborative workspace",
    "description": "A notes and visual workspace for capturing ideas, drawing on a canvas, recording meetings and collaborating in a pixel-art workplace.",
    "homepage_summary": "Collaborative workspace",
    "features": [
      "Notes and canvas",
      "Meeting recordings",
      "A shared pixel-art workspace"
    ],
    "progress": "Android beta v1.0.10 is available from the Serlow preview site. The Google Play Store launch is pending.",
    "note_title": "",
    "note": "",
    "links": [
      {
        "label": "Read the product case study",
        "url": "https://kabibalansportfolio.vercel.app/serlow.html",
        "primary": false
      },
      {
        "label": "Scaler Profile early access",
        "url": "https://www.scalerprofile.com/",
        "primary": true
      },
      {
        "label": "View Serlow beta v1.0.10",
        "url": "https://serlow-app.vercel.app/",
        "primary": false
      }
    ],
    "image": "/assets/serlow-logo-opt.webp",
    "image_alt": "Serlow logo",
    "image_width": 608,
    "image_height": 461,
    "catalogue_order": 30,
    "homepage_order": 30,
    "featured": true,
    "published": true
  },
  {
    "slug": "decision-sphere",
    "title": "Decision Sphere",
    "status": "Coming Soon",
    "category": "Agentic AI for mobile",
    "description": "An agentic AI for mobile devices, being built to help you control your phone through voice commands or text input.",
    "homepage_summary": "Agentic AI for mobile",
    "features": [
      "Execute phone tasks from spoken or typed instructions",
      "Summarize messages and streamline everyday workflows",
      "Explore options and get support with everyday decisions"
    ],
    "progress": "Currently in development. These are planned capabilities; Decision Sphere is not yet available to use.",
    "note_title": "Your phone. Your permissions.",
    "note": "Decision Sphere is being designed around transparent, permission-based access. You choose exactly which mobile data and applications it can access.",
    "links": [
      {
        "label": "Read the product case study",
        "url": "https://kabibalansportfolio.vercel.app/decisionsphere.html",
        "primary": false
      },
      {
        "label": "Ask about this product",
        "url": "/contact/",
        "primary": false
      }
    ],
    "image": "/assets/decision-sphere-logo-opt.webp",
    "image_alt": "Decision Sphere logo",
    "image_width": 478,
    "image_height": 408,
    "catalogue_order": 40,
    "homepage_order": 40,
    "featured": true,
    "published": true
  },
  {
    "slug": "keo-library",
    "title": "KEO Library",
    "status": "Coming soon",
    "category": "Open AI resource library",
    "description": "An open AI library for people and agents to discover free resources. Find prompts, skills, apps, workflows and MCP tools for the task you’re working on.",
    "homepage_summary": "Discovery",
    "features": [
      "Prompts and reusable skills",
      "AI apps and workflows",
      "Model Context Protocol (MCP) tools"
    ],
    "progress": "Follow KEO Library for launch updates.",
    "note_title": "",
    "note": "",
    "links": [
      {
        "label": "Follow KEO Library on Instagram",
        "url": "https://www.instagram.com/keolibrary_/",
        "primary": false
      }
    ],
    "image": "/assets/keo-library-logo.webp",
    "image_alt": "KEO Library logo",
    "image_width": 1086,
    "image_height": 1448,
    "catalogue_order": 50,
    "homepage_order": 20,
    "featured": true,
    "published": true
  },
  {
    "slug": "keo-editor",
    "title": "KEO Editor",
    "status": "In development",
    "category": "Video editing",
    "description": "A video editor built in Rust. Product demos and build updates show how the editing experience is taking shape ahead of early access.",
    "homepage_summary": "Editing",
    "features": [],
    "progress": "Follow KEO Editor for demos, build updates and early access news.",
    "note_title": "",
    "note": "",
    "links": [
      {
        "label": "Follow KEO Editor on Instagram",
        "url": "https://www.instagram.com/keoeditor_/",
        "primary": false
      }
    ],
    "image": "/assets/keo-editor-logo.webp",
    "image_alt": "KEO Editor logo",
    "image_width": 1086,
    "image_height": 1448,
    "catalogue_order": 60,
    "homepage_order": 50,
    "featured": true,
    "published": true
  }
]
$products$::jsonb)
on conflict (slug) do nothing;

commit;
