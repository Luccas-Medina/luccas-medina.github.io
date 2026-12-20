#!/usr/bin/env python3
"""Tag the site's Play links with an install referrer and rebuild sitemap.xml (#0782).

Usage (from the site root):
    python3 tools/site_links.py [--presence PATH] [--check]

1. Every href="https://play.google.com/store/apps/details?id=<pkg>" (no other
   query parameter) in index.html, contact.html, apps/*.html and guides/*.html
   gets &amp;referrer=utm_source%3Dsite%26utm_medium%3D<page>%26utm_campaign%3D<slug>.
   <page> is home, app_page, outros_apps (shared pages), guide or contact.
   <slug> is campaign_slug from app_tools/presence/presence.json (#0780) when
   --presence is given and lists the package; otherwise it is derived from
   the package id (com.foo_bar.app -> foo-bar). Links that already carry a
   query parameter (referrer, hl, gl...) are left alone, so a second run
   changes nothing. JavaScript-built links are not touched.
2. sitemap.xml lists every indexable page: the home page, apps/*.html,
   guides/*.html, the web apps (*/index.html) and the static pages. Pages
   with noindex or a meta refresh (redirect stubs) and apps/template*.html
   are left out. lastmod is the date of the file's last commit
   (git log -1 --format=%cs). priority/changefreq of pages already in the
   sitemap are kept; new pages get the defaults of their section.

--check writes nothing and exits 1 if either step would change a file.
Stdlib only.
"""
import argparse
import json
import re
import subprocess
import sys
from pathlib import Path
from xml.sax.saxutils import escape

BASE = "https://luccas-medina.github.io/"
PLAY_HREF = re.compile(
    r'href="https://play\.google\.com/store/apps/details\?id=([A-Za-z0-9_.]+)"'
)
SHARED_PAGES = {"apps/frases.html", "apps/outros-apps.html"}
STATIC_PAGES = ["about.html", "contact.html", "privacy-policy.html",
                "flip-coin-duel-privacy-policy.html", "terms.html"]
SKIP_INDEX = re.compile(r'noindex|http-equiv="refresh"', re.I)


def page_kind(rel):
    if rel == "index.html":
        return "home"
    if rel == "contact.html":
        return "contact"
    if rel.startswith("guides/"):
        return "guide"
    if rel in SHARED_PAGES:
        return "outros_apps"
    return "app_page"


def derive_slug(pkg):
    s = pkg
    if s.startswith("com."):
        s = s[4:]
    if s.endswith(".app"):
        s = s[:-4]
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def load_slugs(presence):
    if not presence:
        return {}
    data = json.loads(Path(presence).read_text(encoding="utf-8"))
    return {e["packageId"]: e["campaign_slug"] for e in data if e.get("campaign_slug")}


def link_files(root):
    files = [root / "index.html", root / "contact.html"]
    files += sorted((root / "apps").glob("*.html"))
    files += sorted((root / "guides").glob("*.html"))
    return [f for f in files if f.exists() and not f.name.startswith("template")]


def tag_links(text, kind, slugs):
    def repl(m):
        pkg = m.group(1)
        slug = slugs.get(pkg) or derive_slug(pkg)
        return ('href="https://play.google.com/store/apps/details?id=%s'
                '&amp;referrer=utm_source%%3Dsite%%26utm_medium%%3D%s'
                '%%26utm_campaign%%3D%s"' % (pkg, kind, slug))
    return PLAY_HREF.subn(repl, text)


def last_commit_date(root, rel):
    try:
        out = subprocess.run(["git", "log", "-1", "--format=%cs", "--", rel],
                             cwd=root, capture_output=True, text=True, check=True)
        return out.stdout.strip() or None
    except (OSError, subprocess.CalledProcessError):
        return None


def existing_meta(sitemap):
    meta = {}
    if not sitemap.exists():
        return meta
    for block in re.findall(r"<url>(.*?)</url>", sitemap.read_text(encoding="utf-8"), re.S):
        loc = re.search(r"<loc>(.*?)</loc>", block)
        if not loc:
            continue
        freq = re.search(r"<changefreq>(.*?)</changefreq>", block)
        prio = re.search(r"<priority>(.*?)</priority>", block)
        meta[loc.group(1)] = (freq.group(1) if freq else None,
                              prio.group(1) if prio else None)
    return meta


def default_meta(rel):
    if rel == "index.html":
        return "weekly", "1.0"
    if rel.startswith("apps/") or rel.endswith("/index.html") and not rel.startswith("guides/"):
        return "weekly", "0.8"
    if rel == "guides/index.html":
        return "weekly", "0.9"
    if rel.startswith("guides/"):
        return "monthly", "0.7"
    if "privacy" in rel or rel == "terms.html":
        return "monthly", "0.4"
    return "monthly", "0.5"


def loc_for(rel):
    if rel == "index.html":
        return BASE
    if rel == "playstore_screenshot_gen_web/index.html":
        return BASE + "playstore_screenshot_gen_web/"  # kept as already listed
    return BASE + rel


def sitemap_pages(root):
    rels = ["index.html"]
    rels += ["apps/" + p.name for p in sorted((root / "apps").glob("*.html"))
             if not p.name.startswith("template")]
    rels += ["guides/" + p.name for p in sorted((root / "guides").glob("*.html"))]
    rels += sorted(str(p.relative_to(root)) for p in root.glob("*/index.html")
                   if p.parent.name not in ("apps", "guides"))
    rels += sorted(str(p.relative_to(root)) for p in root.glob("games/*/index.html"))
    rels += [p for p in STATIC_PAGES if (root / p).exists()]
    out = []
    for rel in rels:
        text = (root / rel).read_text(encoding="utf-8", errors="replace")
        if SKIP_INDEX.search(text[:4000]):
            continue
        if rel not in out:
            out.append(rel)
    return out


def build_sitemap(root, old):
    order = {"1.0": 0, "0.9": 1, "0.8": 2, "0.7": 3, "0.5": 4, "0.4": 5}
    entries = []
    for rel in sitemap_pages(root):
        loc = loc_for(rel)
        freq, prio = old.get(loc, (None, None))
        dfreq, dprio = default_meta(rel)
        entries.append((loc, last_commit_date(root, rel), freq or dfreq, prio or dprio))
    entries.sort(key=lambda e: (order.get(e[3], 9), e[0]))
    lines = ['<?xml version="1.0" encoding="UTF-8"?>',
             '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for loc, lastmod, freq, prio in entries:
        lines.append("    <url>")
        lines.append("        <loc>%s</loc>" % escape(loc))
        if lastmod:
            lines.append("        <lastmod>%s</lastmod>" % lastmod)
        lines.append("        <changefreq>%s</changefreq>" % freq)
        lines.append("        <priority>%s</priority>" % prio)
        lines.append("    </url>")
    lines.append("</urlset>")
    return "\n".join(lines) + "\n", len(entries)


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--root", default=str(Path(__file__).resolve().parent.parent))
    ap.add_argument("--presence", help="app_tools/presence/presence.json (#0780)")
    ap.add_argument("--check", action="store_true")
    args = ap.parse_args(argv)
    root = Path(args.root)
    slugs = load_slugs(args.presence)
    changed = []
    total = 0
    for f in link_files(root):
        rel = str(f.relative_to(root)).replace("\\", "/")
        text = f.read_text(encoding="utf-8")
        new, n = tag_links(text, page_kind(rel), slugs)
        total += n
        if n:
            changed.append(rel)
            if not args.check:
                f.write_text(new, encoding="utf-8")
    sitemap = root / "sitemap.xml"
    xml, count = build_sitemap(root, existing_meta(sitemap))
    old_xml = sitemap.read_text(encoding="utf-8") if sitemap.exists() else ""
    if xml != old_xml:
        changed.append("sitemap.xml")
        if not args.check:
            sitemap.write_text(xml, encoding="utf-8")
    print("site_links: %d Play link(s) tagged in %d file(s); sitemap %d URL(s)%s"
          % (total, len([c for c in changed if c != "sitemap.xml"]), count,
             ", rewritten" if "sitemap.xml" in changed else ", unchanged"))
    if args.check and changed:
        for c in changed:
            print("  would change: " + c)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
