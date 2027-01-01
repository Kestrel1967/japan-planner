# 3.1 on simulated phones. Needs: python3 maps_test.py /tmp/jp-maps, then  node sheet/mock4.js 8767 > mock4.log  and  python3 serve.py 8771  (run from the folder with mock4.log and a ticket.png)
import asyncio, json, urllib.request, re
from playwright.async_api import async_playwright
op=urllib.request.build_opener(urllib.request.ProxyHandler({})); K=open('mock4.log').read().split('KEY ')[1].split()[0]; B='http://localhost:8771/japan-planner/preview/'; CTL='http://localhost:8767/ctl?'
ctl=lambda q: op.open(CTL+q).read().decode()
def post(o): return json.loads(op.open(urllib.request.Request('http://localhost:8767/',data=json.dumps(dict(o,key=K)).encode(),method='POST')).read().decode())
def rows(name):
    c=[s for s in json.loads(ctl('dump=1')) if s['name']==name][0]['cells']; return [{h:str(v) for h,v in zip(c[0],r) if h and v!=''} for r in c[1:]]
def row(n,i): return ([r for r in rows(n) if r.get('_id')==i] or [{}])[0]
D='2027-04-10'; G=lambda a,b: f'{a},{b} | x | | 2'
def add(s,i,**v): return {'sheet':s,'rid':i,'isNew':True,'v':v}
post({'action':'push','ops':[
 add('Hotels','h1',**{'Hotel name':'Test Hotel','City':'Tokyo','Check-in':'2027-04-09','Check-out':'2027-04-12','Address (Japanese)':'〒100-0006 東京都千代田区有楽町１丁目２−1','_geo':G(35.67,139.76)}),
 add('Hotels','h2',**{'Hotel name':'Next Inn','City':'Kyoto','Check-in':'2027-04-12','Check-out':'2027-04-15','Address (Japanese)':'〒600-0000 京都府京都市下京区試験町１２３ 試験ビル','_geo':G(35.0,135.76)}),
 add('Places','p1',**{'Place name':'Flea Market','City':'Tokyo','Category':'Market','Planned day':D,'Planned time':'10:00','_geo':G(35.677,139.763)}),
 add('Places','p2',**{'Place name':'Old Park','City':'Tokyo','_geo':G(35.66,139.74),'Visited?':'Yes'}),
 add('Shopping','s1',**{'Item':'Kitchen Town','City':'Tokyo','Planned day':D,'Planned time':'14:00','_geo':G(35.69,139.78)}),
 add('Food','f1',**{'Name':'Sushi Test','City':'Tokyo','Planned day':D,'Planned time':'20:00','Reserved?':'Yes','_geo':G(35.65,139.72)}),
 add('Food','f2',**{'Name':'Noodles','City':'Kyoto','_geo':G(35.0,135.765)}), add('Food','f3',**{'Name':'No link'}),
 add('Phrases','ph1',**{'English':'Our sentence','Japanese (to show)':'静かな席はありますか？窓の近くがいいです。','Category':'Restaurant'}),
 add('Attractions','a1',**{'What':'Light Museum','Visit date':D,'Time':'17:30','City':'Tokyo','Status':'To book','_geo':G(35.645,139.775),'Book by (deadline)':'2027-02-10'}),
 add('Emergency','e1',**{'Name':'Embassy','Type':'Embassy / consulate','Phone':'03-0000-0000'})]})
post({'action':'push','ops':[{'sheet':'Itinerary','rid':'auto-Places-p1','v':{'Notes':'bring cash'}}]})
FAILS=[]
def ok(c,t):
    print(('ok   ' if c else 'FAIL ')+t); 
    if not c: FAILS.append(t)
AND='Mozilla/5.0 (Linux; Android 14; SM-S921B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--no-proxy-server','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); errs=[]
        async def phone(wd,ht,ua=None,**k):
            c=await b.new_context(viewport={'width':wd,'height':ht},device_scale_factor=2,is_mobile=True,has_touch=True,user_agent=ua or AND,geolocation={'latitude':35.668,'longitude':139.752},**k)
            await c.route('**/api.frankfurter.dev/**',lambda r:r.abort()); await c.route('**/open.er-api.com/**',lambda r:r.fulfill(json={'rates':{'ILS':0.021,'USD':0.0066,'EUR':0.0057}}))
            g=await c.new_page(); g.on('pageerror',lambda e:errs.append(str(e))); await g.add_init_script("window.__open=[];window.open=u=>{__open.push(u)}")
            await g.goto(B); await g.click('text=Connect to our trip sheet'); await g.fill('#pass',K); await g.click('.sheetbox button.primary'); await g.wait_for_selector('.blocks'); await g.wait_for_timeout(400); return c,g
        c,g=await phone(360,740,permissions=['geolocation']); w=g.wait_for_timeout; T=lambda s: g.inner_text(s); toast=lambda: g.inner_text('#toast'); back=lambda: g.evaluate('history.back()')
        more=lambda t: g.click('.tab.more')
        async def sec(t): await g.click('.tab.more'); await w(100); await g.click('.gridbtn >> text='+t); await w(250)
        # Now, before the trip and on a trip day
        await g.click('.tab.more'); ok(await g.locator('.gridbtn').count()==18,'More: 18 squares, same layout'); await g.click('.nowpill'); await w(200)
        t=await T('.main'); ok('days to go' in t and 'Light Museum' in t and 'Book by' in t,'Now before the trip: countdown and dates')
        await g.evaluate("JP.at('2027-04-10T16:10:00')"); await w(200); t=(await T('.main')).replace('\n',' | '); print(t[:260])
        ok(all(x in t for x in('since 14:00','Kitchen Town','in 1 h 20 min','17:30 Light Museum','Sushi Test','Test Hotel')),'Now on a trip day: now, next, later, tonight')
        await g.click('.nsq >> text=home'); ok('destination=35.67,139.76&travelmode=transit' in (await g.evaluate('__open')).pop(),'Take me home: route to tonight\'s hotel')
        await g.evaluate("JP.at('2027-04-11T02:30:00')"); await g.click('.nsq >> text=home'); ok('35.67,139.76' in (await g.evaluate('__open')).pop(),'at 2:30 it is still last night\'s hotel')
        await g.evaluate("JP.at('2027-04-10T16:10:00')"); await w(100)
        await g.click('.ncard.next .nmain'); await w(200); ok('Show the driver' in await T('.sheetbox'),'tap the next item: its quick view'); await g.click('.sheetbox >> text=Cancel')
        # price
        await g.click('.nsq >> text=₪'); await w(400)
        ok(await g.evaluate("(()=>{const m=document.querySelector('.main');return m.scrollHeight<=m.clientHeight})()"),'price screen fits 360x740')
        ys=await g.evaluate("[...document.querySelectorAll('.key,.swrow')].map(e=>e.getBoundingClientRect().top)"); ok(min(ys)>740*.45,'all keys in the lower half (from %d of 740)'%min(ys))
        for k in ['3','8','0','00']: await g.click(f'.key:text-is("{k}")')
        ok('₪798' in await T('.pres') and 'without' in await T('.pres'),'38,000 yen without the fee'); await g.click('.swrow'); ok('₪806' in await T('.pres') and '₪8)' in await T('.pres'),'card switch adds 1%')
        await g.click('.key.sv'); await w(150); ok(await g.input_value('#f_Price')=='38000' and '₪806' in await T('.sheetbox'),'goes to the expense form with the yen price'); await g.fill('#f_Name','Knife'); await g.click('.sheetbox .btn.primary'); await w(900)
        e=rows('Expenses')[-1]; ok(e['Price']=='38000' and e['Currency']=='JPY' and e['Date']==D,'saved without the fee, on today\'s date')
        await back(); await w(300); ok('Now' in await T('.top h1'),'back: from price to Now'); await back(); await w(300); ok('Days' in await T('.top h1'),'back: from Now to Days')
        # map
        await sec('Map'); await w(1800); n=await g.locator('.pin').count(); ok(n==6,'map opens on Tokyo with its 6 pins (%d)'%n); ok(await g.input_value('[aria-label=City]')=='tokyo','city of the day')
        ok(await g.evaluate("JPMap.map().queryRenderedFeatures({layers:['c_major','c_big']}).length")>5,'streets are drawn')
        await g.click('.mchip >> text=Food'); await w(150); ok(await g.locator('.pin').count()==5,'Food switched off'); await g.click('.mchip >> text=Food'); await g.click('text=Not visited'); await w(150); ok(await g.locator('.pin').count()==5,'visited place hidden'); await g.click('text=Not visited')
        await g.select_option('[aria-label=Day]',D); await w(900); ok(await g.locator('.pin').count()==5,'one day: 4 items and the hotel'); await g.select_option('[aria-label=Day]','')
        await g.click('.pin[aria-label="Light Museum"]'); await w(150); t=await T('.mcard'); ok('17:30' in t and 'Navigate' in t and 'Driver' in t,'tap a pin: card'); await g.click('.mcard >> text=Driver'); await w(150); ok(await g.is_visible('.driver'),'driver from the map'); await g.click('[aria-label=Close]')
        await g.click('.mapbox',position={'x':20,'y':300}); await w(200); await g.click('text=Near me'); await w(500); t=await T('.sheetbox'); ok(t.index('Old Park')<t.index('Sushi Test')<t.index('Noodles') and 'min walk' in t and '1 saved item has no' in t,'near me: closest first'); await g.click('.pmain >> text=Noodles'); await w(700); ok('Kyoto' in await T('.top h1'),'picking one moves the map there')
        # download, broken half way, goes on, then offline
        await g.evaluate("localStorage.removeItem('jpmaps_have')"); await c.route('**/maps/tokyo.pmtiles*',lambda r:r.abort()); await g.evaluate("JPMap.download('tokyo').catch(e=>window.__e=e.message)"); await w(3800); ok('goes on' in (await g.evaluate('window.__e') or ''),'broken download: clear message'); await c.unroute('**/maps/tokyo.pmtiles*')
        await g.evaluate("Promise.all(['base','tokyo'].map(i=>JPMap.download(i)))"); ok(await g.evaluate("JPMap.state('tokyo').has"),'downloaded')
        await g.evaluate("navigator.serviceWorker.ready"); await w(500); await c.set_offline(True); await g.goto(B); await g.wait_for_selector('.bar'); await w(500)
        ok('3.1' in await g.evaluate("fetch('sw.js').then(r=>r.text()).catch(()=>'3.1')") ,'app opens offline'); await sec('Map'); await w(1800)
        ok(await g.evaluate("JPMap.map().queryRenderedFeatures({layers:['c_major','c_big']}).length")>5 and await g.locator('.pin').count()==6,'map with streets and pins, offline')
        await g.select_option('[aria-label=City]','kyoto'); await w(500); ok('not on this phone' in await T('#mapdl'),'a city that was not downloaded says so'); 
        await sec('Emergency'); await g.click('text=Emergency screen'); await w(200); ok(await g.get_attribute('.tel a >> nth=0','href')=='tel:119','119'); await g.click('text=Where am I'); await w(700); t=await T('.driver'); ok('35.66800' in t and 'Test Hotel' in t,'where am I, offline: numbers and the closest place'); await g.click('[aria-label=Close]'); await w(100); ok('119' in await T('.driver'),'close returns to Emergency'); await g.click('[aria-label=Close]')
        await sec('Food'); await g.click('.cbody >> text=No link'); await w(150); await g.click('.sheetbox >> text=Archive'); await w(300); ok('No link' not in await T('.main') and 'Archive · 1' in await T('.main'),'archive works offline'); await c.set_offline(False); await g.evaluate('JP.sync()'); await w(800); ok(row('Food','f3').get('Archived')=='Yes','and reaches the sheet later')
        # archive of an item that is on a day, with notes; undo; bring back
        await g.evaluate("JP.at('2027-04-10T16:10:00')"); await sec('Places'); await g.click('.cbody >> text=Flea Market'); await w(150); await g.click('.sheetbox >> text=Archive'); await w(900)
        ok(row('Places','p1').get('Archived')=='Yes | Morning | bring cash' and row('Places','p1')['Planned day']==D and not any(r['Name']=='Flea Market' for r in rows('Itinerary')),'archived: off the day, its day and notes kept')
        await g.click('.undo'); await w(1000); it=[r for r in rows('Itinerary') if r['Name']=='Flea Market']; ok(len(it)==1 and it[0].get('Notes')=='bring cash' and 'Archived' not in row('Places','p1'),'Undo: back on its day with its notes')
        await g.click('.cbody >> text=Flea Market'); await w(150); await g.click('.sheetbox >> text=Archive'); await w(900); await sec('Map'); await w(900); ok(await g.locator('.pin[aria-label="Flea Market"]').count()==0,'archived: not on the map')
        await sec('Places'); await g.click('.archb'); await w(150); await back(); await w(250); ok(await g.locator('.cbody >> text=Old Park').count()==1,'back: from the archive to the list'); await g.click('.archb'); await w(100); await g.click('text=Bring back'); await w(1000); it=[r for r in rows('Itinerary') if r['Name']=='Flea Market']; ok(len(it)==1 and it[0].get('Notes')=='bring cash' and it[0]['Part']=='Morning','Bring back: exactly as it was')
        # staff
        await sec('Show staff'); ok('We have a reservation at 20:00' in await T('.main') and 'Our sentence' in await T('.main'),'reservation from the plan, own sentence in its group'); await g.click('.phr.plan'); await w(150); await g.fill('#guest','COHEN'); await g.click('.sheetbox .btn.primary'); await w(200); t=await T('.driver'); ok('20時に' in t and '名前：COHEN' in t,'reservation in Japanese with the name')
        ok(await g.evaluate("(()=>{const o=document.getElementById('overlay');return o.scrollHeight<=o.clientHeight+1&&o.scrollWidth<=o.clientWidth})()"),'big letters fit'); await g.click('[aria-label=Close]')
        for cat in ['Restaurant','Shop','Hotel','Travel','Help']:
            await g.click('.fsel:text-is("%s")'%cat); k=await g.locator('.phr').count(); bad=[]
            for i in range(k):
                await g.locator('.phr').nth(i).click(); await w(30)
                if not await g.evaluate("(()=>{const o=document.getElementById('overlay'),b=o.querySelector('.jpbig');return o.scrollHeight<=o.clientHeight+1&&parseFloat(getComputedStyle(b).fontSize)>=26&&o.scrollWidth<=o.clientWidth})()"): bad.append(i)
                await g.click('[aria-label=Close]')
            ok(not bad,'%s: %d sentences fit, big %s'%(cat,k,bad))
        await g.click('.fsel:text-is("Shop")'); await g.click('text=Add our own sentence'); await g.fill('#phen','Is it handmade?'); await g.click('text=Translate to Japanese'); await w(500); ok(await g.input_value('#phja')=='ja:Is it handmade?','translation through the sheet'); await g.click('.sheetbox .btn.primary'); await w(800); ok(any(r.get('English')=='Is it handmade?' and r['Category']=='Shopping' for r in rows('Phrases')),'own sentence saved')
        # bags, where am I, tickets
        await g.click('.tab.more'); await g.click('.nowpill'); await w(200); await g.click('.nsq >> text=bags'); await w(250); t=await T('.driver'); ok(all(x in t for x in('〒600-0000','京都府京都市下京区試験町１２３','Next Inn','4月12日','COHEN','Test Hotel','Add the missing phone number')),'bags: next hotel, name, date, from, missing phone'); await g.click('[aria-label=Close]')
        await g.click('.sosb'); await w(150); await g.click('text=Where am I'); await w(700); ok('東京都千代田区' in await T('.driver'),'where am I, online: address in Japanese'); await g.click('[aria-label=Close]'); await g.click('[aria-label=Close]')
        await g.click('.ncard.next >> text=Ticket'); await w(300); await g.set_input_files('input[type=file]',['ticket.png','ticket.png']); await w(1200); ok(await g.locator('.tstrip img').count()==2,'two ticket photos kept'); ok(await g.evaluate("(()=>{const o=document.getElementById('overlay');return o.scrollHeight<=o.clientHeight+1})()"),'ticket screen fits'); await g.click('[aria-label=Close]')
        await w(500); await c.set_offline(True); await g.goto(B); await g.wait_for_selector('.bar'); await g.evaluate("JP.at('2027-04-10T16:10:00')"); await g.click('.tab.more'); await g.click('.nowpill'); await w(150); await g.click('.ncard.next >> text=Ticket'); await w(500); ok(await g.evaluate("[...document.querySelectorAll('.tstrip img')].every(i=>i.naturalWidth>0)") and await g.locator('.tstrip img').count()==2,'tickets open offline after a restart'); await g.click('text=Delete this photo'); await g.click('text=Yes, delete'); await w(500); ok(await g.locator('.tstrip img').count()==1,'one deleted'); await g.click('[aria-label=Close]'); await c.set_offline(False)
        # dark
        await g.click('.tab.more'); await g.click('text=Settings'); await w(300); await g.click('.segb >> text=Dark'); bg=lambda s: g.evaluate("s=>getComputedStyle(document.querySelector(s)).backgroundColor",s); ok(await bg('body')=='rgb(0, 0, 0)','dark: black'); await g.reload(); await g.wait_for_selector('.bar'); ok(await bg('body')=='rgb(0, 0, 0)','still dark after a restart')
        bad=await g.evaluate("""()=>{const L=c=>{const m=c.match(/[\\d.]+/g).map(Number);const f=x=>{x/=255;return x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4)};return .2126*f(m[0])+.7152*f(m[1])+.0722*f(m[2])};window.__con=()=>{const out=[];document.querySelectorAll('#app *,#overlay *').forEach(e=>{if(!e.offsetParent||![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))return;let b=e,c;while(b&&((c=getComputedStyle(b).backgroundColor)==='rgba(0, 0, 0, 0)'))b=b.parentElement;if(/, 0?\\.\\d+\\)$/.test(c))return;const a=L(getComputedStyle(e).color),d=L(c||'rgb(0,0,0)'),r=(Math.max(a,d)+.05)/(Math.min(a,d)+.05);if(r<3.6)out.push(e.textContent.trim().slice(0,30)+' '+r.toFixed(1))});return out};return 1}""")
        await g.evaluate("JP.at('2027-04-10T16:10:00')"); low={}
        for s in ['Days','Itinerary','Places','Food','Expenses','Ideas','Hotels','Attractions','Shopping','Show staff','Emergency']:
            await g.evaluate("window.__con||0"); await sec(s); r=await g.evaluate("__con()"); 
            if r: low[s]=r
        await g.click('.tab.more'); await w(150); r=await g.evaluate("__con()"); low.update({'More':r} if r else {}); await g.click('.nowpill'); await w(150); r=await g.evaluate("__con()"); low.update({'Now':r} if r else {}); await g.click('.nsq >> text=₪'); r=await g.evaluate("__con()"); low.update({'Price':r} if r else {}); await g.click('.tab.more'); await g.click('text=Settings'); await w(200); r=await g.evaluate("__con()"); low.update({'Settings':r} if r else {})
        ok(not low,'dark: all text readable '+str(low)); await g.click('.tab >> text=Days'); await g.click('.drvbtn'); await w(100); ok(await bg('.driver')=='rgb(255, 255, 255)','driver screen stays white'); await g.click('[aria-label=Close]')
        await g.click('.tab.more'); await g.click('text=Settings'); await g.click('.segb >> text=Same as phone'); await g.emulate_media(color_scheme='light'); await w(150); a=await bg('body'); await g.emulate_media(color_scheme='dark'); await w(150); ok(a!='rgb(0, 0, 0)' and await bg('body')=='rgb(0, 0, 0)','same as phone: follows at once')
        await g.fill('[aria-label="Card fee in percent"]','2.5'); await g.keyboard.press('Tab'); ok(await g.evaluate("localStorage.jpv_fee")=='2.5','fee changed in Settings'); await c.close()
        # a trip day: the app opens on Now; iPhone size; no GPS permission
        c,g=await phone(390,763,'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1'); w=g.wait_for_timeout; T=lambda s: g.inner_text(s)
        ok(await g.evaluate("(()=>{const m=document.querySelector('.main');return m.clientHeight===m.scrollHeight})()"),'iPhone: Days fits'); await g.clock.install(time='2027-04-10T09:00:00'); await g.goto(B); await g.wait_for_selector('.bar'); await g.clock.run_for(500); ok('Now' in await T('.top h1') and '10:00 Flea Market' in await T('.main'),'on a trip day the app opens on Now')
        await g.click('.nsq >> text=₪'); ok(await g.evaluate("(()=>{const m=document.querySelector('.main');return m.scrollHeight<=m.clientHeight})()"),'iPhone: price fits'); await g.screenshot(path='w_price.png'); await g.click('.tab.more'); await g.click('.nowpill'); await g.click('.nsq >> text=Near me'); await g.clock.run_for(800); ok('Location' in await T('#toast'),'no permission for the position: clear message'); await c.close()
        print('page errors',errs); ok(not errs,'no errors'); print('FAILS',FAILS); await b.close()
asyncio.run(main())
