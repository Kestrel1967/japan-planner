# 3.0 features on a simulated Android phone. Needs: node dev/sheet/mock4.js 8767 v29 > mock4.log   and   python3 dev/serve.py 8771   (run from the folder with mock4.log)
import asyncio, json, urllib.request
from playwright.async_api import async_playwright
K=open('mock4.log').read().split('KEY ')[1].split()[0]; B='http://localhost:8771/japan-planner/preview/'; CTL='http://localhost:8767/ctl?'
ctl=lambda q: urllib.request.urlopen(CTL+q).read().decode()
def post(o): return json.loads(urllib.request.urlopen(urllib.request.Request('http://localhost:8767/',data=json.dumps(dict(o,key=K)).encode(),method='POST')).read().decode())
def rows(name):
    c=[s for s in json.loads(ctl('dump=1')) if s['name']==name][0]['cells']; return [{h:str(v) for h,v in zip(c[0],r) if h and v!=''} for r in c[1:]]
def row(n,i): return [r for r in rows(n) if r.get('_id')==i][0]
M='https://maps.app.goo.gl/'
def add(s,i,**v): return {'sheet':s,'rid':i,'isNew':True,'v':v}
post({'action':'push','ops':[
 add('Itinerary','i1',**{'Date':'2027-04-08','Time':'14:30','Part':'Afternoon','Name':'Own walk','Type':'Own','Website':M+'gracery'}),
 add('Hotels','h1',**{'Hotel name':'Test Hotel','City':'Tokyo','Check-in':'2027-04-08','Check-out':'2027-04-12','Address (Japanese)':'〒100-0001 東京都千代田区千代田１丁目１−１ テストビル 2F'}),
 add('Places','p1',**{'Place name':'Ueno Park','City':'Tokyo','Category':'Garden / park','Planned day':'2027-04-08','Planned time':'10:00','Map link':M+'ueno','Nearest station':'Ueno'}),
 add('Food','f1',**{'Name':'Soba place','City':'Tokyo','Type':'Ramen / noodles','Planned day':'2027-04-08','Planned time':'12:30','Map link':M+'soba','Reservation needed?':'Yes'}),
 add('Food','f2',**{'Name':'No link','City':'Tokyo','Planned day':'2027-04-08','Planned time':'19:00'}),
 add('Shopping','s1',**{'Item':'Camera shop','Category':'Gifts','City':'Tokyo','Notes':M+'cam'}),
 add('Shopping','s2',**{'Item':'Chili oil','Category':'Food & snacks','City':'Tokyo'}),
 add('Attractions','a1',**{'What':'teamLab','Visit date':'2027-04-08','Time':'17:30','Where to book (link)':M+'senso','Status':'To book'}),
 add('Transport','t1',**{'From':'Mishima','To':'Kyoto','Type':'Shinkansen','Date':'2027-04-08','Departs':'11:00','Arrives':'13:00','Train name / no.':'Hikari 505'}),
 add('Flights','fl1',**{'Departure date':'2027-04-08','Airline':'Test Air','Departs (local)':'20:25','From (airport)':'CDG','To (airport)':'HND','Flight no.':'AF274','Arrival date':'2027-04-09','Arrives (local)':'17:20','Terminal':'5','Seats':'34B, 34C','Baggage allowance':'23Kg','Booking ref (PNR)':'ABC123','Status':'Paid'}),
 add('Flights','fl2',**{'Departure date':'2027-04-29','Airline':'Test Air','Departs (local)':'10:20','From (airport)':'HND','To (airport)':'CDG','Flight no.':'AF275','Terminal':'3'})]})
def ok(c,t):
    print(('ok   ' if c else 'FAIL ')+t); 
    if not c: FAILS.append(t)
FAILS=[]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--no-proxy-server']); errs=[]
        ctx=await b.new_context(viewport={'width':360,'height':740},device_scale_factor=2,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (Linux; Android 14; SM-S921B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36')
        g=await ctx.new_page(); g.on('pageerror',lambda e:errs.append(str(e)))
        T=lambda sel: g.inner_text(sel)
        toast=lambda: g.inner_text('#toast'); vis=lambda: g.is_visible('.sheetbox'); w=lambda ms: g.wait_for_timeout(ms)
        await g.goto('about:blank'); await g.goto(B); await g.click('text=Connect to our trip sheet'); await g.fill('#pass',K); await g.click('.sheetbox button.primary'); await w(500)
        ok('old layout' in await toast(),'sheet not updated yet: a clear message, no data touched')
        ctl('upgrade=1'); ctl('timer=1')
        await g.click('.sheetbox button.primary'); await g.wait_for_selector('.blocks'); await w(300)
        ok(await T('#pill')=='Saved','connects after the script update')
        chips=await g.eval_on_selector_all('.chip.sm','e=>e.map(x=>[x.innerText.split("\\n")[0].trim(),x.querySelectorAll("svg").length])'); print(chips)
        ok(all(n==1 for l,n in chips if l in('Sleeping at','Transport','Tickets to book','Spent today')),'icons on the four Days boxes')
        wd=await g.eval_on_selector_all('.rowx','e=>e.slice(1,4).map(r=>[...r.children].map(c=>Math.round(c.getBoundingClientRect().width)))'); print('widths',wd); ok(all(abs(a-b)<2 for a,b in wd),'boxes line up')
        ok(await g.evaluate("(()=>{const m=document.querySelector('.main');return m.clientHeight===m.scrollHeight})()"),'Days fits 360x740')
        await g.screenshot(path='a_days.png')
        # the driver
        await g.click('.drvbtn'); await w(150); t=await T('.driver'); ok('東京都千代田区' in t and '〒100-0001' in t and 'Test Hotel' in t and '千代田\n１丁目１−１' in t,'taxi button: tonight\'s hotel in Japanese')
        print('letters', await g.evaluate("getComputedStyle(document.querySelector('.jpbig')).fontSize")); ok(await g.evaluate("(()=>{const o=document.getElementById('overlay');return o.scrollHeight<=o.clientHeight+1&&o.scrollWidth<=o.clientWidth})()"),'driver screen fits'); await g.screenshot(path='b_driver.png')
        await g.click('text=Another place'); await w(150); t=await T('.sheetbox'); print(t.replace('\n',' | ')[:330]); await g.screenshot(path='c_pick.png')
        ok('CDG' not in t and 'Mishima' in t and 'missing' in t and 'Own walk' in t,'list: itinerary without the Paris flight, missing address marked')
        await g.click('.pmain >> text=Soba place'); await w(100); ok('千代田区\nテスト\n35.' in await T('.driver'),'address filled in from the Map link')
        await g.click('text=Another place'); await g.click('text=Another day'); await g.click('.daybtn >> nth=21'); await w(100); await g.click('.pmain >> text=HND'); await w(100); ok('羽田空港' in await T('.driver') and '第3ターミナル' in await T('.driver'),'flight from Haneda: airport and terminal in Japanese')
        await g.click('text=Another place'); await g.click('text=Search all saved places'); await g.fill('#drvsearch','camera'); await w(80); n=await g.locator('.plist .pmain').count(); ok(n==1,'search finds the camera shop'); await g.click('.plist .pmain'); await w(80); await g.click('[aria-label=Close]')
        # quick view
        await g.click('.chip.sm >> text=Transport'); await w(150); await g.click('.pmain >> text=AF274'); await w(150); t=(await T('.sheetbox')).replace('\n',' | '); print(t[:300]); await g.screenshot(path='d_flight.png')
        ok(all(x in t for x in('Test Air','Terminal','Gate','HND 17:20 (+1)')) and 'Show the driver' not in t,'flight quick view')
        ok(await T('.strip')=='Tap here to close','strip says close when nothing changed')
        await g.fill('.gate input','B22'); ok(await T('.strip')=='Tap here to save and close','strip says save after a change')
        await g.click('.strip'); await w(900); ok(row('Flights','fl1').get('Gate')=='B22','tap outside saved the gate'); ok('Undo' in await toast(),'Undo offered')
        await g.click('.undo'); await w(1200); ok('Gate' not in row('Flights','fl1'),'Undo put it back'); ok(not await vis(),'window closed after Undo')
        # shopping
        await g.click('.tab.more'); await w(120); await g.screenshot(path='e_more.png'); tints=await g.eval_on_selector_all('.gridbtn','e=>e.map(x=>x.style.background)'); ok(len(set(tints))==18,'18 different colours')
        await g.click('.gridbtn >> text=Shopping'); await w(150); await g.screenshot(path='f_shop.png'); t=await T('.main'); ok('Gift · Tokyo' in t,'old Gifts became Shop category Gift')
        pills=await g.eval_on_selector_all('.tab .ico','e=>e.filter(x=>getComputedStyle(x).backgroundColor!=="rgba(0, 0, 0, 0)").length'); ok(pills==1,'only the current section has a colour pill')
        await g.click('.cbody >> text=Camera shop'); await w(120); ok(await g.input_value('#f_Map_link')==M+'cam' and await g.input_value('#f_Notes')=='','map link moved out of Notes'); await g.screenshot(path='g_item.png')
        before=len(rows('Shopping')); await g.click('.strip'); await w(700); ok(not await vis() and row('Shopping','s1').get('Shop category')=='Gift','no change: just closes')
        await g.click('.fab'); await g.click('.strip'); await w(700); ok(len(rows('Shopping'))==before,'empty new item: nothing added')
        await g.click('.fab'); await g.fill('#f_Item','Bowl'); await g.select_option('#f_Shop_category','For me'); await g.click('.strip'); await w(900); ok(len(rows('Shopping'))==before+1,'new item saved by tapping outside')
        await g.click('.undo'); await w(1200); ok(len(rows('Shopping'))==before,'Undo removes it again')
        await g.click('.cbody >> text=Chili oil'); await g.fill('#f_Notes','x'); await g.click('.sheetbox >> text=Cancel'); await w(700); ok('Notes' not in row('Shopping','s2'),'Cancel discards')
        await g.click('.cbody >> text=Chili oil'); await g.click('.sheetbox .btn.danger'); await g.mouse.click(180,30); await w(700); ok(not await vis() and any(r['_id']=='s2' for r in rows('Shopping')),'outside a Delete question = No')
        # Android back: window -> window before it -> section -> Days -> two quick presses leave
        async def back(ms=450): await g.evaluate('history.back()'); await w(ms)
        title=lambda: g.inner_text('.top h1')
        await g.click('.cbody >> text=Chili oil'); await g.fill('#f_Notes','by back'); await back(1000); ok(not await vis() and row('Shopping','s2').get('Notes')=='by back','back in a changed form: saves and closes')
        ok('Shopping' in await title(),'and stays in the section'); await back(); ok('Days' in await title(),'back in a section: Days')
        await g.click('.dblock >> nth=1'); await w(100); await g.click('.pmain >> text=Own walk'); await w(150); t=await T('.sheetbox'); ok('Show the driver' in t,'typed-in item with a Maps link has the driver button'); await g.screenshot(path='j_own.png')
        await g.click('text=Show the driver'); await w(150); ok('東京都千代田区' in await T('.driver'),'and its Japanese address'); await back(); ok('Google Maps link' in await T('.sheetbox'),'back from the driver: the item again'); await back(); ok('Afternoon' in await T('.sheetbox') and await g.locator('.sheetbox .pmain').count()>=2,'back: the list of the afternoon'); await back(); ok(not await vis() and 'Days' in await title(),'back: Days')
        await g.click('.tab.more'); await g.click('text=Settings'); await w(100); await back(); ok('Days' in await title(),'back from Settings')
        await back(200); ok('quickly' in await toast() and 'preview' in g.url,'on Days, one press only warns'); await w(2300); await back(200); ok('preview' in g.url,'a slow second press does not leave')
        await g.touchscreen.tap(180,20); await w(200)
        # the windows fit without scrolling
        fit="(()=>{const o=document.getElementById('overlay'),b=o.querySelector('.sheetbox');return [o.scrollHeight-o.clientHeight,b.scrollHeight-b.clientHeight]})()"
        async def fits(name):
            f=await g.evaluate(fit); ok(max(f)<=1,name+' fits without scrolling '+str(f)); await g.screenshot(path='fit_'+name.split()[0]+'.png')
        for vw,vh in((360,700),(390,763)):
            await g.set_viewport_size({'width':vw,'height':vh}); await w(100)
            await g.click('.chip.sm >> text=Transport'); await w(100); await g.click('.pmain >> text=AF274'); await w(150); await fits('flight quick view %d'%vw); await back()
            await g.click('.pmain >> text=Mishima'); await w(150); await fits('train quick view %d'%vw); await back(); await g.click('text=Add to Transport'); await w(150); await fits('add-form %d'%vw); await back(); await back()
        await g.set_viewport_size({'width':360,'height':740}); await w(100)
        bar=await g.evaluate("(()=>{const m=document.querySelector('.main').getBoundingClientRect();const t=document.getElementById('toast');t.hidden=false;t.innerHTML='<span>Saved</span><button class=undo>Undo</button>';const r=t.getBoundingClientRect();t.hidden=true;return [r.bottom,m.top]})()"); ok(bar[0]<=bar[1]+1,'messages stay inside the top bar '+str(bar))
        # expense: something missing keeps the form
        await g.click('.tab[data-id=days]'); await g.click('.addexp'); await g.fill('input[data-h=Name]','Tea'); await g.click('.strip'); await w(150); ok(await vis() and 'price' in await toast(),'expense without a price: stays open and says so'); await g.fill('#f_Price','300'); await g.click('.strip'); await w(800); ok(any(r.get('Name')=='Tea' for r in rows('Expenses')),'then saves')
        # pick a saved place into a day, undo
        await g.click('[aria-label="Next day"]'); await g.click('.dblock >> nth=0'); await w(100); await g.select_option('#pick',label='teamLab · on Thu 8 Apr'); await g.click('.strip'); await w(900); ok(row('Attractions','a1')['Visit date']=='2027-04-09','picked item moved to this day'); await g.click('.undo'); await w(1200); ok(row('Attractions','a1')['Visit date']=='2027-04-08' and row('Attractions','a1').get('Time')=='17:30','Undo moves it back')
        r=[x for x in rows('Itinerary') if x.get('Source')=='Attractions:a1']; ok(len(r)==1 and r[0]['Date']=='2027-04-08' and r[0]['Map link']==M+'senso','itinerary row is right, with its map link')
        await g.click('[aria-label="Previous day"]'); await g.click('.tab.more'); await g.click('.gridbtn >> text=Itinerary'); await w(150); await g.screenshot(path='h_itin.png'); print((await T('#iday-0')).replace('\n',' | ')[:420])
        # offline
        await w(600); await g.evaluate("navigator.serviceWorker.ready.then(()=>1)"); await w(800)
        await ctx.set_offline(True); await w(200); ok((await T('#pill')).startswith('Offline · '),'label says Offline and the time')
        await g.reload(); await g.wait_for_selector('.tabs'); ok('3.1' in await g.evaluate("(async()=>(await (await fetch('app.js')).text()).match(/VERSION = '([^']*)'/)[1])()"),'opens offline'); await w(300)
        await g.click('.tab[data-id=food]'); await g.click('.cbody >> text=No link'); await g.fill('#f_Notes','typed offline'); await g.click('.strip'); await w(300); ok('waiting' in await T('#pill'),'change waits'); await g.screenshot(path='i_offline.png')
        await g.reload(); await g.wait_for_selector('.tabs'); await w(300); ok('waiting' in await T('#pill'),'still waiting after reopening offline')
        await ctx.set_offline(False); await w(1500); ok(row('Food','f2').get('Notes')=='typed offline' and await T('#pill')=='Saved','sent when internet is back')
        await g.set_viewport_size({'width':390,'height':763}); await g.click('.tab[data-id=days]'); await w(150); ok(await g.evaluate("(()=>{const m=document.querySelector('.main');return m.clientHeight===m.scrollHeight})()"),'Days fits 390x763')
        ok(not errs,'no script errors '+str(errs)); await g.set_viewport_size({'width':360,'height':740}); await g.touchscreen.tap(180,20); await w(200); await g.evaluate('setTimeout(()=>history.back(),0);setTimeout(()=>history.back(),300)'); await w(1200); ok('preview' not in g.url,'two quick presses leave the app'); await b.close(); print('FAILS',FAILS)
asyncio.run(main())
