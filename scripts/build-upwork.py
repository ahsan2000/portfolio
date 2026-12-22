#!/usr/bin/env python3
"""Build upwork.html from index.html.

Upwork does not allow sharing contact details or routing clients off the platform,
so this copy removes the email form, the résumé PDF, LinkedIn and other marketplace
links, and points every call to action at the Upwork profile instead.

Run from the repo root after editing index.html:  python3 scripts/build-upwork.py
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
UPWORK = "https://www.upwork.com/freelancers/~0110eb49d43b69795a"
s = (ROOT / "index.html").read_text()


def sub(pattern, repl, count=1, flags=re.S):
    global s
    s, n = re.subn(pattern, repl, s, count=count, flags=flags)
    if n == 0:
        sys.exit(f"build-upwork: pattern not found, index.html changed?\n  {pattern[:80]}")


def up(label, cls="", extra=""):
    c = f' class="{cls}"' if cls else ""
    return f'<a{c} href="{UPWORK}" target="_blank" rel="noopener noreferrer"{extra}>{label}</a>'


# ---- Head: page identity, no off-platform profiles ----
sub(r'<link rel="canonical" href="[^"]*">', '<link rel="canonical" href="https://ahsan2000.github.io/portfolio/upwork.html">')
sub(r'\s*<link rel="me"[^>]*>', '')
sub(r'\s*<script type="application/ld\+json">.*?</script>', '')
sub(r'<meta property="og:url" content="[^"]*">', '<meta property="og:url" content="https://ahsan2000.github.io/portfolio/upwork.html">')

# ---- Header and menu ----
sub(r'<button class="nav-cta magnetic" type="button" data-open-brief>(.*?)</button>',
    lambda m: up(m.group(1).replace('Start a project', 'Hire me on Upwork'), 'nav-cta magnetic'))
sub(r'\s*<a href="assets/Ahsan-Nawaz-DevOps-Resume\.pdf[^"]*"[^>]*>Résumé \(PDF\) ↗</a>', '')
sub(r'\s*<a href="https://www\.linkedin\.com/[^"]*"[^>]*>LinkedIn ↗</a>', '')
sub(r'<li><a href="#contact"><span>09</span>Contact</a></li>', '<li><a href="#contact"><span>09</span>Hire on Upwork</a></li>')

# ---- Work outro and service cards ----
sub(r'<button class="btn btn-primary magnetic" type="button" data-open-brief>Tell me about it <span aria-hidden="true">→</span></button>',
    up('Message me on Upwork <span aria-hidden="true">↗</span>', 'btn btn-primary magnetic'))
sub(r'<button class="stack-ask" type="button" data-open-brief="[^"]*">(.*?) <span aria-hidden="true">→</span></button>',
    lambda m: up(f'{m.group(1)} on Upwork <span aria-hidden="true">↗</span>', 'stack-ask'), count=0)
sub(r'Book the intro call on Upwork', 'Book an intro call on Upwork')

# ---- Experience: the résumé PDF carries contact details ----
sub(r'\s*<a class="btn btn-ghost magnetic" href="assets/Ahsan-Nawaz-DevOps-Resume\.pdf[^"]*"[^>]*>.*?</a>', '')

# ---- Contact: Upwork only, no form, no other platforms ----
sub(r'<p class="contact-lede">.*?</p>',
    '<p class="contact-lede">Tell me what you’re building, launching, or fixing. Send me a message on Upwork and you’ll speak directly with the engineer doing the work.</p>')
sub(r'<li><b>01</b>.*?</li>', '<li><b>01</b><span><strong>Message me on Upwork</strong>Goal, current stack, timeline — a few lines is enough.</span></li>')
sub(r'<li><b>02</b>.*?</li>', '<li><b>02</b><span><strong>I reply on Upwork</strong>To understand the scope, or set up a free 30-minute intro call through Upwork.</span></li>')
sub(r'<li><b>03</b>.*?</li>', '<li><b>03</b><span><strong>Clear Upwork proposal</strong>Scope, milestones, and pricing agreed in an Upwork contract before work starts.</span></li>')
sub(r'<div class="contact-platforms">.*?</div>\s*</div>\s*<form class="brief".*?</form>',
    '</div>\n\n        <div class="upwork-card">\n'
    '          <img class="logo-invert" src="assets/tools/upwork.svg" width="40" height="40" alt="">\n'
    '          <p class="eyebrow">Available on Upwork</p>\n'
    '          <h3>Let’s work together on Upwork.</h3>\n'
    '          <p>Invite me to your job or send a message from my profile. Contracts, payments, and messages all stay on Upwork.</p>\n'
    f'          {up("Hire me on Upwork <span aria-hidden=\"true\">↗</span>", "btn btn-primary magnetic")}\n'
    '        </div>')

# ---- Conversion layer: dock links to Upwork, no email drawer ----
sub(r'<button class="dock" type="button" data-open-brief aria-label="[^"]*">(.*?)</button>',
    lambda m: f'<a class="dock" href="{UPWORK}" target="_blank" rel="noopener noreferrer" aria-label="Hire Ahsan on Upwork">'
              + m.group(1).replace('Send a quick brief →', 'Message me on Upwork ↗') + '</a>')
sub(r'\s*<div class="drawer" id="brief-drawer".*?</form>\s*</div>\s*</div>', '')

# ---- Safety net: nothing that leaks contact details may survive ----
for bad in ('formsubmit', '@gmail', 'mailto:', 'tel:', 'linkedin.com', 'arc.dev', 'hubstaff', 'Resume.pdf', 'data-open-brief', 'productsbyahsan'):
    if bad.lower() in s.lower():
        sys.exit(f'build-upwork: "{bad}" is still in upwork.html')

(ROOT / "upwork.html").write_text(s)
print("upwork.html written")
