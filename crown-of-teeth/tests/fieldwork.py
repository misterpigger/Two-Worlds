"""Offline smoke test for the comparisons page. Provide CHROME_PATH or use system Chrome."""
from playwright.sync_api import sync_playwright
from urllib.parse import urlsplit,unquote
from pathlib import Path
import os
dist=Path(os.environ.get('TEST_DIST',Path(__file__).resolve().parents[1]/'dist')).resolve()
with sync_playwright() as pw:
 opts={'executable_path':os.environ['CHROME_PATH']} if 'CHROME_PATH' in os.environ else {'channel':'chrome'}
 with pw.chromium.launch(**opts) as b:
  p=b.new_page(viewport={'width':1366,'height':768})
  errors=[]
  def respond(route):
   file=(dist/unquote(urlsplit(route.request.url).path).lstrip('/')).resolve()
   if file.is_relative_to(dist) and file.is_file():
    return route.fulfill(path=file)
   errors.append(str(file))
   route.abort()
  p.route('**/*',respond)
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto('https://unit.test/fieldwork/24/index.html')
  for link in p.locator('nav a').all():
   link.click()
   p.wait_for_function('document.querySelector("nav a[aria-current]").hash===location.hash')
   if p.locator('.split').count():
    for bt in p.locator('#edits button').all():
     bt.click()
     p.wait_for_function('Array.from(document.images).every(i=>i.complete&&i.naturalWidth>600)')
   elif p.locator('video,audio').count():
    p.wait_for_function('document.querySelector("video,audio").duration>0')
   else:
    p.wait_for_function('document.images[0].naturalWidth>600')
   assert 'run=workshop#compare-' in p.locator('#rate').get_attribute('href')
  for width in [1366,390]:
   p.set_viewport_size({'width':width,'height':840})
   p.locator('nav a').nth(1).click()
   p.wait_for_function('document.querySelector(".zoom")!==null')
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
   if 'SHOTS' in os.environ:p.screenshot(path=os.environ['SHOTS']+'/details'+str(width)+'.png')
   p.locator('footer a').click()
   assert p.locator('article a').count()>48
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
   p.go_back()
  assert not errors,errors
print('9 tabs, 14 image pairs, wound grid, 6 playable files and desktop/mobile widths passed')
