/* BeamerBuddy app entry. Bundled by scripts/build.mjs into one index.html. */
const $=(s,r=document)=>r.querySelector(s);
const el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e;};
const FT=3.28084, PI=Math.PI, D2R=PI/180, NITS_PER_FL=3.42626;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ============================== CATALOG ============================== */
/* Lens families. verified = throw ratios taken from a manufacturer or dealer spec listing (see src). */
const FAM={
 /* Christie: shift from each body's lens / throw-ratio (LTR) tables. Christie quotes offset in % of half the image, so values are
    halved here. Each axis is listed with the other at zero; Christie doesn't publish a combined range. Body classes (by / no keys):
    LAMP = xenon D4K / Mirage 4K25-35 / Roadie, BOX = Boxer and Mirage 304K, RGB40 = D4K40 / Mirage 4K40-RGB, HS… / GS… / CR… / M4K… below. */
 CH4K:{name:'Christie 3DLP 4K HB/UHC lenses',src:'Christie LTR tables: Griffyn 020-103422-08, 4K40-RGB 020-102973-07, Boxer / Mirage 304K 020-102164-11, D4K / Mirage lamp 020-100904-03, Roadie 4K 020-102260-01',verified:true,lenses:[
  {id:'ch4k-038',name:'0.38:1 HB fixed (UST)',min:.38,max:.38,lm:.7,note:'Christie: up to 30% brightness loss. Turn on the UST keep-out in the lens menu.',sv:[-30,42.5],sh:[-17.5,7.5],by:{BOX:{sv:[-20,27.5],sh:[-2.5,22.5]}},no:['LAMP']},
  {id:'ch4k-072',name:'0.72:1 HB/UHC fixed',min:.72,max:.72,sv:[0,0],sh:0},
  {id:'ch4k-090',name:'0.9:1 HB/UHC fixed',min:.9,max:.9,sv:[-22.5,22.5],sh:7.5,by:{LAMP:{sv:[-14.5,14.5],sh:4.5}}},
  {id:'ch4k-113131',name:'1.13–1.31:1 HB zoom (legacy)',min:1.13,max:1.31,sv:[-30,30],sh:12.5,by:{LAMP:{sv:[-28,28],sh:9.5}}},
  {id:'ch4k-113166',name:'1.13–1.66:1 HB/UHC zoom',min:1.13,max:1.66,sv:[-22.5,22.5],sh:10,no:['LAMP']},
  {id:'ch4k-131163',name:'1.31–1.63:1 HB zoom (legacy)',min:1.31,max:1.63,sv:[-40,40],sh:15,by:{LAMP:{sv:[-6.5,6.5],sh:2}}},
  {id:'ch4k-145217',name:'1.45–2.17:1 HB/UHC zoom',min:1.45,max:2.17,sv:[-27.5,27.5],sh:10,no:['LAMP']},
  {id:'ch4k-163217',name:'1.63–2.17:1 HB zoom (legacy)',min:1.63,max:2.17,sv:[-40,40],sh:15,by:{LAMP:{sv:[-6.5,6.5],sh:2}}},
  {id:'ch4k-195326',name:'1.95–3.26:1 HB/UHC zoom',min:1.95,max:3.26,sv:[-22.5,22.5],sh:15,no:['LAMP']},
  {id:'ch4k-199271',name:'1.99–2.71:1 HB zoom (legacy)',min:1.99,max:2.71,sv:[-7.5,7.5],sh:2.5,by:{LAMP:{sv:[-6.5,6.5],sh:2}}},
  {id:'ch4k-271389',name:'2.71–3.89:1 HB/UHC zoom',min:2.71,max:3.89,sv:[-22.5,22.5],sh:7.5,by:{LAMP:{sv:[-6.5,6.5],sh:2}}},
  {id:'ch4k-389543',name:'3.89–5.43:1 HB/UHC zoom',min:3.89,max:5.43,sv:[-42.5,42.5],sh:12.5,by:{LAMP:{sv:[-6.5,6.5],sh:2}}},
  {id:'ch4k-498769',name:'4.98–7.69:1 HB zoom',min:4.98,max:7.69,sv:[-45,45],sh:20,by:{LAMP:{sv:[-28,28],sh:9.5}},no:['RGB40','Griffyn 4K32-RGB']}]},
 CHILS:{name:'Christie HS lenses (140-xxx)',src:'Christie LTR tables: DWU-HS 020-103718-03, D20WU / D16WU 020-102953-06, D20HD 020-102952-05, D13WU 020-102232-03, D13HD 020-102231-03, 4K-HS 020-102940-06',verified:true,strict:true,lenses:[
  {id:'ils-038',name:'0.38:1 fixed (UST)',tr:{WU:[.38,.38],HS4K:[.553,.553]},sv:[-25,50],sh:[-2,12.5],by:{HS20WU:{sv:[-27.5,50],sh:[-14,2]},HS20HD:{sv:[-32.5,60],sh:[-7.5,3.5]},HS4K:{sv:[-70,70],sh:30}},no:['HS13WU','HS13HD'],note:'On the 4K7 / 4K10-HS this lens throws 0.55:1 and loses about 35% of the light.'},
  {id:'ils-065',name:'0.65–0.75:1 zoom',tr:{WU:[.65,.75]},sv:[-32.5,32.5],sh:15,by:{HS20WU:{sv:[-60,60],sh:25},HS20HD:{sv:[-60,60],sh:25}},no:['HS13WU','HS13HD']},
  {id:'ils-084',name:'0.84–1.02:1 zoom',tr:{WU:[.84,1.02]},sv:[-13.5,13.5],sh:5.5,by:{HS20WU:{sv:[-10.95,60],sh:25},HS20HD:{sv:[-10.95,60],sh:25},HS13WU:{sv:[-21.7,55.8],sh:[-17.65,10.55]},HS13HD:{sv:[-37.25,54.25],sh:[-21.1,14.85]}}},
  {id:'ils4k-085',name:'0.85–1.02:1 zoom (140-135100, 4K-HS)',tr:{HS4K:[.85,1.02]},sv:[-70,70],sh:30},
  {id:'ils-102',name:'1.02–1.36:1 zoom',tr:{WU:[1.02,1.36]},sv:[-13.5,13.5],sh:5.5,by:{HS20WU:{sv:[-10.95,60],sh:25},HS20HD:{sv:[-10.95,60],sh:25},HS13WU:{sv:[-33.35,55.2],sh:[-23.2,16.2]},HS13HD:{sv:[-49.25,62.05],sh:[-24.6,19.95]}}},
  {id:'ils4k-120',name:'1.20–1.73:1 zoom (140-136101, 4K-HS)',tr:{HS4K:[1.2,1.73]},sv:[-70,70],sh:30},
  {id:'ils-120',name:'1.2–1.5:1 zoom',tr:{WU:[1.2,1.5],HS4K:[1.7,2.12]},sv:[-60,60],sh:25,by:{HS13HD:{sv:[-70,70]},HS4K:{sv:[-70,70],sh:30}}},
  {id:'ils-150',name:'1.5–2.0:1 zoom',tr:{WU:[1.5,2.0],HS4K:[2.12,2.83]},sv:[-60,60],sh:25,by:{HS13HD:{sv:[-70,70]},HS4K:{sv:[-70,70],sh:30}}},
  {id:'ils-200',name:'2.0–4.0:1 zoom',tr:{WU:[2.0,4.0],HS4K:[2.83,5.66]},sv:[-60,60],sh:25,by:{HS13HD:{sv:[-70,70]},HS4K:{sv:[-70,70],sh:30}}},
  {id:'ils-400',name:'4.0–7.2:1 zoom',tr:{WU:[4.0,7.2],HS4K:[5.66,10.18]},sv:[-60,60],sh:25,by:{HS13HD:{sv:[-70,70]},HS4K:{sv:[-70,70],sh:30}}},
  {id:'ils-720',name:'7.2–10.8:1 zoom',tr:{WU:[7.2,10.8]},sv:[-60,60],sh:25,no:['HS13WU','HS13HD']}]},
 CHILS1:{name:'Christie ILS1 lenses (118-xxx: Crimson, M 4K RGB)',src:'Christie LTR tables: Crimson / Mirage HD 020-102880-04 (Crimson WU assumed the same), M 4K RGB 020-103495-05',verified:true,lenses:[
  {id:'ils1-037',name:'0.37:1 UST',min:.37,max:.37,sv:[-67.5,50.95],sh:[-40,23.55],by:{M4K:{sv:[-64,64],sh:36},M4KP:{sv:[-62,62],sh:30}}},
  {id:'ils1-067',name:'0.67:1 fixed',min:.67,max:.67,sv:[-17.5,17.5],sh:6,by:{M4KP:{sv:[-11,11],sh:4.5}}},
  {id:'ils1-067u',name:'0.67:1 fixed UHC',min:.67,max:.67,sv:[-17.5,17.5],sh:6,by:{M4KP:{sv:[-11,11],sh:4.5}},no:['CRHD','CRWU']},
  {id:'ils1-080',name:'0.80–1.16:1 zoom',min:.8,max:1.16,sv:[-55,57],sh:[-16,19],by:{M4K:{sv:[-64,64],sh:36},M4KP:{sv:[-47.5,47.5],sh:21.5}}},
  {id:'ils1-080u',name:'0.80–1.16:1 UHC zoom',min:.8,max:1.16,sv:[-55,55],sh:17.5,by:{M4KP:{sv:[-50,50],sh:16}},no:['CRHD','CRWU']},
  {id:'ils1-110',name:'1.1:1 fixed',min:1.1,max:1.1,sv:[-60,60],sh:21,by:{M4K:{sv:[-64,64],sh:36},M4KP:{sv:[-57,57],sh:27.5}}},
  {id:'ils1-116',name:'1.16–1.49:1 zoom',min:1.16,max:1.49,sv:[-51,51],sh:20,by:{M4K:{sv:[-64,64],sh:36},M4KP:{sv:[-41,41],sh:19}}},
  {id:'ils1-128u',name:'1.28–1.87:1 UHC zoom',min:1.28,max:1.87,sv:[-64,64],sh:29,by:{M4KP:{sv:[-45,45],sh:21}},no:['CRHD','CRWU']},
  {id:'ils1-140',name:'1.4–1.8:1 zoom',min:1.4,max:1.8,sv:[-60,60],sh:21,by:{M4K:{sv:[-64,64],sh:36},M4KP:{sv:[-57,57],sh:27.5}}},
  {id:'ils1-180',name:'1.8–2.6:1 zoom',min:1.8,max:2.6,sv:[-60,60],sh:21,by:{M4K:{sv:[-64,64],sh:36},M4KP:{sv:[-57,57],sh:27.5}}},
  {id:'ils1-260',name:'2.6–4.1:1 zoom',min:2.6,max:4.1,sv:[-60,60],sh:21,by:{M4K:{sv:[-64,64],sh:36},M4KP:{sv:[-57,57],sh:27.5}}},
  {id:'ils1-410',name:'4.1–6.9:1 zoom',min:4.1,max:6.9,sv:[-60,60],sh:21,by:{M4K:{sv:[-64,64],sh:36},M4KP:{sv:[-57,57],sh:27.5}}},
  {id:'ils1-690',name:'6.9–10.4:1 zoom',min:6.9,max:10.4,sv:[-60,60],sh:21,by:{M4K:{sv:[-64,64],sh:36},M4KP:{sv:[-57,57],sh:27.5}}}]},
 CHGS:{name:'Christie GS Series lenses',src:'Christie LTR tables: DWU1400 / 1100 / 880-GS 020-103715-04, DWU1075 020-102672-04, DWU850 020-102325-04, DHD1075 020-102673-04, DHD850 020-102324-02, DWU599 020-102523-01, DHD599 020-102524-01',verified:true,sv:[-50,50],sh:15,by:{GSOHD:{sv:[-60,60]},GS599HD:{sv:[-60,60]}},lenses:[
  {id:'gs-036',name:'0.36:1 fixed (UST)',min:.36,max:.36,sv:false,sh:false,no:['GS599','GS599HD'],note:'No lens shift; Christie doesn’t list its built-in offset, so it isn’t limited here.'},
  {id:'gs-037',name:'0.37–0.4:1 UST 90° (table/ceiling)',min:.37,max:.40,sh:10,no:['GSO','GSOHD','GS599','GS599HD']},
  {id:'gs-065',name:'0.65–0.75:1 zoom',min:.65,max:.75,no:['GS599','GS599HD']},
  {id:'gs-075',name:'0.75–0.95:1 zoom',min:.75,max:.95},
  {id:'gs-095',name:'0.95–1.22:1 zoom',min:.95,max:1.22},
  {id:'gs-122',name:'1.22–1.52:1 zoom',min:1.22,max:1.52},
  {id:'gs-152',name:'1.52–2.89:1 zoom',min:1.52,max:2.89},
  {id:'gs-290',name:'2.90–5.50:1 zoom',min:2.9,max:5.5}]},
 /* Barco: shift and image-circle data from Barco's Lens Calculator (lenscalculator.barco.com). Barco quotes shift in % of half the
    image, so its values are halved here. D = lens image circle in mm: the chip's corners must stay inside it, so full V and full H
    can't be used together. Throw ratios differ by chip (tr keys = body chip class); lenses with no ratio for a body don't fit it. */
 BTLD:{name:'Barco TLD+ lenses',src:'Barco Lens Calculator; UDX / HDX spec sheets and manuals',verified:true,strict:true,sv:[-50,65],sh:15,by:{HDF:{sv:[-15,60],sh:20},HDX:{sv:[-15,60],sh:20}},lenses:[
  {id:'tld-ust',name:'TLD+ 0.37:1 UST 90° (R9801661)',tr:{WU:[.39,.39],WQ:[.42,.42],N4K:[.36,.36]},sv:[-50,65],sh:[-5,10],by:{UDM:{sv:[-75,80],sh:30},QDX:{sv:[-75,80],sh:30}},note:'Periscope lens: the image leaves at 90°, to the left seen from behind in a table mount. H shift is one-sided on UDX / HDX / HDF.'},
  {id:'tld-065',name:'TLD+ 0.65–0.85:1 (R9862001)',tr:{WU:[.67,.88],WQ:[.71,.93],N4K:[.63,.83]},sv:[-50,55],sh:5,by:{UDM:{sv:[-50,65],sh:10},QDX:{sv:[-50,65],sh:10}}},
  {id:'tld-073',name:'TLD+ 0.73:1 fixed (R9862000 / HDX–HDF R9842041)',tr:{WU:[.73,.73]},sv:[-15,17.5],sh:10,by:{HDF:{sv:[-17.5,17.5],sh:10},HDX:{sv:[-17.5,17.5],sh:10}}},
  {id:'tld-080',name:'TLD+ Ultra 0.8–1.16:1 (R9801414)',tr:{WU:[.86,1.25],WQ:[.93,1.33],N4K:[.81,1.17]},sv:[-50,50],sh:15,by:{HDF:{sv:[-15,50],sh:20},HDX:{sv:[-15,50],sh:20}}},
  {id:'tld-116',name:'TLD+ 1.25–1.6:1 (R9862005)',tr:{WU:[1.17,1.5],WQ:[1.25,1.6],N4K:[1.1,1.41]}},
  {id:'tld-120',name:'TLD+ 1.2:1 fixed (R9840775)',tr:{WU:[1.2,1.2]},by:{HDX:{sv:[-15,55],sh:20}}},
  {id:'tld-150',name:'TLD+ 1.5–2.0:1 (R9862010)',tr:{WU:[1.39,1.89],WQ:[1.49,2.03],N4K:[1.3,1.77]}},
  {id:'tld-200',name:'TLD+ 2.0–2.8:1 (R9862020)',tr:{WU:[1.89,2.55],WQ:[2.02,2.73],N4K:[1.77,2.39]}},
  {id:'tld-280',name:'TLD+ 2.8–4.5:1 (R9862030)',tr:{WU:[2.56,4.13],WQ:[2.74,4.43],N4K:[2.4,3.87]}},
  {id:'tld-450',name:'TLD+ 4.5–7.5:1 (R9862040)',tr:{WU:[4.12,6.97],WQ:[4.42,7.46],N4K:[3.86,6.53]}},
  {id:'tld-750',name:'TLD+ 7.5–11.2:1 (R9829997)',tr:{WU:[6.92,10.21],WQ:[7.41,11.03],N4K:[6.49,9.57]}}]},
 BG:{name:'Barco G lenses (G50 / G60 / G62)',src:'Barco Lens Calculator; G62 installation manual lens table',verified:true,sv:[-50,50],sh:15,D:23.5,lenses:[
  {id:'g-036',name:'G UST 0.36:1 rear (R9801785)',min:.36,max:.36,base:92,sv:[-1,1],sh:0,D:0,no:['G50'],note:'Rear-projection UST with a fixed offset: the image centre sits about 92% of the image height above the lens axis. Not for the G50.'},
  {id:'g-037',name:'G UST 90° 0.37–0.4:1 (R9801830)',min:.37,max:.40,sv:[-60,60],sh:20,D:25},
  {id:'g-065',name:'G short throw 0.65–0.75:1 (R9802300)',min:.65,max:.75,sv:[-60,60],sh:20,D:25.2},
  {id:'g-075',name:'G short throw 0.75–0.95:1 (R9801840)',min:.75,max:.95},
  {id:'g-095',name:'G wide zoom 0.95–1.22:1 (R9832755)',min:.95,max:1.22},
  {id:'g-122',name:'G standard 1.22–1.52:1 (R9801784)',min:1.22,max:1.52},
  {id:'g-152',name:'G long zoom 1.52–2.92:1 (R9832756)',min:1.52,max:2.92},
  {id:'g-290',name:'G ultra long 2.90–5.50:1 (R9832778)',min:2.9,max:5.5}]},
 BGC:{name:'Barco GC lenses (G100)',src:'Barco Lens Calculator',verified:true,sv:[-60,60],sh:25,D:35.5,lenses:[
  {id:'gc-038',name:'FLDX 0.38:1 UST (R9801832)',min:.38,max:.38,sv:[-60,45],sh:[0,25],D:35.8,note:'Needs the FLDX adapter and a lens support. H shift goes one way only.'},
  {id:'gc-065',name:'GC 0.65–0.75:1 (R9802188)',min:.65,max:.75,sv:[-51,51],sh:24,D:33.7},
  {id:'gc-084',name:'GC 0.84–1.02:1 (R9802181)',min:.84,max:1.02,sv:[-37,37],sh:13,D:30.9},
  {id:'gc-102',name:'GC 1.02–1.36:1 (R9802182)',min:1.02,max:1.36,sv:[-41,41],sh:15,D:31.7},
  {id:'gc-120',name:'GC 1.2–1.5:1',min:1.2,max:1.5},
  {id:'gc-150',name:'GC 1.5–2.0:1',min:1.5,max:2.0},
  {id:'gc-200',name:'GC 2.0–4.0:1',min:2.0,max:4.0},
  {id:'gc-400',name:'GC 4.0–7.2:1',min:4.0,max:7.2},
  {id:'gc-720',name:'GC 7.2–10.8:1',min:7.2,max:10.8}]},
 BILD:{name:'Barco ILD lenses (I600)',src:'Barco Lens Calculator',verified:true,sv:[-55,55],sh:15,lenses:[
  {id:'ild-037',name:'ILD 0.37:1 UST (R9803077)',min:.37,max:.37},
  {id:'ild-050',name:'ILD 0.5:1 UST (R9803076)',min:.5,max:.5},
  {id:'ild-065',name:'ILD 0.65–0.8:1 (R9803072)',min:.65,max:.8},
  {id:'ild-080',name:'ILD 0.8–1.0:1 (R98030711)',min:.8,max:1.0,sv:[-40,55]},
  {id:'ild-100',name:'ILD 1.0–1.4:1 (R9803070)',min:1.0,max:1.4},
  {id:'ild-140',name:'ILD 1.4–2.1:1 (R9803061)',min:1.4,max:2.1},
  {id:'ild-210',name:'ILD 2.1–4.0:1 (R9803075)',min:2.1,max:4.0},
  {id:'ild-400',name:'ILD 4.0–7.4:1 (R9803073)',min:4.0,max:7.4}]},
 BF:{name:'Barco FLD+ / FLDX / GLD lenses (F-series)',src:'Barco Lens Calculator (ratios and shift per body: F70 / F90 4K, F70 / F90 WUXGA, F80)',verified:true,strict:true,lenses:[
  {id:'f-ust',name:'FLDX UST 90° 0.38:1 (R9801832)',tr:{F4K:[.38,.38],FW:[.38,.38],F80:[.54,.54]},by:{F4K:{sv:[-72.5,72.5],sh:35,D:35.8},FW:{sv:[-60,60],sh:27.5,D:35.8},F80:{sv:[-62.5,62.5],sh:26.5,D:25.25}}},
  {id:'f-065',name:'FLD+/FLDX 0.65:1 fixed (EN47/67)',tr:{F4K:[.61,.61],FW:[.57,.57]},note:'Heavy; needs lens support',by:{F4K:{sv:[-39.5,39.5],sh:18,D:29},FW:{sv:[-28,28],sh:12.5,D:29}}},
  {id:'f-080',name:'FLD+ 0.80:1 fixed (EN42)',tr:{F4K:[.8,.8],FW:[.75,.75]},by:{F4K:{sv:[-1.5,1.5],sh:.5},FW:{sv:[0,0],sh:0}},note:'Effectively no lens shift on F70 / F90.'},
  {id:'f-gld037',name:'GLD UST 90° 0.37–0.40:1 (R9409803)',tr:{F80:[.37,.40]},sv:[-67.5,67.5],sh:25},
  {id:'f-gld085',name:'GLD 0.8–1.06:1 (R98017241)',tr:{F80:[.8,1.06]},sv:[-51,51],sh:22.5,D:23.57},
  {id:'f-gld106',name:'GLD 1.0–1.43:1 (R98017221)',tr:{F80:[1.0,1.43]},sv:[-56,56],sh:25,D:24.27},
  {id:'f-gld143',name:'GLD 1.35–2.12:1 (R98017201)',tr:{F80:[1.35,2.12]},sv:[-50,50],sh:22.5,D:23.43},
  {id:'f-gld212',name:'GLD 2.0–3.18:1 (R98017211)',tr:{F80:[2.0,3.18]},sv:[-56,56],sh:25,D:24.27},
  {id:'f-120',name:'FLD+/FLDX 1.20–1.70:1 (EN43/63)',tr:{F4K:[1.2,1.7],FW:[1.12,1.58]},by:{F4K:{sv:[-58.5,58.5],sh:28,D:32.6},FW:{sv:[-47,47],sh:22,D:32.6}}},
  {id:'f-170',name:'FLD+/FLDX 1.7–2.5:1 (EN41/61)',tr:{F4K:[1.7,2.5],FW:[1.58,2.33],F80:[2.25,3.3]},by:{F4K:{sv:[-72,72],sh:35.5,D:35.3},FW:{sv:[-60,60],sh:29,D:35.3},F80:{sv:[-62.5,62.5],sh:26.5,D:25.25}}},
  {id:'f-250',name:'FLD+ 2.50–4.60:1 (EN44)',tr:{F4K:[2.5,4.6],FW:[2.33,4.3],F80:[3.3,6.08]},note:'Barco: brightness limited to 8,000 lm with this lens',by:{F4K:{sv:[-72,72],sh:35.5},FW:{sv:[-60,60],sh:29},F80:{sv:[-62.5,62.5],sh:26.5,D:25.25}}},
  {id:'f-380',name:'FLD 3.8–6.5:1 (EN16)',tr:{F4K:[4.07,6.95],FW:[3.8,6.5],F80:[5.37,9.19]},by:{F4K:{sv:[-81.5,81.5],sh:41,D:37.2},FW:{sv:[-69,69],sh:34,D:37.2},F80:{sv:[-62.5,62.5],sh:26.5,D:25.25}}},
  {id:'f-650',name:'FLDX 6.5–9.0:1 (EN69)',tr:{F4K:[6.06,8.93],FW:[6.5,9.01],F80:[9.19,12.73]},by:{F4K:{sv:[-61.5,61.5],sh:30,D:33.19},FW:{sv:[-50,50],sh:23.5,D:33.19},F80:{sv:[-62.5,62.5],sh:26.5,D:25.25}}}]},
 BQLS2:{name:"BenQ LS2 lenses (LU9235 / LU9245 / LU9255)",src:"BenQ LU9235 / LU9245 spec pages and LU9255 datasheet; lens codes cross-checked with ProjectorCentral",verified:true,lenses:[
  {id:"ls2st3",name:"LS2ST3 Wide Fix (fixed)",min:0.77,max:0.77},
  {id:"ls2st2",name:"LS2ST2 Short Throw zoom (5A.JK337.001)",min:0.77,max:1.1,sv:[-15,55],sh:5},
  {id:"ls2st1",name:"LS2ST1 Wide Zoom (5J.JDH37.011)",min:1.1,max:1.3,sv:[-15,55],sh:5},
  {id:"ls2st4",name:"LS2ST4 Semi Throw zoom (5A.JK337.011)",min:1.25,max:1.6,sv:[-15,55],sh:5},
  {id:"ls2sd2",name:"LS2SD2 Standard zoom (5J.JEN37.001)",min:1.54,max:1.93,sv:[-15,55],sh:5},
  {id:"ls2lt1",name:"LS2LT1 Semi Long zoom (5J.JDH37.032)",min:1.93,max:2.9,sv:[-15,55],sh:5},
  {id:"ls2lt2",name:"LS2LT2 Long Zoom (5J.JDH37.041)",min:3,max:5,sv:[-15,55],sh:5}]},
 BQLS1:{name:"BenQ LS1 lenses (LU9715 / LU9915)",src:"BenQ LU9715 / LU9915 spec pages; ProjectorCentral lens pages",verified:true,lenses:[
  {id:"ls1st4",name:"LS1ST4 Ultra Short Throw fixed (5J.JCY37.001)",min:0.38,max:0.38,base:56.5,note:"UST lens; image centre sits 56.5% of image height above the lens axis",sv:[-3,7],sh:5},
  {id:"ls1st3",name:"LS1ST3 Wide Fixed (5J.JAM37.011)",min:0.76,max:0.76,sv:[0,0],sh:0},
  {id:"ls1st2",name:"LS1ST2 Ultra Wide Zoom (5J.JAM37.061)",min:0.75,max:0.93,sv:[0,50],sh:6.7},
  {id:"ls1st1",name:"LS1ST1 Wide Zoom (5J.JAM37.021)",min:1.25,max:1.79,sv:[0,50],sh:10},
  {id:"ls1sd",name:"LS1SD Standard Zoom (5J.JAM37.001)",min:1.73,max:2.27,sv:[0,50],sh:10},
  {id:"ls1lt1",name:"LS1LT1 Semi Long Zoom (5J.JAM37.051)",min:2.22,max:3.67,sv:[0,50],sh:10},
  {id:"ls1lt2",name:"LS1LT2 Long Zoom 1 (5J.JAM37.031)",min:3.58,max:5.38,sv:[0,50],sh:10},
  {id:"ls1lt3",name:"LS1LT3 Long Zoom 2 (5J.JAM37.041)",min:5.31,max:8.26,sv:[0,50],sh:10}]},
 BQLS1A:{name:"BenQ LS1 \u201cA\u201d lenses (LU9750 / LU9800)",src:"BenQ LU9750 / LU9800 spec pages",verified:true,lenses:[
  {id:"ls1st4",name:"LS1ST4 Ultra Short Throw fixed (5J.JCY37.001)",min:0.38,max:0.38,base:56.5,note:"UST lens; image centre sits 56.5% of image height above the lens axis",sv:[-3,7],sh:5},
  {id:"ls1st3a",name:"LS1ST3A Short Throw zoom (5J.JPN37.001)",min:0.77,max:1.1,sv:[-15,55],sh:5},
  {id:"ls1st2a",name:"LS1ST2A Wide Zoom 2 (5J.JPN37.002)",min:1.1,max:1.3,sv:[-15,55],sh:5},
  {id:"ls1st1a",name:"LS1ST1A Wide Zoom 1 (5J.JPN37.003)",min:1.25,max:1.6,sv:[-15,55],sh:5},
  {id:"ls1sda",name:"LS1SDA Standard zoom (5J.JPN37.004)",min:1.54,max:1.93,sv:[-15,55],sh:5},
  {id:"ls1lt0",name:"LS1LT0 Semi Long zoom (5J.JPN37.005)",min:1.93,max:2.9,sv:[-15,55],sh:5},
  {id:"ls1lt1",name:"LS1LT1 Semi Long Zoom (5J.JAM37.051)",min:2.22,max:3.67,sv:[0,50],sh:10},
  {id:"ls1lt2",name:"LS1LT2 Long Zoom 1 (5J.JAM37.031)",min:3.58,max:5.38,sv:[0,50],sh:10},
  {id:"ls1lt3",name:"LS1LT3 Long Zoom 2 (5J.JAM37.041)",min:5.31,max:8.26,sv:[0,50],sh:10}]}
};
/* [maker, series, model, lumens, native w, native h, technology, lens family, extra] */
const RAW=[
 ['Christie','Griffyn','Griffyn 4K50-RGB',50000,4096,2160,'3DLP RGB pure laser','CH4K',{ks:{m:"warp",c:1,t:"Datasheet: 'Warping and blending standard • Christie Twist™ / optional • Twist Premium and Twist Pro'; 'Expertly warp and blend multi-projector arrays with built-in Christie Twist™'. TruLife+ User Guide (applies to Griff",src:"https://www.christiedigital.com/globalassets/resources/public/Griffyn-4K50-RGB-data-sheet.pdf ; TruLife+ User Guide 020-103315-22 https://www.christiedigital.com/globalassets/resources/public/020-103315-22-Christie-LIT-MAN-USR-TruLifePlus.pdf"}}],
 ['Christie','Griffyn','Griffyn 4K35-RGB',36000,4096,2160,'3DLP RGB pure laser','CH4K',{ks:{m:"warp",c:1,t:"Datasheet: 'Warping and blending standard • Christie Twist™ • Christie Mystique™ Lite (complimentary software download) / optional • Twist Premium and Twist Pro'. TruLife+ User Guide (applies to Griffyn Series): Manual: ",src:"https://www.christiedigital.com/globalassets/resources/public/Griffyn-4K35-RGB-data_sheet.pdf ; TruLife+ User Guide 020-103315-22 https://www.christiedigital.com/globalassets/resources/public/020-103315-22-Christie-LIT-MAN-USR-TruLifePlus.pdf"}}],
 ['Christie','Griffyn','Griffyn 4K32-RGB',31000,4096,2160,'3DLP RGB pure laser','CH4K',{ks:{m:"warp",c:1,t:"Datasheet CD4234: 'Warping and blending standard • Christie Twist™ ... optional • Christie Twist Premium and Twist Pro'; 'Christie Twist — Built-in image warping and multi-projector blending software'. TruLife+ User Guid",src:"https://www.christiedigital.com/globalassets/resources/public/Griffyn-4k32-RGB-Datasheet.pdf ; TruLife+ User Guide 020-103315-22 https://www.christiedigital.com/globalassets/resources/public/020-103315-22-Christie-LIT-MAN-USR-TruLifePlus.pdf"},dis:'end of production May 2023'}],
 ['Christie','M 4K RGB','M 4K25 RGB',25000,4096,2160,'3DLP RGB pure laser','CHILS1',{ks:{m:"warp",c:1,t:"Datasheet CD127102 (M 4K25 RGB / M 4K+25 RGB): 'User controlled warping and blending standard • Christie Twist™ (complimentary software download) / optional • Twist Premium and Twist Pro'. TruLife+ User Guide (applies to",src:"https://www.christiedigital.com/globalassets/resources/public/M-4K25-RGB-datasheet.pdf ; TruLife+ User Guide 020-103315-22 https://www.christiedigital.com/globalassets/resources/public/020-103315-22-Christie-LIT-MAN-USR-TruLifePlus.pdf"}}],
 ['Christie','M 4K RGB','M 4K+25 RGB',25000,4096,2160,'3DLP RGB pure laser','CHILS1',{ks:{m:"warp",c:1,t:"Datasheet CD127102 (M 4K25 RGB / M 4K+25 RGB): 'User controlled warping and blending standard • Christie Twist™ (complimentary software download) / optional • Twist Premium and Twist Pro'. TruLife+ User Guide (applies to",src:"https://www.christiedigital.com/globalassets/resources/public/M-4K25-RGB-datasheet.pdf ; TruLife+ User Guide 020-103315-22 https://www.christiedigital.com/globalassets/resources/public/020-103315-22-Christie-LIT-MAN-USR-TruLifePlus.pdf"}}],
 ['Christie','D4K / Mirage','D4K40-RGB',40000,4096,2160,'3DLP RGB pure laser','CH4K',{ks:{m:"warp",c:1,t:"Datasheet CD3926: 'Warping and blending standard • Christie Twist™ / optional • Christie Twist Premium and Twist Pro • Christie Mystique® • Christie Guardian'. 4K40-RGB User Guide 020-102958-05 (D4K40-RGB, Roadie 4K40-RG",src:"https://www.christiedigital.com/globalassets/resources/public/christie-d4k40-rgb-datasheet.pdf ; 4K40-RGB User Guide 020-102958-05 https://www.christiedigital.com/globalassets/resources/public/020-102958-05-Christie-LIT-MAN-USR-4K40-RGB.pdf"},dis:'end of production May 2023'}],
 ['Christie','D4K / Mirage','Mirage 4K40-RGB',40000,4096,2160,'3DLP RGB pure laser','CH4K',{ks:{m:"warp",t:"Datasheet CD3958: 'Warping and blending standard • Christie Twist™ / optional • Christie Twist Premium and Twist Pro • Christie Mystique® • Christie Guardian'; 'Christie Twist — Built-in image warping and multi-projector",src:"https://www.christiedigital.com/globalassets/resources/public/christie-mirage-d4k40-rgb-datasheet.pdf"},dis:'end of production May 2023'}],
 ['Christie','D4K / Mirage','Mirage 4K35',35000,4096,2160,'3DLP lamp','CH4K',{ks:{m:"warp",t:"Mirage 4K Datasheet (Mirage 4K25/4K35, 3689 Nov 13): 'Accessories standard • Christie Twist™ software3' ... '3 Christie Twist/Twist Pro warp/blend/scale functionality is included in hardware, but not available until new ",src:"https://www.christiedigital.com/globalassets/resources/public/mirage-4k-datasheet.pdf ; Mirage 4K35 User Manual 020-101377-03 https://www.christiedigital.com/globalassets/resources/public/020-101377-03-christie-lit-man-usr-mirage-4k35.pdf"}}],
 ['Christie','D4K / Mirage','Mirage 304K',30000,4096,2160,'3DLP lamp','CH4K',{ks:{m:"warp",c:1,t:"Product page: 'Built-in warp and blend functionality with Christie Twist.' Mirage 304K User Guide 020-101778-15: 'Built in warp and blend of projected images'; Manual: 'To correct the shape of a keystoned image, use the ",src:"https://www.christiedigital.com/products/end-of-support/projectors/mirage-304k ; Mirage 304K User Guide 020-101778-15 https://www.christiedigital.com/globalassets/resources/public/020-101778-15-Christie-LIT-MAN-USR-Mirage-304K.pdf"},dis:'end of production October 2022'}],
 ['Christie','D4K / Mirage','Mirage 4K25',25000,4096,2160,'3DLP lamp','CH4K',{ks:{m:"warp",t:"Mirage 4K Datasheet (Mirage 4K25/4K35, 3689 Nov 13): 'Accessories standard • Christie Twist™ software3' ... '3 Christie Twist/Twist Pro warp/blend/scale functionality is included in hardware, but not available until new ",src:"https://www.christiedigital.com/globalassets/resources/public/mirage-4k-datasheet.pdf ; Mirage 4K25 User Manual 020-101361-02 https://www.christiedigital.com/globalassets/resources/public/020-101361-02-christie-lit-man-usr-mirage-4k25.pdf"}}],
 ['Christie','D4K / Mirage','D4K35',35000,4096,2160,'3DLP lamp','CH4K',{ks:{m:"none",t:"Needs an option or external processor: Christie D4K25/D4K35 brochure: 'The optional Christie Twist™ 4K offers the ability to warp, blend and color match multiple Christie 4K projectors... Christie Twist 4K includes quad ",src:"https://www.christiedigital.com/globalassets/resources/public/christie-d4k25-and-d4k35-brochure.pdf"},dis:'replaced by the D4K3560'}],
 ['Christie','D4K / Mirage','D4K25',25000,4096,2160,'3DLP lamp','CH4K',{ks:{m:"none",t:"Needs an option or external processor: Christie D4K25/D4K35 brochure: 'The optional Christie Twist™ 4K offers the ability to warp, blend and color match multiple Christie 4K projectors... Christie Twist 4K includes quad ",src:"https://www.christiedigital.com/globalassets/resources/public/christie-d4k25-and-d4k35-brochure.pdf"},dis:'replaced by the D4K2560'}],
 ['Christie','Roadie','Roadie 4K45',45000,4096,2160,'3DLP lamp','CH4K',{ks:{m:"warp",t:"Roadie 4K Series datasheet (Roadie 4K35 / 4K45, 4004 Jan 15): 'the Christie Roadie 4K35 and Roadie 4K45 feature industry-leading Christie TruLife™ electronics ... and built-in image warping and blending.' Roadie 4K45 Ins",src:"https://www.christiedigital.com/globalassets/resources/public/chri4004_roadie_4k_series_datasheet_jan-15_en.pdf ; Roadie 4K45 manual 020-101676-04 https://www.christiedigital.com/globalassets/resources/public/020-101676-04-christie-lit-man-user-roadie-4k45.pdf"}}],
 ['Christie','Roadie','Roadie 4K35',35000,4096,2160,'3DLP lamp','CH4K',{ks:{m:"warp",t:"Roadie 4K Series datasheet (Roadie 4K35 / 4K45, 4004 Jan 15): 'the Christie Roadie 4K35 and Roadie 4K45 feature industry-leading Christie TruLife™ electronics ... and built-in image warping and blending.'",src:"https://www.christiedigital.com/globalassets/resources/public/chri4004_roadie_4k_series_datasheet_jan-15_en.pdf"}}],
 ['Christie','Roadie','Roadie 4K25',25000,4096,2160,'3DLP lamp','CH4K',{ks:{m:"warp",tp:1,t:"Press release (InfoComm 2014) reproduced by SVC: the Christie TruLife platform includes 'built-in image warping and blending'; 'Built in Twist and Warp allows pixels to be mapped onto any projection surface.' Christie's ",src:"https://www.svconline.com/the-wire/christie-introduces-ruggedized-roadie-4k25-and-4k35-3-chip-dlp-infocomm-2014-374661"},dis:'announced 2014; Christie lists no specs for it',unc:1}],
 ['Christie','Boxer','Boxer 4K30',30000,4096,2160,'3DLP lamp','CH4K',{ks:{m:"warp",c:1,t:"Boxer 4K User Guide 020-101777-16 (Boxer 4K20 and Boxer 4K30): 'Built in warp and blend of projected images'; Manual: 'To correct the shape of a keystoned image, use the keystone options available in the geometry correct",src:"Boxer 4K User Guide 020-101777-16 https://www.christiedigital.com/globalassets/resources/public/020-101777-16-Christie-LIT-MAN-USR-Boxer-4K.pdf"},dis:'end of production October 2022'}],
 ['Christie','Boxer','Boxer 4K20',20000,4096,2160,'3DLP lamp','CH4K',{ks:{m:"warp",c:1,t:"Boxer 4K User Guide 020-101777-16 (Boxer 4K20 and Boxer 4K30): 'Built in warp and blend of projected images'; Manual: 'To correct the shape of a keystoned image, use the keystone options available in the geometry correct",src:"Boxer 4K User Guide 020-101777-16 https://www.christiedigital.com/globalassets/resources/public/020-101777-16-Christie-LIT-MAN-USR-Boxer-4K.pdf"}}],
 ['Christie','Boxer','Boxer 2K30',30000,2048,1080,'3DLP lamp','CH4K',{ks:{m:"warp",c:1,t:"Boxer 2K User Guide 020-102264-14 (Boxer 2K20, 2K25, 2K30): 'Built in warp and blend of projected images'; Manual: 'To correct the shape of a keystoned image, use the keystone options available in the geometry correction",src:"Boxer 2K User Guide 020-102264-14 https://www.christiedigital.com/globalassets/resources/public/020-102264-14-Christie-LIT-MAN-USR-Boxer-2K.pdf"}}],
 ['Christie','Boxer','Boxer 2K25',25000,2048,1080,'3DLP lamp','CH4K',{ks:{m:"warp",c:1,t:"Boxer 2K User Guide 020-102264-14 (Boxer 2K20, 2K25, 2K30): 'Built in warp and blend of projected images'; Manual: 'To correct the shape of a keystoned image, use the keystone options available in the geometry correction",src:"Boxer 2K User Guide 020-102264-14 https://www.christiedigital.com/globalassets/resources/public/020-102264-14-Christie-LIT-MAN-USR-Boxer-2K.pdf"}}],
 ['Christie','Boxer','Boxer 2K20',20000,2048,1080,'3DLP lamp','CH4K',{ks:{m:"warp",c:1,t:"Boxer 2K User Guide 020-102264-14 (Boxer 2K20, 2K25, 2K30): 'Built in warp and blend of projected images'; Manual: 'To correct the shape of a keystoned image, use the keystone options available in the geometry correction",src:"Boxer 2K User Guide 020-102264-14 https://www.christiedigital.com/globalassets/resources/public/020-102264-14-Christie-LIT-MAN-USR-Boxer-2K.pdf"}}],
 ['Christie','Crimson','Crimson WU31',31000,1920,1200,'3DLP laser phosphor','CHILS1',{ks:{m:"warp",c:1,t:"Datasheet CD4147: 'With built-in Christie Twist™ warp and blend software, Crimson WU31 projectors allow pixels to be mapped more easily onto any projection surface'. Crimson Series User Guide 020-102649-07 (Crimson HD25,",src:"https://www.christiedigital.com/globalassets/resources/public/christie-crimson-wu31-datasheet.pdf ; Crimson User Guide 020-102649-07 https://www.christiedigital.com/globalassets/resources/public/020-102649-07-Christie-LIT-MAN-USR-Crimson.pdf"},dis:'end of production May 2026'}],
 ['Christie','Crimson','Crimson WU25',25000,1920,1200,'3DLP laser phosphor','CHILS1',{ks:{m:"warp",c:1,t:"Crimson Series User Guide 020-102649-07 (Crimson HD25, WU25, HD31, WU31, WU32): 'Built-in warp and blend capabilities'; Manual: 'To correct the shape of a keystoned image, use the keystone options available in the geomet",src:"Crimson User Guide 020-102649-07 https://www.christiedigital.com/globalassets/resources/public/020-102649-07-Christie-LIT-MAN-USR-Crimson.pdf"}}],
 ['Christie','Crimson','Crimson HD31',31000,1920,1080,'3DLP laser phosphor','CHILS1',{ks:{m:"warp",c:1,t:"Crimson Series User Guide 020-102649-07 (Crimson HD25, WU25, HD31, WU31, WU32): 'Built-in warp and blend capabilities'; Manual: 'To correct the shape of a keystoned image, use the keystone options available in the geomet",src:"Crimson User Guide 020-102649-07 https://www.christiedigital.com/globalassets/resources/public/020-102649-07-Christie-LIT-MAN-USR-Crimson.pdf"},dis:'end of production May 2023'}],
 ['Christie','Crimson','Crimson HD25',25000,1920,1080,'3DLP laser phosphor','CHILS1',{ks:{m:"warp",c:1,t:"Crimson Series User Guide 020-102649-07 (Crimson HD25, WU25, HD31, WU31, WU32): 'Built-in warp and blend capabilities'; Manual: 'To correct the shape of a keystoned image, use the keystone options available in the geomet",src:"Crimson User Guide 020-102649-07 https://www.christiedigital.com/globalassets/resources/public/020-102649-07-Christie-LIT-MAN-USR-Crimson.pdf"}}],
 ['Christie','HS Series','DWU23-HS',23000,1920,1200,'1DLP laser','CHILS',{ks:{m:"warp",c:1,t:"Datasheet CD32901 (DWU19-HS/DWU23-HS): 'Warping and blending standard • Christie Twist™ / optional • Twist Premium and Twist Pro'. HS Series 2K User Manual 020-002040-01 (DWU23-HS, DWU19-HS, DWU15-HS): 'Select Menu > Siz",src:"https://www.christiedigital.com/globalassets/resources/public/dwu19-hs-dwu23-hs-datasheet.pdf ; HS Series 2K User Manual 020-002040-01 https://www.christiedigital.com/globalassets/resources/public/020-002040-01-christie-lit-man-usr-hs-series.pdf"}}],
 ['Christie','HS Series','DWU19-HS',19000,1920,1200,'1DLP laser','CHILS',{ks:{m:"warp",c:1,t:"Datasheet CD32901 (DWU19-HS/DWU23-HS): 'Warping and blending standard • Christie Twist™ / optional • Twist Premium and Twist Pro'. HS Series 2K User Manual 020-002040-01 (DWU23-HS, DWU19-HS, DWU15-HS): 'Select Menu > Siz",src:"https://www.christiedigital.com/globalassets/resources/public/dwu19-hs-dwu23-hs-datasheet.pdf ; HS Series 2K User Manual 020-002040-01 https://www.christiedigital.com/globalassets/resources/public/020-002040-01-christie-lit-man-usr-hs-series.pdf"}}],
 ['Christie','HS Series','DWU15-HS',15000,1920,1200,'1DLP laser','CHILS',{ks:{m:"warp",c:1,t:"Datasheet CD93301: 'Warping and blending standard • Christie Twist™ / optional • Twist Premium and Twist Pro'. HS Series 2K User Manual 020-002040-01 (DWU23-HS, DWU19-HS, DWU15-HS): 'Select Menu > Size & Position > Geome",src:"https://www.christiedigital.com/globalassets/resources/public/dwu15-hs-datasheet.pdf ; HS Series 2K User Manual 020-002040-01 https://www.christiedigital.com/globalassets/resources/public/020-002040-01-christie-lit-man-usr-hs-series.pdf"}}],
 ['Christie','HS Series','D20WU-HS',20000,1920,1200,'1DLP laser','CHILS',{ks:{m:"warp",t:"Christie HS Series D20WU-HS/D20HD-HS datasheet (4796 May 19): 'With built-in Christie Twist™, users have the tools needed to quickly and easily set up and align irregular screens'; 'Warping and blending standard • Christ",src:"Christie HS Series D20WU-HS/D20HD-HS datasheet (Christie doc 4796 May 19, hosted by Full Compass) https://www.fullcompass.com/common/files/41713-D20HDHSDatasheet.pdf"}}],
 ['Christie','HS Series','D20HD-HS',20000,1920,1080,'1DLP laser','CHILS',{ks:{m:"warp",t:"Christie HS Series D20WU-HS/D20HD-HS datasheet (4796 May 19): 'With built-in Christie Twist™, users have the tools needed to quickly and easily set up and align irregular screens'; 'Warping and blending standard • Christ",src:"Christie HS Series D20WU-HS/D20HD-HS datasheet (Christie doc 4796 May 19, hosted by Full Compass) https://www.fullcompass.com/common/files/41713-D20HDHSDatasheet.pdf"},dis:'end of production May 2023'}],
 ['Christie','HS Series','D16WU-HS',16000,1920,1200,'1DLP laser','CHILS',{ks:{m:"warp",t:"Christie HS Series D16WU-HS/D16HD-HS datasheet CD1916 (April 2021): 'Christie Twist™, users have the tools needed to quickly and easily set up and align irregular screens and multi-projector displays'; 'Warping and blend",src:"Christie HS Series D16 datasheet CD1916 (hosted by Full Compass) https://www.fullcompass.com/common/files/62722-D16WUHSSpecSheet.pdf"}}],
 ['Christie','HS Series','D13WU-HS',13000,1920,1200,'1DLP laser','CHILS',{ks:{m:"warp",t:"Christie HS Series D13WU-HS/D13HD-HS datasheet (4693 May 18): 'With built-in camera-based warping and blending, these projectors are easy to set up, whether on their own or as part a multi-projector array.' No keystone w",src:"Christie HS Series D13WU-HS/D13HD-HS datasheet (Christie doc 4693 May 18, hosted by CCI Solutions) https://shop.ccisolutions.com/StoreFront/jsp/pdf/CHR-D13HDHSBLK_sepecifications.pdf"},dis:'replaced by the D13WU2-HS'}],
 ['Christie','HS Series','D13HD-HS',13000,1920,1080,'1DLP laser','CHILS',{ks:{m:"warp",t:"Christie HS Series D13WU-HS/D13HD-HS datasheet (4693 May 18): 'With built-in camera-based warping and blending, these projectors are easy to set up, whether on their own or as part a multi-projector array.' No keystone w",src:"Christie HS Series D13WU-HS/D13HD-HS datasheet (Christie doc 4693 May 18, hosted by CCI Solutions) https://shop.ccisolutions.com/StoreFront/jsp/pdf/CHR-D13HDHSBLK_sepecifications.pdf"},dis:'replaced by the D13HD2-HS'}],
 ['Christie','HS Series','4K10-HS',10000,3840,2160,'1DLP laser','CHILS',{ks:{m:"warp",c:1,t:"Christie HS Series 4K datasheet CD1972 (4K10-HS/4K7-HS, May 2021): 'With built-in Christie Twist™, warping and blending is quick and easy'; 'Warping and blending ... Christie Twist™ / optional • Christie Twist Premium an",src:"Christie HS Series 4K datasheet CD1972 (hosted by Full Compass) https://www.fullcompass.com/common/files/62328-17101110301DataSheet.pdf ; Christie HS Series 4K7-HS/4K10-HS User Manual 020-001451-04 (viewed via all-guidesbox.com) https://www.all-guidesbox.com/manual/1770879/christie-hs-series-operation-user-s-manual-73.html?page=40"}}],
 ['Christie','HS Series','4K7-HS',7000,3840,2160,'1DLP laser','CHILS',{ks:{m:"warp",c:1,t:"Christie HS Series 4K datasheet CD1972 (4K10-HS/4K7-HS, May 2021): 'With built-in Christie Twist™, warping and blending is quick and easy'; 'Warping and blending ... Christie Twist™ / optional • Christie Twist Premium an",src:"Christie HS Series 4K datasheet CD1972 (hosted by Full Compass) https://www.fullcompass.com/common/files/62328-17101110301DataSheet.pdf ; Christie HS Series 4K7-HS/4K10-HS User Manual 020-001451-04 (viewed via all-guidesbox.com) https://www.all-guidesbox.com/manual/1770879/christie-hs-series-operation-user-s-manual-73.html?page=40"}}],
 ['Christie','GS Series','DWU1400-GS',14000,1920,1200,'1DLP laser','CHGS',{ks:{m:"warp",c:1,t:"GS Series data sheet CD32901 (DWU880/DWU1100/DWU1400-GS): 'Warping and blending • Embedded warping and blending'; 'Built-in Christie Twist™ gives you the warping and blending tools'. GS Series User Manual 020-001908-06 (",src:"https://www.christiedigital.com/globalassets/resources/public/gs-series-datasheet-dwu880-dwu1100-dwu1400.pdf ; GS Series User Manual 020-001908-06 https://www.christiedigital.com/globalassets/resources/public/020-001908-06-Christie-LIT-MAN-USR-GS-Series.pdf"}}],
 ['Christie','GS Series','DWU1100-GS',11000,1920,1200,'1DLP laser','CHGS',{ks:{m:"warp",c:1,t:"GS Series data sheet CD32901 (DWU880/DWU1100/DWU1400-GS): 'Warping and blending • Embedded warping and blending'; 'Built-in Christie Twist™ gives you the warping and blending tools'. GS Series User Manual 020-001908-06 (",src:"https://www.christiedigital.com/globalassets/resources/public/gs-series-datasheet-dwu880-dwu1100-dwu1400.pdf ; GS Series User Manual 020-001908-06 https://www.christiedigital.com/globalassets/resources/public/020-001908-06-Christie-LIT-MAN-USR-GS-Series.pdf"}}],
 ['Christie','GS Series','DWU1075-GS',10000,1920,1200,'1DLP laser','CHGS',{ks:{m:"warp",c:1,t:"1075-GS datasheet CD3837: 'Warping and blending • Embedded warping and blending (no option board required)'. GS Series 1075 User Manual 020-001225-04: 'PC Mode off—User can do simple horizontal and vertical keystone, pin",src:"https://www.christiedigital.com/globalassets/resources/public/christie-1075-gs-series-specsheet.pdf ; GS Series 1075 User Manual 020-001225-04 https://www.christiedigital.com/globalassets/resources/public/020-001225-04-christie-lit-man-usr-gs-series-1075.pdf"},dis:'end of production May 2022'}],
 ['Christie','GS Series','DWU880-GS',8800,1920,1200,'1DLP laser','CHGS',{ks:{m:"warp",c:1,t:"GS Series data sheet CD32901 (DWU880/DWU1100/DWU1400-GS): 'Warping and blending • Embedded warping and blending'; 'Built-in Christie Twist™ gives you the warping and blending tools'. GS Series User Manual 020-001908-06 (",src:"https://www.christiedigital.com/globalassets/resources/public/gs-series-datasheet-dwu880-dwu1100-dwu1400.pdf ; GS Series User Manual 020-001908-06 https://www.christiedigital.com/globalassets/resources/public/020-001908-06-Christie-LIT-MAN-USR-GS-Series.pdf"}}],
 ['Christie','GS Series','DWU850-GS',8500,1920,1200,'1DLP laser','CHGS',{ks:{m:"warp",c:1,t:"GS Series brochure CD4206: 'Warping and blending • None [DWU630-GS] • Embedded warping and blending (no option board required)' [DWU850-GS, DHD850-GS, DWU1075-GS]. GS Series DHD700-GS/DWU700-GS/DHD850-GS/DWU850-GS User M",src:"https://www.christiedigital.com/globalassets/resources/public/Christie-GS-Series-Datasheet.pdf ; GS Series User Manual 020-001044-03 https://www.christiedigital.com/globalassets/resources/public/020-001044-03-christie-lit-man-usr-gs-series.pdf"},dis:'end of production May 2022'}],
 ['Christie','GS Series','DWU599-GS',6000,1920,1200,'1DLP laser','CHGS',{ks:{m:"2D",t:"GS Series (DHD599-GS, DWU599-GS) User Manual 020-001162-03: 'The \"Geometry Correction\" can be controlled with the options in the drop-down list: \"Off/Basic\" when optional Dual Processor Warp Module is not installed, and ",src:"GS Series 599 User Manual 020-001162-03 https://www.christiedigital.com/globalassets/resources/public/020-001162-03-christie-lit-man-usr-gs-series-599.pdf ; https://christiedigital.com/products/end-of-support/projectors/christie-dwu599-gs ; https://www.christiedigital.com/globalassets/resources/public/christie-599-gs-series-datasheet.pdf"},dis:'end of support'}],
 ['Christie','GS Series','DHD1075-GS',10000,1920,1080,'1DLP laser','CHGS',{ks:{m:"warp",c:1,t:"1075-GS datasheet CD3837: 'Warping and blending • Embedded warping and blending (no option board required)'. GS Series 1075 User Manual 020-001225-04: 'PC Mode off—User can do simple horizontal and vertical keystone, pin",src:"https://www.christiedigital.com/globalassets/resources/public/christie-1075-gs-series-specsheet.pdf ; GS Series 1075 User Manual 020-001225-04 https://www.christiedigital.com/globalassets/resources/public/020-001225-04-christie-lit-man-usr-gs-series-1075.pdf"}}],
 ['Christie','GS Series','DHD850-GS',8500,1920,1080,'1DLP laser','CHGS',{ks:{m:"warp",c:1,t:"GS Series brochure CD4206: 'Warping and blending • None [DWU630-GS] • Embedded warping and blending (no option board required)' [DWU850-GS, DHD850-GS, DWU1075-GS]. GS Series DHD700-GS/DWU700-GS/DHD850-GS/DWU850-GS User M",src:"https://www.christiedigital.com/globalassets/resources/public/Christie-GS-Series-Datasheet.pdf ; GS Series User Manual 020-001044-03 https://www.christiedigital.com/globalassets/resources/public/020-001044-03-christie-lit-man-usr-gs-series.pdf"}}],
 ['Christie','GS Series','DHD599-GS',6000,1920,1080,'1DLP laser','CHGS',{ks:{m:"2D",t:"GS Series (DHD599-GS, DWU599-GS) User Manual 020-001162-03: 'The \"Geometry Correction\" can be controlled with the options in the drop-down list: \"Off/Basic\" when optional Dual Processor Warp Module is not installed, and ",src:"GS Series 599 User Manual 020-001162-03 https://www.christiedigital.com/globalassets/resources/public/020-001162-03-christie-lit-man-usr-gs-series-599.pdf ; https://christiedigital.com/products/end-of-support/projectors/christie-dwu599-gs ; https://www.christiedigital.com/globalassets/resources/public/christie-599-gs-series-datasheet.pdf"},dis:'end of support'}],
 ['Barco','UDX','UDX-4K40 FLEX',36500,2560,1600,'3DLP laser phosphor · 4K UHD shift','BTLD',{tc:'WQ',spec:1,ks:{m:"warp",c:1,t:"Spec sheet: \"WARP: Direct adjust OSD + toolset\"; \"ScenergiX: Horizontal and vertical edge blending\"; \"Image processing: Embedded warp & blend\"; \"Keystone correction: Yes\". UDX Series manual: \"In the main menu, select Ins",src:"UDX-4K40 FLEX en Spec sheet https://assets.barco.com/m/668cf02f3a6c9d9b/original/UDX-4K40-FLEX-en-Spec-sheet.pdf ; Barco UDX Series user manual R5906112/03 (17/06/2017), sec. 8.4.4 \"Warping - 4 corners adjustment\" (Barco PDF hosted at https://www.novelty-group.com/download/materiel_manuels/barco_udx-4k32_manuel-uk.pdf)"}}],
 ['Barco','UDX','UDX-4K32',31000,2560,1600,'3DLP laser phosphor · 4K UHD shift','BTLD',{tc:'WQ',ks:{m:"warp",c:1,t:"Spec sheet: \"WARP: Direct adjust OSD + toolset\"; \"ScenergiX: Horizontal and vertical edge blending\"; \"Image processing: Embedded warp & blend\"; \"Keystone correction: Yes\". UDX Series manual: \"In the main menu, select Ins",src:"UDX-4K32 en Spec sheet https://assets.barco.com/m/68e96a3b1d09716e/original/UDX-4K32-en-Spec-sheet.pdf ; Barco UDX Series user manual R5906112/03 (17/06/2017), sec. 8.4.4 \"Warping - 4 corners adjustment\" (Barco PDF hosted at https://www.novelty-group.com/download/materiel_manuels/barco_udx-4k32_manuel-uk.pdf)"}}],
 ['Barco','UDX','UDX-4K26',26000,2560,1600,'3DLP laser phosphor · 4K UHD shift','BTLD',{tc:'WQ',ks:{m:"warp",c:1,t:"Spec sheet: \"WARP: Direct adjust OSD + toolset\"; \"ScenergiX: Horizontal and vertical edge blending\"; \"Image processing: Embedded warp & blend\"; \"Keystone correction: Yes\". UDX Series manual: \"In the main menu, select Ins",src:"UDX-4K26 en Spec sheet https://assets.barco.com/m/731fbb84dc5323ff/original/UDX-4K26-en-Spec-sheet.pdf ; Barco UDX Series user manual R5906112/03 (17/06/2017), sec. 8.4.4 \"Warping - 4 corners adjustment\" (Barco PDF hosted at https://www.novelty-group.com/download/materiel_manuels/barco_udx-4k32_manuel-uk.pdf)"}}],
 ['Barco','UDX','UDX-4K22',21000,2560,1600,'3DLP laser phosphor · 4K UHD shift','BTLD',{tc:'WQ',ks:{m:"warp",c:1,t:"UDX manual spec table A.2 \"Specifications of the UDX 4K22\": \"ScenergiX: Horizontal and vertical edge blending\"; \"WARP: Direct adjust OSD + toolset\". Manual: \"4 corner adjustment is typically used when the mechanical inst",src:"Barco UDX Series user manual R5906112/03 (17/06/2017), sec. 8.4.4 \"Warping - 4 corners adjustment\" (Barco PDF hosted at https://www.novelty-group.com/download/materiel_manuels/barco_udx-4k32_manuel-uk.pdf)"},dis:'replaced by the UDM-4K22'}],
 ['Barco','UDX','UDX-W40 FLEX',37500,1920,1200,'3DLP laser phosphor','BTLD',{tc:'WU',ks:{m:"warp",c:1,t:"Spec sheet: \"WARP: Direct adjust OSD + toolset\"; \"ScenergiX: Horizontal and vertical edge blending\"; \"Image processing: Embedded warp & blend\"; \"Keystone correction: Yes\". UDX Series manual: \"In the main menu, select Ins",src:"UDX-W40 FLEX en Spec sheet https://assets.barco.com/m/58ad5f096b4a886c/original/UDX-W40-FLEX-en-Spec-sheet.pdf ; Barco UDX Series user manual R5906112/03 (17/06/2017), sec. 8.4.4 \"Warping - 4 corners adjustment\" (Barco PDF hosted at https://www.novelty-group.com/download/materiel_manuels/barco_udx-4k32_manuel-uk.pdf)"},dis:'no longer in Barco’s current range'}],
 ['Barco','UDX','UDX-W32',31000,1920,1200,'3DLP laser phosphor','BTLD',{tc:'WU',ks:{m:"warp",c:1,t:"Spec sheet: \"WARP: Direct adjust OSD + toolset\"; \"ScenergiX: Horizontal and vertical edge blending\"; \"Image processing: Embedded warp & blend\"; \"Keystone correction: Yes\". UDX Series manual: \"In the main menu, select Ins",src:"UDX-W32 en Spec sheet https://assets.barco.com/m/b4dff8a6139799a/original/UDX-W32-en-Spec-sheet.pdf ; Barco UDX Series user manual R5906112/03 (17/06/2017), sec. 8.4.4 \"Warping - 4 corners adjustment\" (Barco PDF hosted at https://www.novelty-group.com/download/materiel_manuels/barco_udx-4k32_manuel-uk.pdf)"}}],
 ['Barco','UDX','UDX-W26',26000,1920,1200,'3DLP laser phosphor','BTLD',{tc:'WU',ks:{m:"warp",c:1,t:"Spec sheet: \"WARP: Direct adjust OSD + toolset\"; \"ScenergiX: Horizontal and vertical edge blending\"; \"Image processing: Embedded warp & blend\"; \"Keystone correction: Yes\". UDX Series manual: \"In the main menu, select Ins",src:"UDX-W26 en Spec sheet https://assets.barco.com/m/14433dda30d586fb/original/UDX-W26-en-Spec-sheet.pdf ; Barco UDX Series user manual R5906112/03 (17/06/2017), sec. 8.4.4 \"Warping - 4 corners adjustment\" (Barco PDF hosted at https://www.novelty-group.com/download/materiel_manuels/barco_udx-4k32_manuel-uk.pdf)"}}],
 ['Barco','UDX','UDX-W22',21000,1920,1200,'3DLP laser phosphor','BTLD',{tc:'WU',ks:{m:"warp",c:1,t:"Spec sheet: \"WARP: Direct adjust OSD + toolset\"; \"ScenergiX: Horizontal and vertical edge blending\"; \"Image processing: Embedded warp & blend\"; \"Keystone correction: Yes\". UDX Series manual: \"In the main menu, select Ins",src:"UDX-W22 en Spec sheet https://assets.barco.com/m/34e93f9266288e92/original/UDX-W22-en-Spec-sheet.pdf ; Barco UDX Series user manual R5906112/03 (17/06/2017), sec. 8.4.4 \"Warping - 4 corners adjustment\" (Barco PDF hosted at https://www.novelty-group.com/download/materiel_manuels/barco_udx-4k32_manuel-uk.pdf)"}}],
 ['Barco','QDX','QDX-N4K45',37500,4096,2176,'3DLP laser phosphor','BTLD',{tc:'N4K',spec:1,src:"https://assets.barco.com/asset/9474879a-51b5-463b-9b15-4642a64d822c/QDX-N4K45-en-Spec-sheet.pdf",ks:{m:"warp",t:"Spec sheet: \"Image processing: Embedded warp & blend\"; \"Keystone correction: Yes\"",src:"https://assets.barco.com/asset/9474879a-51b5-463b-9b15-4642a64d822c/QDX-N4K45-en-Spec-sheet.pdf"}}],
 ['Barco','QDX','QDX-N4K35',33000,4096,2176,'3DLP laser phosphor','BTLD',{tc:'N4K',spec:1,src:"https://assets.barco.com/m/27decd2e976d1000/original/QDX-N4K35-en-Spec-sheet.pdf",ks:{m:"warp",t:"Spec sheet: \"Image processing: Embedded warp & blend\"; \"Keystone correction: Yes\"",src:"https://assets.barco.com/m/27decd2e976d1000/original/QDX-N4K35-en-Spec-sheet.pdf"}}],
 ['Barco','QDX','QDX-N4K25',24000,4096,2176,'3DLP laser phosphor','BTLD',{tc:'N4K',spec:1,src:"https://assets.barco.com/m/4d777d0505e66a47/original/QDX-N4K25-en-Spec-sheet.pdf",ks:{m:"warp",t:"Spec sheet: \"Image processing: Embedded warp & blend\"; \"Keystone correction: Yes\"",src:"https://assets.barco.com/m/4d777d0505e66a47/original/QDX-N4K25-en-Spec-sheet.pdf"}}],
 ['Barco','UDM','UDM-4K22',20000,2560,1600,'3DLP laser phosphor · 4K UHD shift','BTLD',{tc:'WQ',ks:{m:"warp",c:1,t:"Spec sheet: \"WARP: Direct adjust OSD + toolset\"; \"ScenergiX: Horizontal and vertical edge blending\"; \"Image processing: Embedded warp & blend\"; \"Keystone correction: Yes\". UDM manual TOC: \"Warping - 4 Corners Adjustment\"",src:"UDM-4K22 en Spec sheet https://assets.barco.com/m/5baeef26d9138bb3/original/UDM-4K22-en-Spec-sheet.pdf ; Barco UDM Series user manual R5911443/02, \"Warping - 4 Corners Adjustment\" p.83 (https://www.manualslib.com/manual/1794721/Barco-Udm-Series.html)"}}],
 ['Barco','UDM','UDM-4K15',14000,2560,1600,'3DLP laser phosphor · 4K UHD shift','BTLD',{tc:'WQ',ks:{m:"warp",c:1,t:"Spec sheet: \"WARP: Direct adjust OSD + toolset\"; \"ScenergiX: Horizontal and vertical edge blending\"; \"Image processing: Embedded warp & blend\"; \"Keystone correction: Yes\". UDM manual TOC: \"Warping - 4 Corners Adjustment\"",src:"UDM-4K15 en Spec sheet https://assets.barco.com/m/24582f8bac60c0eb/original/UDM-4K15-en-Spec-sheet.pdf ; Barco UDM Series user manual R5911443/02, \"Warping - 4 Corners Adjustment\" p.83 (https://www.manualslib.com/manual/1794721/Barco-Udm-Series.html)"}}],
 ['Barco','UDM','UDM-W22',21000,1920,1200,'3DLP laser phosphor','BTLD',{tc:'WU',ks:{m:"warp",c:1,t:"Spec sheet: \"WARP: Direct adjust OSD + toolset\"; \"ScenergiX: Horizontal and vertical edge blending\"; \"Image processing: Embedded warp & blend\"; \"Keystone correction: Yes\". UDM manual TOC: \"Warping - 4 Corners Adjustment\"",src:"UDM-W22 en Spec sheet https://assets.barco.com/m/467da972b341cb32/original/UDM-W22-en-Spec-sheet.pdf ; Barco UDM Series user manual R5911443/02, \"Warping - 4 Corners Adjustment\" p.83 (https://www.manualslib.com/manual/1794721/Barco-Udm-Series.html)"}}],
 ['Barco','UDM','UDM-W15',14500,1920,1200,'3DLP laser phosphor','BTLD',{tc:'WU',ks:{m:"warp",c:1,t:"Spec sheet: \"WARP: Direct adjust OSD + toolset\"; \"ScenergiX: Horizontal and vertical edge blending\"; \"Image processing: Embedded warp & blend\"; \"Keystone correction: Yes\". UDM manual TOC: \"Warping - 4 Corners Adjustment\"",src:"UDM-W15 en Spec sheet https://assets.barco.com/m/30cd3d361e04b73c/original/UDM-W15-en-Spec-sheet.pdf ; Barco UDM Series user manual R5911443/02, \"Warping - 4 Corners Adjustment\" p.83 (https://www.manualslib.com/manual/1794721/Barco-Udm-Series.html)"}}],
 ['Barco','HDF / HDX','HDF-W30 FLEX',30000,1920,1200,'3DLP lamp','BTLD',{tc:'WU',ks:{m:"warp",c:1,t:"Barco Chinese spec sheet (no English sheet found): \"WARP 直接调节OSD+工具组\" (direct adjust OSD + toolset); \"图像处理 内置变形和融合引擎\" (image processing: embedded warp & blend engine); \"梯形纠正 是\" (keystone correction: yes); \"双核扭曲引擎\" (dual-",src:"HDF-W30 FLEX zh Spec sheet https://assets.barco.com/m/3f256f8f8588fc50/original/HDF-W30-FLEX-zh-Spec-sheet.pdf ; Barco HDF Series user & installation manual R5905158/08 (covers HDF W22, W26, W30 Flex): Warping chapter incl. \"Keystone Correction Workflow\", warping levels, \"Selecting and Changing the Position of a Specific Point\", \"Alternative Side Keystone\" (https://www.manualslib.com/manual/1039588/Barco-Hdf.html)"}}],
 ['Barco','HDF / HDX','HDF-W26',26000,1920,1200,'3DLP lamp','BTLD',{tc:'WU',ks:{m:"warp",c:1,t:"Spec sheet: \"Dual-core warp engine\"; \"WARP: Direct adjust OSD + toolset\"; \"ScenergiX: Horizontal and vertical edge blending\"; \"Image processing: Embedded warp & blend engine\"; \"Keystone correction: Yes\". HDF manual: grid",src:"HDF-W26 en Spec sheet https://assets.barco.com/m/273c7956d48d2426/original/HDF-W26-en-Spec-sheet.pdf ; Barco HDF Series user & installation manual R5905158/08 (covers HDF W22, W26, W30 Flex): Warping chapter incl. \"Keystone Correction Workflow\", warping levels, \"Selecting and Changing the Position of a Specific Point\", \"Alternative Side Keystone\" (https://www.manualslib.com/manual/1039588/Barco-Hdf.html)"}}],
 ['Barco','HDF / HDX','HDF-W22',21000,1920,1200,'3DLP lamp','BTLD',{tc:'WU',ks:{m:"warp",c:1,t:"Spec sheet: \"Dual-core warp engine\"; \"WARP: Direct adjust OSD + toolset\"; \"ScenergiX: Horizontal and vertical edge blending\"; \"Image processing: Embedded warp & blend engine\"; \"Keystone correction: Yes\". HDF manual: grid",src:"HDF-W22 en Spec sheet https://assets.barco.com/m/58be6625f9c25166/original/HDF-W22-en-Spec-sheet.pdf ; Barco HDF Series user & installation manual R5905158/08 (covers HDF W22, W26, W30 Flex): Warping chapter incl. \"Keystone Correction Workflow\", warping levels, \"Selecting and Changing the Position of a Specific Point\", \"Alternative Side Keystone\" (https://www.manualslib.com/manual/1039588/Barco-Hdf.html)"}}],
 ['Barco','HDF / HDX','HDX-W20 FLEX',20000,1920,1200,'3DLP lamp','BTLD',{tc:'WU',ks:{m:"warp",c:1,t:"Spec sheet: \"WARP: direct adjust OSD + toolset\"; \"ScenergiX: horizontal and vertical edge blending\"; \"Image processing: Embedded warp & blend engine\"; \"Keystone correction: Yes\". HDX manual: \"Select within Warp Adaptatio",src:"HDX-W20 FLEX en Spec sheet https://assets.barco.com/m/2a7cc1ec7df0d6e7/original/HDX-W20-FLEX-en-Spec-sheet.pdf ; Barco HDX Series user & installation manual R5905032 (20/11/2014), sec. 12.8 Warping: \"Keystone correction workflow\", warping level \"2 x 2 ... 33 x 33\", \"the 4 corner points in 2 x 2 mode\" (https://www.manualslib.com/manual/868261/Barco-Hdx.html?page=183)"}}],
 ['Barco','HDF / HDX','HDX-W18',18000,1920,1200,'3DLP lamp','BTLD',{tc:'WU',ks:{m:"warp",c:1,t:"Spec sheet: \"WARP: direct adjust OSD + toolset\"; \"ScenergiX: horizontal and vertical edge blending\"; \"Image processing: Embedded blend & warp engine\"; \"Keystone correction: Yes\". HDX manual: \"Select within Warp Adaptatio",src:"HDX-W18 en Spec sheet https://assets.barco.com/m/1ea32be5599cc3a4/original/HDX-W18-en-Spec-sheet.pdf ; Barco HDX Series user & installation manual R5905032 (20/11/2014), sec. 12.8 Warping: \"Keystone correction workflow\", warping level \"2 x 2 ... 33 x 33\", \"the 4 corner points in 2 x 2 mode\" (https://www.manualslib.com/manual/868261/Barco-Hdx.html?page=183)"}}],
 ['Barco','HDF / HDX','HDX-W14',14000,1920,1200,'3DLP lamp','BTLD',{tc:'WU',ks:{m:"warp",c:1,t:"Barco Dutch spec sheet (no English sheet found; values in English): \"WARP: direct adjust OSD + toolset\"; \"ScenergiX: Horizontal and vertical edge blending\"; \"Beeldverwerking (image processing): Embedded warp & blend engi",src:"HDX-W14 nl Spec sheet https://assets.barco.com/m/5e4e11230c37a51f/original/HDX-W14-nl-Spec-sheet.pdf ; Barco HDX Series user & installation manual R5905032 (20/11/2014), sec. 12.8 Warping: \"Keystone correction workflow\", warping level \"2 x 2 ... 33 x 33\", \"the 4 corner points in 2 x 2 mode\" (https://www.manualslib.com/manual/868261/Barco-Hdx.html?page=183)"}}],
 ['Barco','G Series','G100-W22',22000,1920,1200,'1DLP laser phosphor','BGC',{ks:{m:"warp",c:1,t:"Spec sheet: \"Image processing: Embedded warp & blend. Also available via Projector Toolset\"; \"Keystone correction: Yes\". G100 user guide R5913459/09 pp.43-44: \"Keystone function is used to adjust the images in asymmetric",src:"G100-W22 en Spec sheet https://assets.barco.com/m/65f051bcac7e2970/original/G100-W22-en-Spec-sheet.pdf ; Barco G100 user guide R5913459/09 (https://www.manualslib.com/manual/4019283/Barco-G100.html)"}}],
 ['Barco','G Series','G100-W19',19000,1920,1200,'1DLP laser phosphor','BGC',{ks:{m:"warp",c:1,t:"Spec sheet: \"Image processing: Embedded warp & blend. Also available via Projector Toolset\"; \"Keystone correction: Yes\". G100 user guide R5913459/09 pp.43-44: \"Keystone function is used to adjust the images in asymmetric",src:"G100-W19 en Spec sheet https://assets.barco.com/m/45f7988eb25b747/original/G100-W19-en-Spec-sheet.pdf ; Barco G100 user guide R5913459/09 (https://www.manualslib.com/manual/4019283/Barco-G100.html)"}}],
 ['Barco','G Series','G100-W16',16000,1920,1200,'1DLP laser phosphor','BGC',{ks:{m:"warp",c:1,t:"Spec sheet: \"Image processing: Embedded warp & blend. Also available via Projector Toolset\"; \"Keystone correction: Yes\". G100 user guide R5913459/09 pp.43-44: \"Keystone function is used to adjust the images in asymmetric",src:"G100-W16 en Spec sheet https://assets.barco.com/m/172724620ce24734/original/G100-W16-en-Spec-sheet.pdf ; Barco G100 user guide R5913459/09 (https://www.manualslib.com/manual/4019283/Barco-G100.html)"}}],
 ['Barco','G Series','G62-W14',14000,1920,1200,'1DLP laser phosphor','BG',{ks:{m:"warp",c:1,t:"Spec sheet: \"Image processing: Embedded warp & blend possible via Ptoolset\" (no keystone row on sheet). G62 user manual R5914653/02 sec. 7.7 Geometry Correction: \"Basic: Configure basic settings, such as keystone, pincus",src:"G62-W14 en Spec sheet https://assets.barco.com/m/30ddc4be62a4e3f/original/G62-W14-en-Spec-sheet.pdf ; Barco G62 user manual R5914653/02 p.46-47 (https://www.manualslib.com/manual/2542524/Barco-G62.html?page=46)"}}],
 ['Barco','G Series','G62-W11',11000,1920,1200,'1DLP laser phosphor','BG',{ks:{m:"warp",c:1,t:"Spec sheet: \"Image processing: Embedded warp & blend possible via Ptoolset\" (no keystone row on sheet). G62 user manual R5914653/02 sec. 7.7 Geometry Correction: \"Basic: Configure basic settings, such as keystone, pincus",src:"G62-W11 en Spec sheet https://assets.barco.com/m/6aac5da9e8b88559/original/G62-W11-en-Spec-sheet.pdf ; Barco G62 user manual R5914653/02 p.46-47 (https://www.manualslib.com/manual/2542524/Barco-G62.html?page=46)"}}],
 ['Barco','G Series','G62-W9',9000,1920,1200,'1DLP laser phosphor','BG',{ks:{m:"warp",c:1,t:"Spec sheet: \"Image processing: Embedded warp & blend possible via Ptoolset\" (no keystone row on sheet). G62 user manual R5914653/02 sec. 7.7 Geometry Correction: \"Basic: Configure basic settings, such as keystone, pincus",src:"G62-W9 en Spec sheet https://assets.barco.com/m/2e18595d63338fcc/original/G62-W9-en-Spec-sheet.pdf ; Barco G62 user manual R5914653/02 p.46-47 (https://www.manualslib.com/manual/2542524/Barco-G62.html?page=46)"}}],
 ['Barco','G Series','G60-W10',10000,1920,1200,'1DLP laser phosphor','BG',{ks:{m:"2D",c:1,t:"Spec sheet: \"Image processing: Warp & blend possible via external tool\"; \"Keystone correction: Yes\". G60 user manual R5910888/00 p.31-32 (Screen > Geometric Correction): \"H. Keystone : Adjust the left and right side of t",src:"G60-W10 en Spec sheet https://assets.barco.com/m/688b6f176daaf70c/original/G60-W10-en-Spec-sheet.pdf ; Barco G60 user manual R5910888/00 (https://www.manualslib.com/manual/1546669/Barco-G60.html?page=31)"},dis:'replaced in practice by the G62'}],
 ['Barco','G Series','G60-W8',8000,1920,1200,'1DLP laser phosphor','BG',{ks:{m:"2D",c:1,t:"Spec sheet: \"Image processing: Warp & blend possible via external tool\"; \"Keystone correction: Yes\". G60 user manual R5910888/00 p.31-32 (Screen > Geometric Correction): \"H. Keystone : Adjust the left and right side of t",src:"G60-W8 en Spec sheet https://assets.barco.com/m/1844d09350b6803d/original/G60-W8-en-Spec-sheet.pdf ; Barco G60 user manual R5910888/00 (https://www.manualslib.com/manual/1546669/Barco-G60.html?page=31)"}}],
 ['Barco','G Series','G60-W7',7000,1920,1200,'1DLP laser phosphor','BG',{ks:{m:"2D",c:1,t:"Dutch sheet (English values): \"Trapeziumcorrectie (keystone correction): Yes\"; \"Beeldverwerking (image processing): Warp & blend possible via external tool\". G60 user manual R5910888/00 p.31-32 (Screen > Geometric Correc",src:"G60-W7 nl Spec sheet https://assets.barco.com/m/60dcf59dede6fe27/original/G60-W7-nl-Spec-sheet.pdf ; Barco G60 user manual R5910888/00 (https://www.manualslib.com/manual/1546669/Barco-G60.html?page=31)"}}],
 ['Barco','G Series','G50-W8',8000,1920,1200,'1DLP laser phosphor','BG',{ks:{m:"warp",t:"Spec sheet: \"Keystone correction: Yes\"; \"Image processing: Embedded warp & blend possible via Ptoolset\". G50 quick start guide R5916680/00, remote key 18: \"Adjust horizontal/vertical keystone\". 4-corner not verified verb",src:"G50-W8 en Spec sheet https://assets.barco.com/m/4bfcd99ea103a702/original/G50-W8-en-Spec-sheet.pdf ; Barco G50 quick start guide R5916680/00 (https://www.manualslib.com/manual/3278431/Barco-G50.html)"}}],
 ['Barco','G Series','G50-W6',6000,1920,1200,'1DLP laser phosphor','BG',{ks:{m:"warp",t:"Spec sheet: \"Keystone correction: Yes\"; \"Image processing: Embedded warp & blend possible via Ptoolset\". G50 quick start guide R5916680/00, remote key 18: \"Adjust horizontal/vertical keystone\". 4-corner not verified verb",src:"G50-W6 en Spec sheet https://assets.barco.com/m/1cc36fb13d89b50c/original/G50-W6-en-Spec-sheet.pdf ; Barco G50 quick start guide R5916680/00 (https://www.manualslib.com/manual/3278431/Barco-G50.html)"}}],
 ['Barco','I Series','I600-4K10',10000,3840,2160,'1DLP laser phosphor','BILD',{ks:{m:"warp",t:"Spec sheet: \"Processing: Pulse electronics\"; \"Keystone correction: Yes\"; \"Image processing: Embedded warp & blend\"; \"Blend: horizontal and vertical edge blending\". 4-corner not listed in I600 spec sheet or user guide R59",src:"I600-4K10 en Spec sheet https://assets.barco.com/m/264903e29de8c0a4/original/I600-4K10-en-Spec-sheet.pdf"}}],
 ['Barco','I Series','I600-4K8',8000,3840,2160,'1DLP laser phosphor','BILD',{ks:{m:"warp",t:"Spec sheet: \"Processing: Pulse electronics\"; \"Keystone correction: Yes\"; \"Image processing: Embedded warp & blend\"; \"Blend: horizontal and vertical edge blending\". 4-corner not listed in I600 spec sheet or user guide R59",src:"I600-4K8 en Spec sheet https://assets.barco.com/m/5e54fd3e1a9b3018/original/I600-4K8-en-Spec-sheet.pdf"}}],
 ['Barco','F Series','F90-4K13',13000,2560,1600,'1DLP laser phosphor · 4K UHD shift','BF',{tc:'F4K',ks:{m:"warp",c:1,t:"Spec sheet: \"Image processing: Embedded warp & blend engine\"; \"Keystone correction: Yes\". F70/F90 Series manual TOC: \"Warp - 4 Corners Adjustment\", \"Warping - Bow\", \"Blending\". Barco does not publish keystone angle limit",src:"F90-4K13 en Spec sheet https://assets.barco.com/m/f6c435ab5ccf2fb/original/F90-4K13-en-Spec-sheet.pdf ; Barco F70/F90 Series user manual 601-426 (\"Warp - 4 Corners Adjustment\"; https://www.manualslib.com/manual/1365377/Barco-F90-W13wuxga.html)"}}],
 ['Barco','F Series','F90-W13',13000,1920,1200,'1DLP laser phosphor','BF',{tc:'FW',ks:{m:"warp",c:1,t:"Spec sheet: \"Image processing: Embedded warp & blend engine\"; \"Keystone correction: Yes\". F70/F90 Series manual TOC: \"Warp - 4 Corners Adjustment\", \"Warping - Bow\", \"Blending\". Barco does not publish keystone angle limit",src:"F90-W13 en Spec sheet https://assets.barco.com/m/22a444c20b81d7c9/original/F90-W13-en-Spec-sheet.pdf ; Barco F70/F90 Series user manual 601-426 (\"Warp - 4 Corners Adjustment\"; https://www.manualslib.com/manual/1365377/Barco-F90-W13wuxga.html)"}}],
 ['Barco','F Series','F80-4K12',12000,2560,1600,'1DLP laser phosphor · 4K UHD shift','BF',{tc:'F80',ks:{m:"warp",c:1,t:"Spec sheet: \"Keystone correction: Yes\"; \"Image processing: Embedded warp & blend engine\"; \"direct adjust OSD + Ptoolset\"; \"Blend: horizontal and vertical edge blending\". F80 manual: \"4 corner adjustment is typically used",src:"F80-4K12 en Spec sheet https://assets.barco.com/m/29aa4fe3b5ec26fc/original/F80-4K12-en-Spec-sheet.pdf ; Barco F80 user manual R5906852/09, sec. 8.9.3 \"Warping - 4 corners adjustment\" (https://www.manualslib.com/manual/3233914/Barco-F80-Q12.html?page=91)"}}],
 ['Barco','F Series','F80-4K9',9000,2560,1600,'1DLP laser phosphor · 4K UHD shift','BF',{tc:'F80',ks:{m:"warp",c:1,t:"Spec sheet: \"Keystone correction: Yes\"; \"Image processing: Embedded warp & blend engine\". F80 manual: \"4 corner adjustment is typically used when the mechanical installation of the projector prevents it from pointing per",src:"F80-4K9 en Spec sheet https://assets.barco.com/m/6b8dd8ccefc7b8d4/original/F80-4K9-en-Spec-sheet.pdf ; Barco F80 user manual R5906852/09, sec. 8.9.3 \"Warping - 4 corners adjustment\" (https://www.manualslib.com/manual/3233914/Barco-F80-Q12.html?page=91)"}}],
 ['Barco','F Series','F80-4K7',7000,2560,1600,'1DLP laser phosphor · 4K UHD shift','BF',{tc:'F80',ks:{m:"warp",c:1,t:"Spec sheet: \"Keystone correction: Yes\"; \"Image processing: Embedded warp & blend engine\". F80 manual: \"4 corner adjustment is typically used when the mechanical installation of the projector prevents it from pointing per",src:"F80-4K7 en Spec sheet https://assets.barco.com/m/12b483ec376ed071/original/F80-4K7-en-Spec-sheet.pdf ; Barco F80 user manual R5906852/09, sec. 8.9.3 \"Warping - 4 corners adjustment\" (https://www.manualslib.com/manual/3233914/Barco-F80-Q12.html?page=91)"}}],
 ['Barco','F Series','F80-Q12',12000,2560,1600,'1DLP laser phosphor','BF',{tc:'F80',ks:{m:"warp",c:1,t:"Spec sheet: \"Keystone correction: Yes\"; \"Image processing: Embedded warp & blend engine\"; \"direct adjust OSD + Ptoolset\"; \"Blend: horizontal and vertical edge blending\". F80 manual: \"4 corner adjustment is typically used",src:"F80-Q12 en Spec sheet https://assets.barco.com/m/7e4b7e647868ac21/original/F80-Q12-en-Spec-sheet.pdf ; Barco F80 user manual R5906852/09, sec. 8.9.3 \"Warping - 4 corners adjustment\" (https://www.manualslib.com/manual/3233914/Barco-F80-Q12.html?page=91)"}}],
 ['Barco','F Series','F80-Q9',9000,2560,1600,'1DLP laser phosphor','BF',{tc:'F80',ks:{m:"warp",c:1,t:"Spec sheet: \"Keystone correction: Yes\"; \"Image processing: Embedded warp & blend engine\". F80 manual: \"4 corner adjustment is typically used when the mechanical installation of the projector prevents it from pointing per",src:"F80-Q9 en Spec sheet https://assets.barco.com/m/56c81483e737d9e4/original/F80-Q9-en-Spec-sheet.pdf ; Barco F80 user manual R5906852/09, sec. 8.9.3 \"Warping - 4 corners adjustment\" (https://www.manualslib.com/manual/3233914/Barco-F80-Q12.html?page=91)"}}],
 ['Barco','F Series','F80-Q7',7000,2560,1600,'1DLP laser phosphor','BF',{tc:'F80',ks:{m:"warp",c:1,t:"Spec sheet: \"Keystone correction: Yes\"; \"Image processing: Embedded warp & blend engine\". F80 manual: \"4 corner adjustment is typically used when the mechanical installation of the projector prevents it from pointing per",src:"F80-Q7 en Spec sheet https://assets.barco.com/m/43d960912dd355f8/original/F80-Q7-en-Spec-sheet.pdf ; Barco F80 user manual R5906852/09, sec. 8.9.3 \"Warping - 4 corners adjustment\" (https://www.manualslib.com/manual/3233914/Barco-F80-Q12.html?page=91)"}}],
 ['Barco','F Series','F70-4K8',7500,3840,2160,'1DLP laser phosphor','BF',{tc:'F4K',ks:{m:"warp",t:"Spec sheet: \"Keystone correction: Yes\"; \"Image processing: Embedded warp & blend engine\". 4-corner not verified for this model (the F70 Series manual 601-426 that lists \"Warp - 4 Corners Adjustment\" covers F70-4K6/W6, no",src:"F70-4K8 en Spec sheet https://assets.barco.com/m/bc4862dca13b17d/original/F70-4K8-en-Spec-sheet.pdf"}}],
 ['Barco','F Series','F70-4K6',5500,3840,2160,'1DLP laser phosphor','BF',{tc:'F4K',ks:{m:"warp",c:1,t:"Spec sheet: \"Image processing: Embedded warp & blend engine\"; \"Keystone correction: Yes\". F70/F90 Series manual TOC: \"Warp - 4 Corners Adjustment\", \"Warping - Bow\", \"Blending\". Barco does not publish keystone angle limit",src:"F70-4K6 en Spec sheet https://assets.barco.com/m/3a2a31a525356edf/original/F70-4K6-en-Spec-sheet.pdf ; Barco F70/F90 Series user manual 601-426 (\"Warp - 4 Corners Adjustment\"; https://www.manualslib.com/manual/1365377/Barco-F90-W13wuxga.html)"}}],
 ['Barco','F Series','F70-W8',7500,1920,1200,'1DLP laser phosphor','BF',{tc:'FW',ks:{m:"warp",t:"Spec sheet: \"Keystone correction: Yes\"; \"Image processing: Embedded warp & blend engine\". 4-corner not verified for this model (the F70 Series manual 601-426 that lists \"Warp - 4 Corners Adjustment\" covers F70-4K6/W6, no",src:"F70-W8 en Spec sheet https://assets.barco.com/m/6fef64747825e3a3/original/F70-W8-en-Spec-sheet.pdf"}}],
 ['Barco','F Series','F70-W6',5500,1920,1200,'1DLP laser phosphor','BF',{tc:'FW',ks:{m:"warp",c:1,t:"Spec sheet: \"Image processing: Embedded warp & blend engine\"; \"Keystone correction: Yes\". F70/F90 Series manual TOC: \"Warp - 4 Corners Adjustment\", \"Warping - Bow\", \"Blending\". Barco does not publish keystone angle limit",src:"F70-W6 en Spec sheet https://assets.barco.com/m/169a7be97fbdfb0c/original/F70-W6-en-Spec-sheet.pdf ; Barco F70/F90 Series user manual 601-426 (\"Warp - 4 Corners Adjustment\"; https://www.manualslib.com/manual/1365377/Barco-F90-W13wuxga.html)"}}],
 /* BenQ: built-in lenses (fx), projection offset (off, %), adjustable shift around it (sv V range %, sh ±H %); unc = partial or dealer listing */
 ['BenQ',"Business & education","EH600",3500,1920,1080,"1DLP lamp",null,{fx:[1.49,1.64],off:108,src:"https://www.benq.com/en-us/business/projector/eh600/specifications.html",ks:{m:"1D",v:40,t:"1D, Vertical ± 40 degrees",src:"https://www.benq.com/en-us/business/projector/eh600/specifications.html"}}],
 ['BenQ',"Business & education","EH620",3400,1920,1080,"1DLP lamp",null,{fx:[1.13,1.47],off:105,src:"https://www.benq.com/en-us/business/projector/eh620/specifications.html",ks:{m:"1D",v:40,a:1,t:"1D, (Auto) Vertical ± 40 degrees",src:"https://www.benq.com/en-us/business/projector/eh620/specifications.html"}}],
 ['BenQ',"Business & education","EW600",3600,1280,800,"1DLP lamp",null,{fx:[1.55,1.7],off:100,src:"https://www.benq.com/en-ap/business/projector/ew600/specifications.html",ks:{m:"1D",v:40,t:"1D, Vertical ± 40 degrees",src:"https://www.benq.com/en-ap/business/projector/ew600/specifications.html"}}],
 ['BenQ',"Business & education","MH550",3500,1920,1080,"1DLP lamp",null,{fx:[1.49,1.64],off:100,src:"https://www.benq.com/en-ap/business/projector/mh550/specifications.html",ks:{m:"1D",v:30,t:"1D, Vertical ± 30 degrees",src:"https://www.benq.com/en-ap/business/projector/mh550/specifications.html"}}],
 ['BenQ',"Business & education","MH560",3800,1920,1080,"1DLP lamp",null,{fx:[1.49,1.64],off:108,src:"https://www.benq.com/en-ap/business/projector/mh560/specifications.html",ks:{m:"1D",v:40,t:"1D, Vertical ± 40 degrees",src:"https://www.benq.com/en-ap/business/projector/mh560/specifications.html"}}],
 ['BenQ',"Business & education","MH733",4000,1920,1080,"1DLP lamp",null,{fx:[1.15,1.5],off:115,src:"https://www.benq.com/en-us/business/projector/mh733/specifications.html",ks:{m:"2D",v:30,h:20,a:1,t:"2D, (Auto) Vertical ± 30 degrees; Horizontal ± 20 degrees",src:"https://www.benq.com/en-us/business/projector/mh733/specifications.html"}}],
 ['BenQ',"Business & education","MH760",5000,1920,1080,"1DLP lamp",null,{fx:[1.15,1.5],off:109,sv:[0,6],src:"https://www.benq.com/en-us/business/projector/mh760/specifications.html",ks:{m:"2D",v:30,h:30,t:"2D, Vertical ± 30 degrees; Horizontal ± 30 degrees",src:"https://www.benq.com/en-us/business/projector/mh760/specifications.html"}}],
 ['BenQ',"Business & education","MS536",4000,800,600,"1DLP lamp",null,{fx:[1.965,2.356],off:106,src:"https://www.benq.com/en-us/business/projector/ms536/specifications.html",ks:{m:"1D",v:40,t:"1D, Vertical ± 40 degrees",src:"https://www.benq.com/en-us/business/projector/ms536/specifications.html"}}],
 ['BenQ',"Business & education","MS550",3600,800,600,"1DLP lamp",null,{fx:[1.96,2.15],off:110,src:"https://www.benq.com/en-ap/business/projector/ms550/specifications.html",ks:{m:"1D",v:30,t:"1D, Vertical ± 30 degrees",src:"https://www.benq.com/en-ap/business/projector/ms550/specifications.html"}}],
 ['BenQ',"Business & education","MS560",4000,800,600,"1DLP lamp",null,{fx:[1.96,2.15],off:110,src:"https://www.benq.com/en-us/business/projector/ms560/specifications.html",ks:{m:"1D",v:40,a:1,t:"1D, (Auto) Vertical ± 40 degrees",src:"https://www.benq.com/en-us/business/projector/ms560/specifications.html"}}],
 ['BenQ',"Business & education","MU613",4000,1920,1200,"1DLP lamp",null,{fx:[1.5,1.65],src:"https://www.projectorcentral.com/BenQ-MU613.htm",ks:{m:"1D",v:40,a:1,t:"1D, Vertical ± 40 degrees (product page: \"features auto vertical keystone\")",src:"https://www.benq.eu/en-uk/projector/business/mu613/spec.html"}}],
 ['BenQ',"Business & education","MU641",4000,1920,1200,"1DLP lamp",null,{fx:[1.47,1.76],src:"https://www.projectorcentral.com/BenQ-MU641.htm",ks:{m:"1D",v:40,t:"1D, Vertical ± 40 degrés (Ajustement du trapèze, BenQ FR page)",src:"https://www.benq.eu/fr-fr/business/projector/mu641/specifications.html"}}],
 ['BenQ',"Business & education","MW536",4000,1280,800,"1DLP lamp",null,{fx:[1.55,1.86],off:106,src:"https://www.benq.com/en-us/business/projector/mw536/specifications.html",ks:{m:"1D",v:40,t:"1D, Vertical ± 40 degrees",src:"https://www.benq.com/en-us/business/projector/mw536/specifications.html"}}],
 ['BenQ',"Business & education","MW550",3600,1280,800,"1DLP lamp",null,{fx:[1.55,1.7],off:100,src:"https://www.benq.com/en-ap/business/projector/mw550/specifications.html",ks:{m:"1D",v:30,t:"1D, Vertical ± 30 degrees",src:"https://www.benq.com/en-ap/business/projector/mw550/specifications.html"}}],
 ['BenQ',"Business & education","MW560",4000,1280,800,"1DLP lamp",null,{fx:[1.55,1.7],off:100,src:"https://www.benq.com/en-us/business/projector/mw560/specifications.html",ks:{m:"1D",v:40,t:"1D, Vertical ± 40 degrees",src:"https://www.benq.com/en-us/business/projector/mw560/specifications.html"}}],
 ['BenQ',"Business & education","MW732",4000,1280,800,"1DLP lamp",null,{fx:[1.21,1.57],off:110,src:"https://www.benq.com/en-us/business/projector/mw732/specifications.html",ks:{m:"2D",v:30,h:25,t:"2D, Vertical ± 30 degrees; Horizontal ± 25 degrees",src:"https://www.benq.com/en-us/business/projector/mw732/specifications.html"}}],
 ['BenQ',"Business & education","MX536",4000,1024,768,"1DLP lamp",null,{fx:[1.942,2.332],off:106,src:"https://www.benq.com/en-us/business/projector/mx536/specifications.html",ks:{m:"1D",v:40,t:"1D, Vertical ± 40 degrees",src:"https://www.benq.com/en-us/business/projector/mx536/specifications.html"}}],
 ['BenQ',"Business & education","MX550",3600,1024,768,"1DLP lamp",null,{fx:[1.96,2.15],off:110,src:"https://www.benq.com/en-ap/business/projector/mx550/specifications.html",ks:{m:"1D",v:30,t:"1D, Vertical ± 30 degrees",src:"https://www.benq.com/en-ap/business/projector/mx550/specifications.html"}}],
 ['BenQ',"Business & education","MX560",4000,1024,768,"1DLP lamp",null,{fx:[1.96,2.15],off:110,src:"https://www.benq.com/en-ap/business/projector/mx560/specifications.html",ks:{m:"1D",v:40,a:1,t:"1D, (Auto) Vertical ± 40 degrees",src:"https://www.benq.com/en-ap/business/projector/mx560/specifications.html"}}],
 ['BenQ',"Business & education","MX731",4000,1024,768,"1DLP lamp",null,{fx:[1.51,1.97],off:107.5,src:"https://www.benq.com/en-us/business/projector/mx731/specifications.html",ks:{m:"2D",v:30,h:25,t:"2D, Vertical ± 30 degrees; Horizontal ± 25 degrees",src:"https://www.benq.com/en-us/business/projector/mx731/specifications.html"}}],
 ['BenQ',"Business & education","SH753+",5000,1920,1080,"1DLP lamp",null,{fx:[1.39,2.09],off:114.9,src:"https://www.benq.eu/content/dam/newb2b/de/products/projektor/s-serie/BenQ_SH753+_Datenblatt.pdf",ks:{m:"2D",v:30,h:30,t:"Keystone Korrektur 2D, Horiztonal / Vertikal ± 30 Grad",src:"https://www.benq.eu/content/dam/newb2b/de/products/projektor/s-serie/BenQ_SH753+_Datenblatt.pdf"}}],
 ['BenQ',"Business & education","SH753P",5000,1920,1080,"1DLP lamp",null,{fx:[1.39,2.09],off:115,src:"https://www.benq.eu/en-eu/business/projector/sh753p/specifications.html",ks:{m:"2D",v:30,h:30,t:"2D, Vertical ± 30 degrees; Horizontal ± 30 degrees",src:"https://www.benq.eu/en-eu/business/projector/sh753p/specifications.html"}}],
 ['BenQ',"Business & education","SU765",5500,1920,1200,"1DLP lamp",null,{fx:[1.39,2.09],off:114,sv:[0,13],src:"https://www.benq.com/en-us/business/projector/su765/specifications.html",ks:{m:"2D",v:30,h:30,t:"2D, Vertical ± 30 degrees; Horizontal ± 30 degrees",src:"https://www.benq.com/en-us/business/projector/su765/specifications.html"}}],
 ['BenQ',"Home & gaming","TK700",3200,3840,2160,"1DLP lamp \u00b7 4K UHD XPR",null,{fx:[1.127,1.46],off:110,src:"https://www.benq.com/en-us/projector/gaming/tk700/spec.html",ks:{m:"2D",v:30,h:30,a:1,t:"2D, (Auto) Vertical ± 30 degrees; Horizontal ± 30 degrees",src:"https://www.benq.com/en-us/projector/gaming/tk700/spec.html"}}],
 ['BenQ',"Home & gaming","TK705i",3000,3840,2160,"1DLP 4LED \u00b7 4K UHD XPR",null,{fx:[1,1.3],off:100,src:"https://www.benq.com/en-us/projector/cinema/tk705i/spec.html",ks:{m:"2D",v:30,h:20,a:1,t:"2D, (Auto)Vertical ±30 degrees; (Auto)Horizontal ±20 degrees",src:"https://www.benq.com/en-us/projector/cinema/tk705i/spec.html"}}],
 ['BenQ',"Home & gaming","TK710",3200,3840,2160,"1DLP laser \u00b7 4K UHD XPR",null,{fx:[1.15,1.5],off:105,sv:[0,10],src:"https://www.benq.com/en-us/projector/gaming/tk710/spec.html",ks:{m:"2D",v:30,h:30,t:"3D, Vertical ± 30 degrees; Horizontal ± 30 degrees; Rotation ± 30 degrees",src:"https://www.benq.com/en-us/projector/gaming/tk710/spec.html"}}],
 ['BenQ',"Home & gaming","X1300i",3000,1920,1080,"1DLP 4LED",null,{fx:[1.3,1.56],off:91,src:"https://www.benq.com/en-us/projector/gaming/x1300i/spec.html",ks:{m:"2D",v:30,h:30,a:1,t:"2D, (Auto) Vertical ± 30 degrees; Horizontal ± 30 degrees",src:"https://www.benq.com/en-us/projector/gaming/x1300i/spec.html"}}],
 ['BenQ',"Home & gaming","X3000i",3000,3840,2160,"1DLP 4LED \u00b7 4K UHD XPR",null,{fx:[1.15,1.5],off:110,src:"https://www.benq.com/en-us/projector/gaming/x3000i/spec.html",ks:{m:"2D",v:30,h:30,a:1,t:"2D, (Auto) Vertical ± 30 degrees; Horizontal ± 30 degrees",src:"https://www.benq.com/en-us/projector/gaming/x3000i/spec.html"}}],
 ['BenQ',"Home & gaming","X3100i",3300,3840,2160,"1DLP 4LED \u00b7 4K UHD XPR",null,{fx:[1.15,1.5],off:110,sv:[-10,10],unc:1,src:"https://www.benq.com/en-us/projector/gaming/x3100i/spec.html",ks:{m:"2D",v:30,h:30,a:1,t:"2D, (Auto) Vertical ± 30 degrees; Horizontal ± 30 degrees",src:"https://www.benq.com/en-us/projector/gaming/x3100i/spec.html"}}],
 ['BenQ',"Home cinema","GP520",2600,3840,2160,"1DLP 4LED \u00b7 4K UHD XPR",null,{fx:[1.2,1.2],off:100,src:"https://www.benq.com/en-us/projector/cinema/gp520/spec.html",ks:{m:"2D",v:40,h:40,a:1,t:"3D, (Auto) Vertical ± 20 degrees, Horizontal ±40 degrees, Rotation ± 30 degrees; 3D, (Manual) Vertical & Horizontal ± 40 degrees, Rotation± 30 degrees",src:"https://www.benq.com/en-us/projector/cinema/gp520/spec.html"}}],
 ['BenQ',"Home cinema","HT2050A",2200,1920,1080,"1DLP lamp",null,{fx:[1.15,1.5],off:105,sv:[0,10],src:"https://www.benq.com/en-us/projector/cinema/ht2050a/spec.html",ks:{m:"2D",v:30,h:30,t:"2D, Vertical ± 30 degrees; Horizontal ± 30 degrees",src:"https://www.benq.com/en-us/projector/cinema/ht2050a/spec.html"}}],
 ['BenQ',"Home cinema","HT2060 / W1140",2300,1920,1080,"1DLP 4LED",null,{fx:[1.15,1.5],off:105,sv:[0,10],src:"https://www.benq.com/en-us/projector/cinema/ht2060/spec.html",ks:{m:"2D",v:40,h:40,a:1,t:"2D, (Auto) Vertical ± 40 degrees; Horizontal ± 40 degrees",src:"https://www.benq.com/en-us/projector/cinema/ht2060/spec.html"}}],
 ['BenQ',"Home cinema","HT3550 / W2700",2000,3840,2160,"1DLP lamp \u00b7 4K UHD XPR",null,{fx:[1.13,1.47],off:100,sv:[0,10],src:"https://www.benq.com/en-us/projector/cinema/ht3550/spec.html",ks:{m:"1D",v:30,a:1,t:"1D, (Auto) Vertical ± 30 degrees",src:"https://www.benq.com/en-us/projector/cinema/ht3550/spec.html"}}],
 ['BenQ',"Home cinema","HT3550i / W2700i",2000,3840,2160,"1DLP lamp \u00b7 4K UHD XPR",null,{fx:[1.13,1.47],off:100,sv:[0,10],src:"https://www.benq.com/en-us/projector/cinema/ht3550i/spec.html",ks:{m:"1D",v:30,a:1,t:"1D, (Auto) Vertical ± 30 degrees",src:"https://www.benq.com/en-us/projector/cinema/ht3550i/spec.html"}}],
 ['BenQ',"Home cinema","HT3560 / W2710i",2200,3840,2160,"1DLP lamp \u00b7 4K UHD XPR",null,{fx:[1.13,1.47],off:100,sv:[0,10],src:"https://www.benq.com/en-us/projector/cinema/ht3560/spec.html",ks:{m:"2D",v:30,h:30,a:1,t:"2D, (Auto) Vertical ± 30 degrees; Horizontal ± 30 degrees",src:"https://www.benq.com/en-us/projector/cinema/ht3560/spec.html"}}],
 ['BenQ',"Home cinema","HT4550i / W4000i",3200,3840,2160,"1DLP 4LED \u00b7 4K UHD XPR",null,{fx:[1.15,1.5],off:0,sv:[0,60],sh:15,src:"https://www.benq.com/en-us/projector/cinema/ht4550i/spec.html",ks:{m:"2D",v:30,h:30,t:"2D, Vertical ± 30 degrees; Horizontal ± 30 degrees",src:"https://www.benq.com/en-us/projector/cinema/ht4550i/spec.html"}}],
 ['BenQ',"Home cinema","HT5550 / W5700",1800,3840,2160,"1DLP lamp \u00b7 4K UHD XPR",null,{fx:[1.36,2.18],off:0,sv:[-60,60],sh:23,src:"https://www.benq.com/en-us/projector/cinema/ht5550/spec.html",ks:{m:"1D",v:40,t:"1D, Vertical ± 40 degrees",src:"https://www.benq.com/en-us/projector/cinema/ht5550/spec.html"}}],
 ['BenQ',"Home cinema","TH575",3800,1920,1080,"1DLP lamp",null,{fx:[1.49,1.64],off:108,src:"https://www.benq.com/en-us/projector/cinema/th575/spec.html",ks:{m:"1D",v:40,a:1,t:"1D, (Auto) Vertical ± 40 degrees",src:"https://www.benq.com/en-us/projector/cinema/th575/spec.html"}}],
 ['BenQ',"Home cinema","TH585",3500,1920,1080,"1DLP lamp",null,{fx:[1.5,1.65],off:100,src:"https://www.benq.com/en-us/projector/cinema/th585/spec.html",ks:{m:"1D",v:40,t:"1D, Vertical ± 40 degrees",src:"https://www.benq.com/en-us/projector/cinema/th585/spec.html"}}],
 ['BenQ',"Home cinema","TH585P",3500,1920,1080,"1DLP lamp",null,{fx:[1.5,1.65],off:100,src:"https://www.benq.com/en-us/projector/cinema/th585p/spec.html",ks:{m:"1D",v:40,t:"1D, Vertical ± 40 degrees",src:"https://www.benq.com/en-us/projector/cinema/th585p/spec.html"}}],
 ['BenQ',"Home cinema","TH685",3500,1920,1080,"1DLP lamp",null,{fx:[1.127,1.46],off:105,src:"https://www.benq.com/en-us/projector/cinema/th685/spec.html",ks:{m:"1D",v:40,a:1,t:"Keystone Adjustment: 1D, (Auto) Vertical ± 40 degrees",src:"https://www.benq.com/en-us/projector/cinema/th685/spec.html"}}],
 ['BenQ',"Home cinema","TH685i",3500,1920,1080,"1DLP lamp",null,{fx:[1.127,1.46],off:105,src:"https://www.benq.com/en-us/projector/cinema/th685i/spec.html",ks:{m:"1D",v:40,a:1,t:"Keystone Adjustment: 1D, (Auto) Vertical ± 40 degrees",src:"https://www.benq.com/en-us/projector/cinema/th685i/spec.html"}}],
 ['BenQ',"Home cinema","TK800M",3000,3840,2160,"1DLP lamp \u00b7 4K UHD XPR",null,{fx:[1.5,1.65],off:110,src:"https://www.benq.com/en-us/projector/cinema/tk800m/spec.html",ks:{m:"1D",v:40,a:1,t:"Keystone Adjustment: 1D, (Auto) Vertical ± 40 degrees",src:"https://www.benq.com/en-us/projector/cinema/tk800m/spec.html"}}],
 ['BenQ',"Home cinema","TK810",3200,3840,2160,"1DLP lamp \u00b7 4K UHD XPR",null,{fx:[1.48,1.62],off:105,src:"https://www.benq.com/en-us/projector/cinema/tk810/spec.html",ks:{m:"1D",v:30,a:1,t:"Keystone Adjustment: 1D, (Auto) Vertical ± 30 degrees",src:"https://www.benq.com/en-us/projector/cinema/tk810/spec.html"}}],
 ['BenQ',"Home cinema","TK850",3000,3840,2160,"1DLP lamp \u00b7 4K UHD XPR",null,{fx:[1.13,1.47],off:100,sv:[0,10],src:"https://www.benq.com/en-us/projector/cinema/tk850/spec.html",ks:{m:"1D",v:30,a:1,t:"Keystone Adjustment: 1D, (Auto) Vertical ± 30 degrees",src:"https://www.benq.com/en-us/projector/cinema/tk850/spec.html"}}],
 ['BenQ',"Home cinema","TK850i",3000,3840,2160,"1DLP lamp \u00b7 4K UHD XPR",null,{fx:[1.13,1.47],off:100,sv:[0,10],src:"https://www.benq.com/en-us/projector/cinema/tk850i/spec.html",ks:{m:"1D",v:30,a:1,t:"Keystone Adjustment: 1D, (Auto) Vertical ± 30 degrees",src:"https://www.benq.com/en-us/projector/cinema/tk850i/spec.html"}}],
 ['BenQ',"Home cinema","TK860",3300,3840,2160,"1DLP lamp \u00b7 4K UHD XPR",null,{fx:[1.13,1.47],off:100,sv:[0,10],src:"https://www.benq.com/en-uk/projector/cinema/tk860/spec.html",ks:{m:"2D",v:30,h:30,a:1,t:"Keystone Adjustment: 2D, (Auto) Vertical ± 30 degrees; Horizontal ± 30 degrees",src:"https://www.benq.com/en-uk/projector/cinema/tk860/spec.html"}}],
 ['BenQ',"Home cinema","TK860i",3300,3840,2160,"1DLP lamp \u00b7 4K UHD XPR",null,{fx:[1.13,1.47],off:100,sv:[0,10],src:"https://www.benq.com/en-us/projector/cinema/tk860i/spec.html",ks:{m:"2D",v:30,h:30,a:1,t:"Keystone Adjustment: 2D, (Auto) Vertical ± 30 degrees; Horizontal ± 30 degrees",src:"https://www.benq.com/en-us/projector/cinema/tk860i/spec.html"}}],
 ['BenQ',"Home cinema","W1700 / HT2550",2200,3840,2160,"1DLP lamp \u00b7 4K UHD XPR",null,{fx:[1.47,1.76],src:"https://www.projectorcentral.com/BenQ-W1700.htm",ks:{m:"1D",v:40,a:1,t:"Keystone Correction: 1D, Vertical ± 40 degrees; Features: HDR, 3D, Auto Keystone",src:"https://www.benq.eu/content/dam/b2c/en-eu/support/download/datasheet/projector/W1700-datasheet-EN.pdf"}}],
 ['BenQ',"Home cinema","W1800",2000,3840,2160,"1DLP lamp \u00b7 4K UHD XPR",null,{fx:[1.127,1.46],off:110,src:"https://www.benq.com/en-uk/projector/cinema/w1800/spec.html",ks:{m:"2D",a:1,t:"Keystone Correction: 2D, (Auto)Vertical, Horizontal Keystone, Picture Rotation +/- 30° (datasheet); spec page row: Picture Rotation ± 30 degrees",src:"https://www.benq.eu/content/dam/b2c/en-eu/support/download/datasheet/projector/w1800-datasheet-eng.pdf"}}],
 ['BenQ',"Home cinema","W2720i",2500,3840,2160,"1DLP 4LED \u00b7 4K UHD XPR",null,{fx:[1,1.3],off:100,sv:[-5,5],src:"https://www.benq.com/en-us/projector/cinema/w2720i/spec.html",ks:{m:"2D",v:30,h:30,c:1,a:1,t:"Keystone Adjustment: 2D, (Auto) Vertical ± 30 degrees; Horizontal ± 30 degrees",src:"https://www.benq.com/en-us/projector/cinema/w2720i/spec.html"}}],
 ['BenQ',"Home cinema","W4100i",3200,3840,2160,"1DLP 4LED \u00b7 4K UHD XPR",null,{fx:[1.15,1.5],off:0,sv:[0,60],sh:15,src:"https://www.benq.com/en-us/projector/cinema/w4100i/spec.html",ks:{m:"2D",v:30,h:30,t:"Keystone Adjustment: 2D, Vertical ± 30 degrees; Horizontal ± 30 degrees",src:"https://www.benq.com/en-us/projector/cinema/w4100i/spec.html"}}],
 ['BenQ',"Home cinema","W5800",2600,3840,2160,"1DLP laser \u00b7 4K UHD XPR",null,{fx:[1.52,2.45],off:0,sv:[-50,50],sh:21,src:"https://www.benq.com/en-us/projector/cinema/w5800/spec.html",ks:{m:"2D",v:35,h:35,t:"Keystone Adjustment: 2D, Vertical ± 35 degrees; Horizontal ± 35 degrees",src:"https://www.benq.com/en-us/projector/cinema/w5800/spec.html"}}],
 ['BenQ',"Home cinema","W5850",2600,3840,2160,"1DLP laser \u00b7 4K UHD XPR",null,{fx:[1,1.6],off:0,sv:[-50,50],sh:15,src:"https://www.benq.com/en-us/projector/cinema/w5850/spec.html",ks:{m:"2D",v:35,h:35,t:"Keystone Adjustment: 2D, Vertical ± 35 degrees; Horizontal ± 35 degrees",src:"https://www.benq.com/en-us/projector/cinema/w5850/spec.html"}}],
 ['BenQ',"Installation & business","LH500",2000,1920,1080,"1DLP LED",null,{fx:[1.49,1.64],off:100,src:"https://www.benq.com/en-us/business/projector/lh500/specifications.html",ks:{m:"1D",v:30,a:1,t:"Keystone Adjustment: 1D, (Auto) Vertical ± 30 degrees",src:"https://www.benq.com/en-us/business/projector/lh500/specifications.html"}}],
 ['BenQ',"Installation & business","LH650",4000,1920,1080,"1DLP laser",null,{fx:[1.15,1.5],off:105.5,src:"https://www.benq.com/en-us/business/projector/lh650/specifications.html",ks:{m:"2D",v:30,h:30,c:1,a:1,t:"Keystone Adjustment: 2D, (Auto) Vertical ± 30 degrees; Horizontal ± 30 degrees",src:"https://www.benq.com/en-us/business/projector/lh650/specifications.html"}}],
 ['BenQ',"Installation & business","LH720",4000,1920,1080,"1DLP laser",null,{fx:[1.38,2.13],off:116,sv:[0,14],src:"https://www.benq.com/en-us/business/projector/lh720/specifications.html",ks:{m:"2D",v:30,h:30,c:1,t:"Keystone Adjustment: 2D, Vertical ± 30 degrees; Horizontal ± 30 degrees",src:"https://www.benq.com/en-us/business/projector/lh720/specifications.html"}}],
 ['BenQ',"Installation & business","LH730",4000,1920,1080,"1DLP 4LED",null,{fx:[1.3,1.56],off:91.7,src:"https://www.benq.com/en-us/business/projector/lh730/specifications.html",ks:{m:"2D",v:30,h:30,c:1,a:1,t:"Keystone Adjustment: 2D, (Auto) Vertical ± 30 degrees; Horizontal ± 30 degrees",src:"https://www.benq.com/en-us/business/projector/lh730/specifications.html"}}],
 ['BenQ',"Installation & business","LH750",5000,1920,1080,"1DLP 4LED",null,{fx:[1.16,1.88],off:100,src:"https://www.benq.com/en-us/business/projector/lh750/specifications.html",ks:{m:"2D",v:40,h:40,c:1,a:1,t:"Keystone Adjustment: 2D, (Auto) Vertical ± 40 degrees; Horizontal ± 40 degrees",src:"https://www.benq.com/en-us/business/projector/lh750/specifications.html"}}],
 ['BenQ',"Installation & business","LH930",5000,1920,1080,"1DLP laser",null,{fx:[1.36,2.18],off:0,sv:[-60,60],sh:23,src:"https://www.benq.com/en-us/business/projector/lh930/specifications.html",ks:{m:"2D",v:30,h:30,c:1,t:"Keystone Adjustment: 2D, Vertical ± 30 degrees; Horizontal ± 30 degrees",src:"https://www.benq.com/en-us/business/projector/lh930/specifications.html"}}],
 ['BenQ',"Installation & business","LK935",5500,3840,2160,"1DLP laser \u00b7 4K UHD XPR",null,{fx:[1.36,2.18],off:0,sv:[-60,60],sh:23,src:"https://www.benq.com/en-us/business/projector/lk935/specifications.html",ks:{m:"2D",v:30,h:30,t:"Keystone Adjustment: 3D, Vertical ± 30 degrees; Horizontal ± 30 degrees; Rotation ± 30 degrees (BenQ calls this 3D: V/H keystone plus rotation)",src:"https://www.benq.com/en-us/business/projector/lk935/specifications.html"}}],
 ['BenQ',"Installation & business","LK952",5000,3840,2160,"1DLP laser \u00b7 4K UHD XPR",null,{fx:[1.36,2.18],off:0,sv:[-60,60],sh:23,src:"https://www.benq.com/en-us/business/projector/lk952/specifications.html",ks:{m:"1D",v:30,t:"Keystone Adjustment: 1D, Vertical ± 30 degrees",src:"https://www.benq.com/en-us/business/projector/lk952/specifications.html"}}],
 ['BenQ',"Installation & business","LU710",4000,1920,1200,"1DLP laser",null,{fx:[1.13,1.46],off:100,src:"https://www.benq.com/en-us/business/projector/lu710/specifications.html",ks:{m:"2D",v:30,h:30,c:1,t:"Keystone Adjustment: 2D, Vertical ± 30 degrees; Horizontal ± 30 degrees",src:"https://www.benq.com/en-us/business/projector/lu710/specifications.html"}}],
 ['BenQ',"Installation & business","LU785",6000,1920,1200,"1DLP laser",null,{fx:[1.15,1.9],off:115,sv:[-2,10],sh:2.5,src:"https://www.benq.com/en-us/business/projector/lu785/specifications.html",ks:{m:"2D",v:30,h:30,c:1,t:"Keystone Adjustment: 2D, Vertical ± 30 degrees; Horizontal ± 30 degrees",src:"https://www.benq.com/en-us/business/projector/lu785/specifications.html"}}],
 ['BenQ',"Installation & business","LU930",5000,1920,1200,"1DLP laser",null,{fx:[1.36,2.18],off:0,sv:[-60,60],sh:23,src:"https://www.benq.com/en-us/business/projector/lu930/specifications.html",ks:{m:"2D",v:30,h:30,c:1,t:"Keystone Adjustment: 2D, Vertical ± 30 degrees; Horizontal ± 30 degrees",src:"https://www.benq.com/en-us/business/projector/lu930/specifications.html"}}],
 ['BenQ',"Installation & business","LU935",6000,1920,1200,"1DLP laser",null,{fx:[1.36,2.18],off:0,sv:[-60,60],sh:23,src:"https://www.benq.com/en-us/business/projector/lu935/specifications.html",ks:{m:"2D",v:30,h:30,c:1,t:"Keystone Adjustment: 2D, Vertical ± 30 degrees; Horizontal ± 30 degrees",src:"https://www.benq.com/en-us/business/projector/lu935/specifications.html"}}],
 ['BenQ',"Installation & business","LU950",5000,1920,1200,"1DLP laser",null,{fx:[1.36,2.18],off:0,sv:[-60,60],sh:23,src:"https://www.benq.com/en-us/business/projector/lu950/specifications.html",ks:{m:"2D",v:30,h:30,t:"Keystone Adjustment: 2D, Vertical ± 30 degrees; Horizontal ± 30 degrees",src:"https://www.benq.com/en-us/business/projector/lu950/specifications.html"}}],
 ['BenQ',"Installation & business","LU951",5200,1920,1200,"1DLP laser",null,{fx:[1.36,2.18],off:0,sv:[-60,60],sh:23,src:"https://www.benq.com/en-ap/business/projector/lu951/specifications.html",ks:{m:"2D",v:30,h:30,t:"Keystone Adjustment: 2D, Vertical ± 30 degrees; Horizontal ± 30 degrees",src:"https://www.benq.com/en-ap/business/projector/lu951/specifications.html"}}],
 ['BenQ',"Installation & business","LW500",2000,1280,800,"1DLP LED",null,{fx:[1.55,1.7],off:100,src:"https://www.benq.com/en-us/business/projector/lw500/specifications.html",ks:{m:"1D",v:30,a:1,t:"Keystone Adjustment: 1D, (Auto) Vertical ± 30 degrees",src:"https://www.benq.com/en-us/business/projector/lw500/specifications.html"}}],
 ['BenQ',"Installation & business","LW550",3000,1280,800,"1DLP LED",null,{fx:[1.55,1.7],off:100,src:"https://www.benq.com/en-us/business/projector/lw550/specifications.html",ks:{m:"2D",v:30,h:30,a:1,t:"Keystone Adjustment: 2D, (Auto) Vertical ± 30 degrees; Horizontal ± 30 degrees",src:"https://www.benq.com/en-us/business/projector/lw550/specifications.html"}}],
 ['BenQ',"Installation (interchangeable lens)","LU9235",6000,1920,1200,"1DLP laser","BQLS2",{off:0,sv:[-15,55],sh:5,src:"https://www.benq.com/en-us/business/projector/lu9235/specifications.html",ks:{m:"2D",v:30,h:30,c:1,t:"Keystone Adjustment: 2D, Vertical ± 30 degrees; Horizontal ± 30 degrees",src:"https://www.benq.com/en-us/business/projector/lu9235/specifications.html"}}],
 ['BenQ',"Installation (interchangeable lens)","LU9245",7000,1920,1200,"1DLP laser","BQLS2",{off:0,sv:[-15,55],sh:5,src:"https://www.benq.com/en-us/business/projector/lu9245/specifications.html",ks:{m:"2D",v:30,h:30,t:"Keystone Adjustment: 2D, Vertical ± 30 degrees; Horizontal ± 30 degrees",src:"https://www.benq.com/en-us/business/projector/lu9245/specifications.html"}}],
 ['BenQ',"Installation (interchangeable lens)","LU9255",8500,1920,1200,"1DLP laser","BQLS2",{sv:[-15,55],sh:5,src:"https://www.benq.eu/content/dam/newb2b/de/products/projektor/BenQ_LU9255_Datenblatt.pdf",ks:{m:"2D",v:30,h:30,c:1,t:"Keystone Korrektur: Vertikal: ± 30 Grad, Horizontal: ± 30 Grad; Feature: ... Corner fit ...",src:"https://www.benq.eu/content/dam/newb2b/de/products/projektor/BenQ_LU9255_Datenblatt.pdf"}}],
 ['BenQ',"Installation (interchangeable lens)","LU9715",8000,1920,1200,"1DLP laser","BQLS1",{off:0,sv:[0,50],sh:10,src:"https://www.benq.com/en-us/business/projector/lu9715/specifications.html",ks:{m:"2D",v:30,h:30,c:1,t:"Keystone Adjustment: 2D, Vertical ± 30 degrees; Horizontal ± 30 degrees",src:"https://www.benq.com/en-us/business/projector/lu9715/specifications.html"}}],
 ['BenQ',"Installation (interchangeable lens)","LU9750",8500,1920,1200,"1DLP laser","BQLS1A",{off:0,sv:[-15,55],sh:5,src:"https://www.benq.com/en-us/business/projector/lu9750/specifications.html",ks:{m:"2D",v:30,h:30,c:1,t:"Keystone Adjustment: 2D, Vertical ± 30 degrees; Horizontal ± 30 degrees",src:"https://www.benq.com/en-us/business/projector/lu9750/specifications.html"}}],
 ['BenQ',"Installation (interchangeable lens)","LU9800",10000,1920,1200,"1DLP laser","BQLS1A",{off:0,sv:[-15,55],sh:5,src:"https://www.benq.com/en-us/business/projector/lu9800/specifications.html",ks:{m:"2D",v:30,h:30,c:1,t:"Keystone Adjustment: 2D, Vertical ± 30 degrees; Horizontal ± 30 degrees",src:"https://www.benq.com/en-us/business/projector/lu9800/specifications.html"}}],
 ['BenQ',"Installation (interchangeable lens)","LU9915",10000,1920,1200,"1DLP laser","BQLS1",{off:0,sv:[0,50],sh:10,src:"https://www.benq.com/en-us/business/projector/lu9915/specifications.html",ks:{m:"2D",v:30,h:30,c:1,t:"Keystone Adjustment: 2D, Vertical ± 30 degrees; Horizontal ± 30 degrees",src:"https://www.benq.com/en-us/business/projector/lu9915/specifications.html"}}],
 ['BenQ',"Portable","GP100A",1000,1920,1080,"1DLP LED",null,{fx:[1.2,1.2],off:100,src:"https://www.benq.com/en-us/projector/portable/gp100a/spec.html",ks:{m:"2D",v:40,h:40,a:1,t:"Keystone Adjustment: 2D, (Auto) Vertical & Horizontal ± 30 degrees (distance to the wall by projection direction: within 2M); 2D, (Manual) Vertical & Horizontal ± 40 degrees",src:"https://www.benq.com/en-us/projector/portable/gp100a/spec.html"}}],
 ['BenQ',"Portable","GS2",500,1280,720,"1DLP LED",null,{fx:[1.3,1.3],off:100,src:"https://www.benq.eu/en-uk/projector/portable/gs2/spec.html",ks:{m:"1D",v:40,c:1,a:1,t:"Keystone Adjustment: 1D, (Auto) Vertical ± 40 degrees",src:"https://www.benq.eu/en-uk/projector/portable/gs2/spec.html"}}],
 ['BenQ',"Portable","GS50",500,1920,1080,"1DLP LED",null,{fx:[1.21,1.21],off:100,src:"https://www.benq.com/en-us/projector/portable/gs50/spec.html",ks:{m:"2D",v:40,h:40,c:1,a:1,t:"Keystone Adjustment: 2D, (Auto) Vertical ± 40 degrees; Horizontal ± 40 degrees",src:"https://www.benq.com/en-us/projector/portable/gs50/spec.html"}}],
 ['BenQ',"Portable","GV1",200,854,480,"1DLP LED",null,{fx:[1.3,1.3],off:100,src:"https://www.benq.com/en-us/projector/portable/gv1/spec.html",ks:{m:"1D",v:40,a:1,t:"1D, (Auto) Vertical ± 40 degrees",src:"https://www.benq.com/en-us/projector/portable/gv1/spec.html"}}],
 ['BenQ',"Portable","GV10",100,854,480,"1DLP LED",null,{fx:[1.3,1.3],off:100,src:"https://www.benq.com/en-us/projector/portable/gv10/spec.html",ks:{m:"1D",v:40,a:1,t:"1D, (Auto) Vertical ± 40 degrees",src:"https://www.benq.com/en-us/projector/portable/gv10/spec.html"}}],
 ['BenQ',"Portable","GV11",200,854,480,"1DLP LED",null,{fx:[1.3,1.3],off:100,src:"https://www.benq.com/en-us/projector/portable/gv11/spec.html",ks:{m:"1D",v:40,a:1,t:"1D, (Auto) Vertical ± 40 degrees",src:"https://www.benq.com/en-us/projector/portable/gv11/spec.html"}}],
 ['BenQ',"Portable","GV30",300,1280,720,"1DLP LED",null,{fx:[1.2,1.2],off:100,src:"https://www.benq.com/en-us/projector/portable/gv30/spec.html",ks:{m:"1D",v:40,a:1,t:"1D, (Auto) Vertical ± 40 degrees",src:"https://www.benq.com/en-us/projector/portable/gv30/spec.html"}}],
 ['BenQ',"Portable","GV31",300,1920,1080,"1DLP LED",null,{fx:[1.2,1.2],off:100,src:"https://www.benq.com/en-us/projector/portable/gv31/spec.html",ks:{m:"1D",v:40,a:1,t:"1D, (Auto) Vertical ± 40 degrees",src:"https://www.benq.com/en-us/projector/portable/gv31/spec.html"}}],
 ['BenQ',"Portable","GV32",500,1920,1080,"1DLP LED",null,{fx:[1.2,1.2],off:100,src:"https://www.benq.com/en-us/projector/portable/gv32/spec.html",ks:{m:"2D",v:40,h:40,a:1,t:"2D, (Auto) Vertical ± 20 degrees, Horizontal ±30 degrees, Rotation ± 30 degrees(distance to the wall by projection direction: within 2M); 2D, (Manual) Vertical & Horizontal & Rotation ± 40 degrees",src:"https://www.benq.com/en-us/projector/portable/gv32/spec.html"}}],
 ['BenQ',"Portable","GV50",500,1920,1080,"1DLP laser",null,{fx:[1.2,1.2],off:100,src:"https://www.benq.com/en-us/projector/portable/gv50/spec.html",ks:{m:"2D",v:40,h:40,a:1,t:"2D, (Auto) Vertical ± 20 degrees, Horizontal ±30 degrees, Rotation ± 30 degrees(distance to the wall by projection direction: within 2M); 2D, (Manual) Vertical & Horizontal & Rotation ± 40 degrees",src:"https://www.benq.com/en-us/projector/portable/gv50/spec.html"}}],
 ['BenQ',"Portable","GV50P",500,1920,1080,"1DLP laser",null,{fx:[1.2,1.2],off:100,src:"https://www.benq.eu/en-uk/projector/portable/gv50p/spec.html",ks:{m:"2D",v:40,h:40,a:1,t:"2D, (Auto) Vertical ± 20 degrees, Horizontal ±30 degrees, Rotation ± 30 degrees(distance to the wall by projection direction: within 2M); 2D, (Manual) Vertical & Horizontal & Rotation ± 40 degrees",src:"https://www.benq.eu/en-uk/projector/portable/gv50p/spec.html"}}],
 ['BenQ',"Portable","X300G",2000,3840,2160,"1DLP LED \u00b7 4K UHD XPR",null,{fx:[0.69,0.83],off:102.5,src:"https://www.benq.com/en-us/projector/gaming/x300g/spec.html",ks:{m:"2D",v:40,h:40,t:"3D, Vertical ± 40 degrees; Horizontal ± 40 degrees; Rotation ± 40 degrees",src:"https://www.benq.com/en-us/projector/gaming/x300g/spec.html"}}],
 ['BenQ',"Short throw business & education","EU610ST",3800,1920,1200,"1DLP lamp",null,{fx:[0.9,1.08],off:100,src:"https://www.benq.eu/en-uk/projector/business/eu610st/spec.html",ks:{m:"2D",v:30,h:30,a:1,t:"2D, (Auto) Vertical ± 30 degrees; Horizontal ± 30 degrees",src:"https://www.benq.eu/en-uk/projector/business/eu610st/spec.html"}}],
 ['BenQ',"Short throw business & education","EW710ST",3600,1280,800,"1DLP lamp",null,{fx:[0.49,0.49],off:105,src:"https://www.benq.com/en-ap/business/projector/ew710st/specifications.html",ks:{m:"1D",v:40,t:"1D, Vertical ± 40 degrees",src:"https://www.benq.com/en-ap/business/projector/ew710st/specifications.html"}}],
 ['BenQ',"Short throw business & education","EW800ST",3300,1280,800,"1DLP lamp",null,{fx:[0.49,0.49],off:105,src:"https://www.benq.com/en-us/business/projector/ew800st/specifications.html",ks:{m:"1D",v:30,t:"1D, Vertical ± 30 degrees",src:"https://www.benq.com/en-us/business/projector/ew800st/specifications.html"}}],
 ['BenQ',"Short throw business & education","EW805ST",3600,1280,800,"1DLP lamp",null,{fx:[0.49,0.49],off:105,src:"https://www.benq.com/en-ap/business/projector/ew805st/specifications.html",ks:{m:"1D",v:40,t:"1D, Vertical ± 40 degrees",src:"https://www.benq.com/en-ap/business/projector/ew805st/specifications.html"}}],
 ['BenQ',"Short throw business & education","EX800ST",3300,1024,768,"1DLP lamp",null,{fx:[0.61,0.61],off:115,src:"https://www.benq.com/en-ap/business/projector/ex800st/specifications.html",ks:{m:"1D",v:30,t:"1D, Vertical ± 30 degrees",src:"https://www.benq.com/en-ap/business/projector/ex800st/specifications.html"}}],
 ['BenQ',"Short throw business & education","LH820ST",3600,1920,1080,"1DLP laser",null,{fx:[0.497,0.497],off:109,src:"https://www.benq.com/en-us/business/golf-simulator-projector/lh820st/specifications.html",ks:{m:"2D",v:30,h:30,c:1,t:"Keystone Adjustment: Vertical ±30 degrees; Horizontal ±30 degrees | Corner Fit: Yes",src:"https://www.benq.com/en-us/business/golf-simulator-projector/lh820st/specifications.html"}}],
 ['BenQ',"Short throw business & education","LH820ST+",4000,1920,1080,"1DLP laser",null,{fx:[0.497,0.497],off:109,src:"https://www.benq.eu/nl-nl/business/projector/lh820stplus/specifications.html",ks:{m:"2D",v:30,h:30,c:1,t:"Keystone-aanpassing: 2D, verticaal ± 30 graden; horizontaal ± 30 graden (overview: 'Grote 2D keystone Corner Fit')",src:"https://www.benq.eu/nl-nl/business/projector/lh820stplus/specifications.html"}}],
 ['BenQ',"Short throw business & education","LH850ST",4000,1920,1080,"1DLP laser",null,{fx:[0.499,0.499],off:112,src:"https://www.benq.com/en-us/business/projector/lh850st/specifications.html",ks:{m:"2D",v:30,h:30,c:1,t:"2D, Vertical ± 30 degrees; Horizontal ± 30 degrees (overview: 'Corner Fit for Precise Image Adjustment')",src:"https://www.benq.com/en-us/business/projector/lh850st/specifications.html"}}],
 ['BenQ',"Short throw business & education","LW820ST",3600,1280,800,"1DLP laser",null,{fx:[0.52,0.52],off:106,src:"https://www.benq.com/en-ap/business/projector/lw820st/specifications.html",ks:{m:"2D",v:30,h:30,c:1,t:"2D, Vertical ± 30 degrees; Horizontal ± 30 degrees (en-us overview: 'With 2D keystone and corner fit for hassle-free installation')",src:"https://www.benq.com/en-ap/business/projector/lw820st/specifications.html"}}],
 ['BenQ',"Short throw business & education","LX820ST",3600,1024,768,"1DLP laser",null,{fx:[0.67,0.67],src:"https://www.projectorcentral.com/BenQ-LX820ST.htm",ks:{m:"1D",tp:1,t:"Digital Keystone: Vertical only",src:"https://www.projectorcentral.com/BenQ-LX820ST.htm"}}],
 ['BenQ',"Short throw business & education","MW632ST",3200,1280,800,"1DLP lamp",null,{fx:[0.72,0.87],off:105,src:"https://www.benq.com/en-us/business/projector/mw632st/specifications.html",ks:{m:"1D",v:30,a:1,t:"1D, (Auto) Vertical ± 30 degrees",src:"https://www.benq.com/en-us/business/projector/mw632st/specifications.html"}}],
 ['BenQ',"Short throw business & education","MW809STH",3600,1280,800,"1DLP lamp",null,{fx:[0.49,0.49],off:105,src:"https://www.benq.com/en-us/business/projector/mw809sth/specifications.html",ks:{m:"1D",v:30,t:"1D, Vertical ± 30 degrees",src:"https://www.benq.com/en-us/business/projector/mw809sth/specifications.html"}}],
 ['BenQ',"Short throw business & education","MW826ST",3400,1280,800,"1DLP lamp",null,{fx:[0.49,0.49],src:"https://www.projectorcentral.com/BenQ-MW826ST.htm",ks:{m:"1D",v:30,t:"Keystone Correction: 1D, Vertical ± 30 degrees",src:"https://www.benq.eu/es-es/business/projector/mw826st/specifications.html"}}],
 ['BenQ',"Short throw business & education","MW826STH",3500,1280,800,"1DLP lamp",null,{fx:[0.49,0.49],off:105,src:"https://www.benq.com/en-us/business/projector/mw826sth/specifications.html",ks:{m:"1D",v:30,t:"1D, Vertical ± 30 degrees",src:"https://www.benq.com/en-us/business/projector/mw826sth/specifications.html"}}],
 ['BenQ',"Short throw business & education","MX631ST",3200,1024,768,"1DLP lamp",null,{fx:[0.9,1.08],off:110,src:"https://www.benq.com/en-us/business/projector/mx631st/specifications.html",ks:{m:"1D",v:30,a:1,t:"1D, (Auto) Vertical ± 30 degrees",src:"https://www.benq.com/en-us/business/projector/mx631st/specifications.html"}}],
 ['BenQ',"Short throw business & education","MX808STH",3600,1024,768,"1DLP lamp",null,{fx:[0.61,0.61],off:115,src:"https://www.benq.com/en-ap/business/projector/mx808sth/specifications.html",ks:{m:"1D",v:40,t:"1D, Vertical ± 40 degrees",src:"https://www.benq.com/en-ap/business/projector/mx808sth/specifications.html"}}],
 ['BenQ',"Short throw business & education","MX825ST",3300,1024,768,"1DLP lamp",null,{fx:[0.61,0.61],off:115,src:"https://www.benq.com/en-ap/business/projector/mx825st/specifications.html",ks:{m:"1D",v:30,t:"1D, Vertical ± 30 degrees",src:"https://www.benq.com/en-ap/business/projector/mx825st/specifications.html"}}],
 ['BenQ',"Short throw business & education","MX825STH",3500,1024,768,"1DLP lamp",null,{fx:[0.61,0.61],off:115,src:"https://www.benq.com/en-us/business/golf-simulator-projector/mx825sth/specifications.html",ks:{m:"1D",v:30,t:"Keystone Adjustment: Vertical ±30 degrees | Corner Fit: N/A",src:"https://www.benq.com/en-us/business/golf-simulator-projector/mx825sth/specifications.html"}}],
 ['BenQ',"Short throw home & gaming","HT2150ST",2200,1920,1080,"1DLP lamp",null,{fx:[0.69,0.83],off:102.5,src:"https://www.benq.com/en-us/projector/cinema/ht2150st/spec.html",ks:{m:"1D",v:40,a:1,t:"1D, Vertical ± 40 degrees (overview page: 'Auto Vertical Keystone')",src:"https://www.benq.com/en-us/projector/cinema/ht2150st/spec.html"}}],
 ['BenQ',"Short throw home & gaming","TH671ST",3000,1920,1080,"1DLP lamp",null,{fx:[0.69,0.83],off:102.5,src:"https://www.benq.com/en-us/business/golf-simulator-projector/th671st/specifications.html",ks:{m:"1D",v:40,t:"Keystone Adjustment: Vertical ±40 degrees | Corner Fit: N/A",src:"https://www.benq.com/en-us/business/golf-simulator-projector/th671st/specifications.html"}}],
 ['BenQ',"Short throw home & gaming","TH682ST",3000,1920,1080,"1DLP lamp",null,{fx:[0.69,0.76],off:105,unc:1,src:"https://justprojectors.com.au/th682st.htm",ks:{m:"1D",v:40,t:"Keystone Adjustment: 1D, Vertical +/- 40 degrees",src:"https://benqimage.blob.core.windows.net/driver-ap-file/TH682ST%20Datasheet.pdf"}}],
 ['BenQ',"Short throw home & gaming","TH690ST",2300,1920,1080,"1DLP 4LED",null,{fx:[0.69,0.83],off:102.5,src:"https://www.benq.com/en-us/projector/gaming/th690st/spec.html",ks:{m:"2D",v:30,h:30,a:1,t:"2D, (Auto) Vertical ± 30 degrees; Horizontal ± 30 degrees",src:"https://www.benq.com/en-us/projector/gaming/th690st/spec.html"}}],
 ['BenQ',"Short throw home & gaming","TK700ST",3000,3840,2160,"1DLP lamp \u00b7 4K UHD XPR",null,{fx:[0.9,1.08],off:110,src:"https://www.benq.com/en-us/projector/home-projectors/tk700st/spec.html",ks:{m:"2D",v:30,h:30,a:1,t:"2D, (Auto) Vertical ± 30 degrees; Horizontal ± 30 degrees",src:"https://www.benq.com/en-us/projector/home-projectors/tk700st/spec.html"}}],
 ['BenQ',"Short throw home & gaming","TK700STi",3000,3840,2160,"1DLP lamp \u00b7 4K UHD XPR",null,{fx:[0.9,1.08],off:110,src:"https://www.benq.com/en-us/projector/gaming/tk700sti/spec.html",ks:{m:"2D",v:30,h:30,a:1,t:"2D, (Auto) Vertical ± 30 degrees; Horizontal ± 30 degrees",src:"https://www.benq.com/en-us/projector/gaming/tk700sti/spec.html"}}],
 ['BenQ',"Short throw home & gaming","TK705STi",3000,3840,2160,"1DLP 4LED \u00b7 4K UHD XPR",null,{fx:[0.8,0.8],off:100,src:"https://www.benq.com/en-us/projector/home-projectors/tk705sti/spec.html",ks:{m:"2D",v:30,h:20,a:1,t:"2D, (Auto)Vertical ±30 degrees; (Auto)Horizontal ±20 degrees",src:"https://www.benq.com/en-us/projector/home-projectors/tk705sti/spec.html"}}],
 ['BenQ',"Short throw home & gaming","TK710STi",3200,3840,2160,"1DLP laser \u00b7 4K UHD XPR",null,{fx:[0.69,0.83],off:102.5,src:"https://www.benq.com/en-us/business/golf-simulator-projector/tk710sti/specifications.html",ks:{m:"2D",v:30,h:30,t:"Keystone Adjustment: Vertical ±30 degrees; Horizontal ±30 degrees; Rotation ±30 degrees | Corner Fit: N/A",src:"https://www.benq.com/en-us/business/golf-simulator-projector/tk710sti/specifications.html"}}],
 ['BenQ',"Short throw home & gaming","X500i",2200,3840,2160,"1DLP 4LED \u00b7 4K UHD XPR",null,{fx:[0.69,0.83],off:102.5,src:"https://www.benq.com/en-us/projector/gaming/x500i/spec.html",ks:{m:"2D",v:30,h:30,a:1,t:"2D, (Auto) Vertical ± 30 degrees; Horizontal ± 30 degrees",src:"https://www.benq.com/en-us/projector/gaming/x500i/spec.html"}}],
 ['BenQ',"Short throw installation (lens shift)","LK936ST",5100,3840,2160,"1DLP laser \u00b7 4K UHD XPR",null,{fx:[0.81,0.89],off:0,sv:[-60,60],sh:23,src:"https://www.benq.com/en-us/business/projector/lk936st/specifications.html",ks:{m:"2D",v:40,h:40,c:1,t:"3D, Vertical ± 40 degrees; Horizontal ± 40 degrees; Rotation ± 40 degrees (overview: '3D Keystone and Corner Fit for Ideal Projection Alignment')",src:"https://www.benq.com/en-us/business/projector/lk936st/specifications.html"}}],
 ['BenQ',"Short throw installation (lens shift)","LK936ST+",5100,3840,2160,"1DLP laser \u00b7 4K UHD XPR",null,{fx:[0.81,0.89],sv:[-60,60],sh:23,src:"https://www.benq.com/content/dam/bb/de/produkt/projektor/Installationsprojektoren/LK936STplus/030322-LK936ST+_datenblatt_de.pdf",ks:{m:"2D",v:40,h:40,c:1,t:"3D keystone, V: ±40 degree; H: ±40 degree; R: ±40 degree (cs-cz spec page; DE datasheet: '3D keystone, V: ±40 Grad; H: ±40 Grad'; overview describes adjusting each corner separately)",src:"https://www.benq.eu/cs-cz/business/projector/lk936stplus/specifications.html"}}],
 ['BenQ',"Short throw installation (lens shift)","LK953ST",5000,3840,2160,"1DLP laser \u00b7 4K UHD XPR",null,{fx:[0.81,0.89],off:0,sv:[-60,60],sh:23,src:"https://www.benq.com/en-us/business/projector/lk953st/specifications.html",ks:{m:"1D",v:30,t:"1D, Vertical ± 30 degrees",src:"https://www.benq.com/en-us/business/projector/lk953st/specifications.html"}}],
 ['BenQ',"Short throw installation (lens shift)","LK954ST",5100,3840,2160,"1DLP laser \u00b7 4K UHD XPR",null,{fx:[0.81,0.89],off:0,sv:[-60,60],sh:23,src:"https://www.benq.eu/en-uk/business/projector/lk954st/specifications.html",ks:{m:"2D",v:40,h:40,c:1,t:"3D, Vertical ± 40 degrees; Horizontal ± 40 degrees; Rotation ± 40 degrees (overview: '2D Keystone and Corner Fit for Ideal Projection Alignment')",src:"https://www.benq.eu/en-uk/business/projector/lk954st/specifications.html"}}],
 ['BenQ',"Short throw installation (lens shift)","LU935ST",5500,1920,1200,"1DLP laser",null,{fx:[0.81,0.89],off:0,sv:[-60,60],sh:23,src:"https://www.benq.com/en-us/business/golf-simulator-projector/lu935st/specifications.html",ks:{m:"2D",v:30,h:30,c:1,t:"Vertical ±30 degrees; Horizontal ±30 degrees; Corner Fit: Yes",src:"https://www.benq.com/en-us/business/golf-simulator-projector/lu935st/specifications.html"}}],
 ['BenQ',"Short throw installation (lens shift)","LU951ST",5000,1920,1200,"1DLP laser",null,{fx:[0.81,0.89],off:0,sv:[-60,60],sh:23,src:"https://www.benq.com/en-us/business/projector/lu951st/specifications.html",ks:{m:"2D",v:30,h:30,c:1,t:"2D, Vertical ± 30 degrees; Horizontal ± 30 degrees (feature list: \"2D keystone and corner fit\")",src:"https://www.benq.com/en-us/business/projector/lu951st/specifications.html"}}],
 ['BenQ',"Short throw installation (lens shift)","LU960ST",5500,1920,1200,"1DLP laser",null,{fx:[0.77,0.84],off:0,sv:[-62,62],sh:24,src:"https://www.benq.eu/en-uk/business/projector/lu960st/specifications.html",ks:{m:"2D",v:30,h:30,c:1,t:"2D, Vertical ± 30 degrees; Horizontal ± 30 degrees (feature list: \"Corner fit/ 2D keystone/ Digital shrink and shift\")",src:"https://www.benq.eu/en-uk/business/projector/lu960st/specifications.html"}}],
 ['BenQ',"Short throw installation (lens shift)","LU960ST2",5200,1920,1200,"1DLP laser",null,{fx:[0.5,0.5],off:0,sv:[-55,55],sh:23,src:"https://www.benq.com/en-us/business/projector/lu960st2/specifications.html",ks:{m:"2D",v:30,h:30,c:1,t:"2D, Vertical ± 30 degrees; Horizontal ± 30 degrees",src:"https://www.benq.eu/en-uk/business/projector/lu960st2/specifications.html"}}],
 ['BenQ',"Short throw simulation & mapping","AH30ST",3000,1920,1080,"1DLP 4LED",null,{fx:[0.69,0.83],off:102.5,src:"https://www.benq.com/en-us/projector/golf/ah30st/spec.html",ks:{m:"2D",v:30,h:30,a:1,t:"2D, (Auto) Vertical ± 30 degrees; Horizontal ± 30 degrees",src:"https://www.benq.com/en-us/projector/golf/ah30st/spec.html"}}],
 ['BenQ',"Short throw simulation & mapping","AH500ST",4000,1920,1080,"1DLP laser",null,{fx:[0.499,0.499],off:112,src:"https://www.benq.com/en-us/business/house-mapping-projector/ah500st/specifications.html",ks:{m:"2D",v:30,h:30,c:1,t:"2D, Vertical ± 30 degrees; Horizontal ± 30 degrees; Corner Fit: Yes",src:"https://www.benq.com/en-us/business/house-mapping-projector/ah500st/specifications.html"}}],
 ['BenQ',"Short throw simulation & mapping","AH700ST",4000,1920,1080,"1DLP laser",null,{fx:[0.69,0.83],off:102.5,src:"https://www.benq.com/en-us/projector/golf/ah700st/spec.html",ks:{m:"2D",v:30,h:30,t:"2D, Vertical ± 30 degrees; Horizontal ± 30 degrees",src:"https://www.benq.com/en-us/projector/golf/ah700st/spec.html"}}],
 ['BenQ',"Short throw simulation & mapping","AK700ST",4000,3840,2160,"1DLP laser \u00b7 4K UHD XPR",null,{fx:[0.69,0.83],off:102.5,src:"https://www.benq.com/en-us/projector/golf/ak700st/spec.html",ks:{m:"2D",v:30,h:30,t:"3D, Vertical ± 30 degrees; Horizontal ± 30 degrees; Rotation ± 30 degrees",src:"https://www.benq.com/en-us/projector/golf/ak700st/spec.html"}}],
 ['BenQ',"Short throw simulation & mapping","AK800ST",5000,3840,2160,"1DLP laser \u00b7 4K UHD XPR",null,{fx:[0.69,0.83],off:102.5,src:"https://www.benq.com/en-us/projector/golf/ak800st/spec.html",ks:{m:"2D",v:30,h:30,t:"3D, Vertical ± 30 degrees; Horizontal ± 30 degrees; Rotation ± 30 degrees",src:"https://www.benq.com/en-us/projector/golf/ak800st/spec.html"}}],
 ['BenQ',"Short throw simulation & mapping","AK900ST",6000,3840,2160,"1DLP laser \u00b7 4K UHD XPR",null,{fx:[0.81,0.89],sv:[-60,60],sh:23,src:"https://www.benq.com/en-us/projector/golf/ak900st/spec.html",ks:{m:"2D",v:30,h:30,t:"3D, Vertical ± 30 degrees; Horizontal ± 30 degrees; Rotation ± 30 degrees",src:"https://www.benq.com/en-us/projector/golf/ak900st/spec.html"}}],
 ['BenQ',"Short throw simulation & mapping","AW30ST",3200,1280,800,"1DLP 4LED",null,{fx:[0.72,0.87],off:100,src:"https://www.benq.com/en-us/projector/golf/aw30st/spec.html",ks:{m:"2D",v:30,h:30,a:1,t:"2D, (Auto) Vertical ± 30 degrees; Horizontal ± 30 degrees",src:"https://www.benq.com/en-us/projector/golf/aw30st/spec.html"}}],
 ['BenQ',"Short throw simulation & mapping","LH600ST",2500,1920,1080,"1DLP LED",null,{fx:[0.69,0.83],off:100,src:"https://www.benq.com/en-us/business/golf-simulator-projector/lh600st/specifications.html",ks:{m:"2D",v:30,h:30,c:1,t:"Vertical ±30 degrees; Horizontal ±30 degrees; Corner Fit: Yes",src:"https://www.benq.com/en-us/business/golf-simulator-projector/lh600st/specifications.html"}}],
 ['BenQ',"Short throw simulation & mapping","LH600ST+",3000,1920,1080,"1DLP 4LED",null,{fx:[0.69,0.83],off:102.5,src:"https://www.benq.com/en-us/business/projector/lh600st-plus/specifications.html",ks:{m:"2D",v:30,h:30,c:1,a:1,t:"2D, (Auto) Vertical ± 30 degrees; Horizontal ± 30 degrees (feature list: \"Screen Fill, 2D Keystone, and Corner Fit\")",src:"https://www.benq.com/en-us/business/projector/lh600st-plus/specifications.html"}}],
 ['BenQ',"Short throw simulation & mapping","LH830ST",4000,1920,1080,"1DLP laser",null,{fx:[0.496,0.496],off:116,src:"https://www.benq.com/en-us/business/projector/lh830st/specifications.html",ks:{m:"2D",v:30,h:30,a:1,t:"2D, (Auto) Vertical ± 30 degrees; Horizontal ± 30 degrees",src:"https://www.benq.com/en-us/business/projector/lh830st/specifications.html"}}],
 ['BenQ',"Short throw simulation & mapping","LH835ST",4000,1920,1080,"1DLP laser",null,{fx:[0.69,0.83],off:102.5,src:"https://www.benq.eu/en-uk/business/projector/lh835st/specifications.html",ks:{m:"2D",v:30,h:30,t:"2D, Vertical ± 30 degrees; Horizontal ± 30 degrees",src:"https://www.benq.eu/en-uk/business/projector/lh835st/specifications.html"}}],
 ['BenQ',"Short throw simulation & mapping","LH860ST",5000,1920,1080,"1DLP laser",null,{fx:[0.5,0.5],off:105,src:"https://www.benq.com/en-us/projector/house-mapping/lh860st/spec.html",ks:{m:"2D",v:30,h:30,t:"2D, Vertical ± 30 degrees; Horizontal ± 30 degrees",src:"https://www.benq.com/en-us/projector/house-mapping/lh860st/spec.html"}}],
 ['BenQ',"Short throw simulation & mapping","LK830ST",4000,3840,2160,"1DLP laser \u00b7 4K UHD XPR",null,{fx:[0.496,0.496],off:114,src:"https://www.benq.com/en-us/business/projector/lk830st/specifications.html",ks:{m:"2D",v:30,h:30,a:1,t:"2D, (Auto) Vertical ± 30 degrees; Horizontal ± 30 degrees",src:"https://www.benq.com/en-us/business/projector/lk830st/specifications.html"}}],
 ['BenQ',"Short throw simulation & mapping","LK835ST",4000,3840,2160,"1DLP laser \u00b7 4K UHD XPR",null,{fx:[0.69,0.83],off:102.5,src:"https://www.benq.eu/en-uk/business/projector/lk835st/specifications.html",ks:{m:"2D",v:30,h:30,t:"3D, Vertical ± 30 degrees; Horizontal ± 30 degrees; Rotation ± 30 degrees",src:"https://www.benq.eu/en-uk/business/projector/lk835st/specifications.html"}}],
 ['BenQ',"Short throw simulation & mapping","LW500ST",2000,1280,800,"1DLP LED",null,{fx:[0.72,0.87],off:100,src:"https://www.benq.com/en-us/business/golf-simulator-projector/lw500st/specifications.html",ks:{m:"2D",v:30,h:30,c:1,t:"Vertical ±30 degrees; Horizontal ±30 degrees; Corner Fit: Yes",src:"https://www.benq.com/en-us/business/golf-simulator-projector/lw500st/specifications.html"}}],
 ['BenQ',"Short throw simulation & mapping","LW600ST",2800,1280,800,"1DLP LED",null,{fx:[0.72,0.87],off:100,src:"https://www.benq.com/en-us/business/golf-simulator-projector/lw600st/specifications.html",ks:{m:"2D",v:30,h:30,c:1,t:"Vertical ±30 degrees; Horizontal ±30 degrees; Corner Fit: Yes",src:"https://www.benq.com/en-us/business/golf-simulator-projector/lw600st/specifications.html"}}],
 ['BenQ',"Short throw simulation & mapping","LW600ST+",3200,1280,800,"1DLP 4LED",null,{fx:[0.72,0.87],off:100,src:"https://www.benq.com/en-us/business/projector/lw600st-plus/specifications.html",ks:{m:"2D",v:30,h:30,c:1,a:1,t:"2D, (Auto) Vertical ± 30 degrees; Horizontal ± 30 degrees (feature list: \"Screen Fill, 2D Keystone, and Corner Fit\")",src:"https://www.benq.com/en-us/business/projector/lw600st-plus/specifications.html"}}],
 ['BenQ',"Short throw simulation & mapping","LW830ST",4000,1280,800,"1DLP laser",null,{fx:[0.521,0.521],off:112,src:"https://www.benq.com/en-us/business/projector/lw830st/specifications.html",ks:{m:"2D",v:30,h:30,a:1,t:"2D, (Auto) Vertical ± 30 degrees; Horizontal ± 30 degrees",src:"https://www.benq.com/en-us/business/projector/lw830st/specifications.html"}}],
 ['BenQ',"Ultra short throw","LH856UST",3500,1920,1080,"1DLP laser",null,{fx:[0.33,0.33],off:124.6,src:"https://www.benq.com/en-us/business/projector/lh856ust/specifications.html",ks:{m:"2D",v:15,h:15,t:"2D, Vertical ± 15 degrees; Horizontal ± 15 degrees",src:"https://www.benq.com/en-us/business/projector/lh856ust/specifications.html"}}],
 ['BenQ',"Ultra short throw","LH890UST",4000,1920,1080,"1DLP laser",null,{fx:[0.23,0.23],off:118.8,src:"https://www.benq.com/en-us/business/projector/lh890ust/specifications.html",ks:{m:"2D",v:20,h:20,t:"2D, Vertical ± 20 degrees; Horizontal ± 20 degrees",src:"https://www.benq.com/en-us/business/projector/lh890ust/specifications.html"}}],
 ['BenQ',"Ultra short throw","LH890USTD",4000,1920,1080,"1DLP laser",null,{fx:[0.23,0.23],unc:1,off:118.8,src:"https://www.projectorcentral.com/BenQ-LH890USTD.htm",ks:{m:"2D",v:20,h:20,c:1,t:"2D keystone, Vertical ± 20 & Horizontal ± 20 degrees; Feature: 2D Keystone, Corner Fit",src:"https://www.benq.eu/nl-nl/business/projector/lh890ustd/specifications.html"}}],
 ['BenQ',"Ultra short throw","LU895UST",5000,1920,1200,"1DLP laser",null,{fx:[0.253,0.253],off:117,src:"https://www.benq.com/en-us/business/projector/lu895ust/specifications.html",ks:{m:"2D",v:15,h:14,t:"2D, Vertical ± 15 degrees; Horizontal ± 14 degrees",src:"https://www.benq.com/en-us/business/projector/lu895ust/specifications.html"}}],
 ['BenQ',"Ultra short throw","LU960UST",5200,1920,1200,"1DLP laser",null,{fx:[0.25,0.25],off:122,src:"https://www.benq.com/en-us/business/projector/lu960ust/specifications.html",ks:{m:"2D",v:30,h:30,t:"2D, Vertical ± 30 degrees; Horizontal ± 30 degrees",src:"https://www.benq.com/en-us/business/projector/lu960ust/specifications.html"}}],
 ['BenQ',"Ultra short throw","LW855UST",3500,1280,800,"1DLP laser",null,{fx:[0.35,0.35],off:121,sv:[-2,2],src:"https://www.benq.com/en-us/business/projector/lw855ust/specifications.html",ks:{m:"2D",v:15,h:15,t:"2D, Vertical ± 15 degrees; Horizontal ± 15 degrees",src:"https://www.benq.com/en-us/business/projector/lw855ust/specifications.html"}}],
 ['BenQ',"Ultra short throw","LW890UST",4000,1280,800,"1DLP laser",null,{fx:[0.24,0.24],off:117.3,src:"https://www.benq.com/en-us/business/projector/lw890ust/specifications.html",ks:{m:"2D",v:20,h:20,t:"2D, Vertical ± 20 degrees; Horizontal ± 20 degrees",src:"https://www.benq.com/en-us/business/projector/lw890ust/specifications.html"}}],
 ['BenQ',"Ultra short throw","LW890USTD",4000,1280,800,"1DLP laser",null,{fx:[0.24,0.24],unc:1,off:117.3,src:"https://www.projectorcentral.com/BenQ-LW890USTD.htm",ks:{m:"2D",v:20,h:20,c:1,t:"2D keystone, Vertical ± 20 & Horizontal ± 20 degrees; Feature: 2D Keystone, Corner Fit",src:"https://www.benq.eu/nl-nl/business/projector/lw890ustd/specifications.html"}}],
 ['BenQ',"Ultra short throw","LX890UST",4000,1024,768,"1DLP laser",null,{fx:[0.3,0.3],unc:1,src:"https://www.projectorcentral.com/BenQ-LX890UST.htm",ks:{m:"2D",v:20,h:20,c:1,t:"2D keystone, Vertical ± 20 & Horizontal ± 20 degrees; Feature: 2D Keystone, Corner Fit",src:"https://www.benq.eu/nl-nl/business/projector/lx890ust/specifications.html"}}],
 ['BenQ',"Ultra short throw","MH856UST",3500,1920,1080,"1DLP lamp",null,{fx:[0.33,0.33],unc:1,off:124,src:"https://www.projectorcentral.com/BenQ-MH856UST.htm",ks:{m:"2D",v:15,h:15,t:"2D; Vertical ± 15 degrees, Horizontal ± 15 degrees",src:"https://www.benq.eu/es-es/business/projector/mh856ust/specifications.html"}}],
 ['BenQ',"Ultra short throw","MH856UST+",3500,1920,1080,"1DLP lamp",null,{fx:[0.33,0.33],off:124,src:"https://www.benq.eu/en-uk/business/projector/mh856ustplus/specifications.html",ks:{m:"2D",v:15,h:15,c:1,t:"2D, Vertical ± 15 degrees; Horizontal ± 15 degrees; Feature: 2D Keystone, Corner Fit",src:"https://www.benq.eu/en-uk/business/projector/mh856ustplus/specifications.html"}}],
 ['BenQ',"Ultra short throw","MW855UST",3500,1280,800,"1DLP lamp",null,{fx:[0.35,0.35],unc:1,off:122,sv:[0,8],src:"https://www.projectorcentral.com/BenQ-MW855UST.htm",ks:{m:"2D",v:15,h:15,t:"2D; Vertical ± 15 degrees, Horizontal ± 15 degrees",src:"https://www.benq.eu/es-es/business/projector/mw855ust/specifications.html"}}],
 ['BenQ',"Ultra short throw","MW855UST+",3500,1280,800,"1DLP lamp",null,{fx:[0.35,0.35],off:122,sv:[-2,2],src:"https://www.benq.com/en-us/business/projector/mw855ustplus/specifications.html",ks:{m:"2D",v:15,h:15,c:1,t:"2D, Vertical ± 15 degrees; Horizontal ± 15 degrees",src:"https://www.benq.com/en-us/business/projector/mw855ustplus/specifications.html"}}],
 ['BenQ',"Ultra short throw","V5000i",2500,3840,2160,"1DLP RGB laser \u00b7 4K UHD XPR",null,{fx:[0.25,0.25],off:123.5,src:"https://www.benq.com/en-us/projector/tv-projector/v5000i/spec.html",ks:{m:"2D",v:30,h:30,a:1,t:"2D, (Auto) Vertical ± 30 degrees; Horizontal (Auto) ± 30 degrees",src:"https://www.benq.com/en-us/projector/tv-projector/v5000i/spec.html"}}],
 ['BenQ',"Ultra short throw","V5010i",2500,3840,2160,"1DLP RGB laser \u00b7 4K UHD XPR",null,{fx:[0.25,0.25],off:123.5,src:"https://www.benq.com/en-us/projector/tv-projector/v5010i/spec.html",ks:{m:"2D",v:30,h:30,a:1,t:"2D, (Auto) Vertical ± 30 degrees; Horizontal (Auto) ± 30 degrees",src:"https://www.benq.com/en-us/projector/tv-projector/v5010i/spec.html"}}],
 ['BenQ',"Ultra short throw","V7000i",2500,3840,2160,"1DLP laser \u00b7 4K UHD XPR",null,{fx:[0.252,0.252],off:124.5,src:"https://www.benq.eu/en-uk/projector/tv-projector/v7000i/spec.html",ks:{m:"1D",v:30,t:"1D, Vertical ± 30 degrees",src:"https://www.benq.eu/en-uk/projector/tv-projector/v7000i/spec.html"}}],
 ['BenQ',"Ultra short throw","V7050i",2500,3840,2160,"1DLP laser \u00b7 4K UHD XPR",null,{fx:[0.252,0.252],off:124.5,src:"https://www.benq.com/en-us/projector/tv-projector/v7050i/spec.html",ks:{m:"1D",v:30,t:"1D, Vertical ± 30 degrees",src:"https://www.benq.com/en-us/projector/tv-projector/v7050i/spec.html"}}]
];
const MODELS=RAW.map(r=>({id:(r[0]+'-'+r[2]).toLowerCase().replace(/[^a-z0-9]+/g,'-'),mfr:r[0],series:r[1],name:r[2],line:r[2].split(/[- ]/)[0],lm:r[3],rw:r[4],rh:r[5],tech:r[6],fam:r[7],...(r[8]||{})}));
/* chip size in mm (Barco Lens Calculator), for lenses with an image circle */
{const C={WQ:[19,12],WU:[21,13],N4K:[22,12],F4K:[19,12],FW:[21,13],F80:[15,9],G50:[15,9],G60:[15,9],G62:[15,9],G100:[21,13],I600:[17,11]};
  MODELS.forEach(m=>{if(m.mfr==='Barco')m.chip=C[m.line]||C[m.tc]||null;});}
/* the keys a lens's or family's `by` / `no` lists can name: model id or name, line (UDX, F80…), chip class, series */
const bodyKeys=m=>[m.id,m.name,m.line,m.tc,m.cls,m.series];
/* Christie body classes: which LTR table (lens list, shift, throw) a body follows */
MODELS.forEach(m=>{if(m.mfr!=='Christie')return;const n=m.name;
  m.cls=/^(D4K25|D4K35|Mirage 4K25|Mirage 4K35|Roadie)/.test(n)?'LAMP':/^(Boxer|Mirage 304K)/.test(n)?'BOX':/^(D4K40-RGB|Mirage 4K40-RGB)$/.test(n)?'RGB40'
    :/^DWU(23|19|15)-HS/.test(n)?'HSD':/^D(20|16)WU-HS/.test(n)?'HS20WU':n==='D20HD-HS'?'HS20HD':n==='D13WU-HS'?'HS13WU':n==='D13HD-HS'?'HS13HD':/^4K(10|7)-HS/.test(n)?'HS4K'
    :/^Crimson HD/.test(n)?'CRHD':/^Crimson WU/.test(n)?'CRWU':n==='M 4K25 RGB'?'M4K':n==='M 4K+25 RGB'?'M4KP'
    :/^DWU(1400|1100|880)-GS/.test(n)?'GSN':/^DWU(1075|850)-GS/.test(n)?'GSO':/^DHD(1075|850)-GS/.test(n)?'GSOHD':n==='DWU599-GS'?'GS599':n==='DHD599-GS'?'GS599HD':null;
  if(m.cls==='HS4K')m.tc='HS4K';
  /* mounting, from the same manuals / datasheets */
  const any={ceil:true,port:true,free:true};
  m.orient=m.cls==='LAMP'?(/^(D4K35|Mirage 4K35)/.test(n)?{ceil:false,port:false,tilt:15,roll:15,est:n!=='D4K35',note:'Xenon: keep within ±15° tilt and ±15° roll; the inverted setting only flips the image'}
      :/^(D4K25|Mirage 4K25)/.test(n)?{ceil:false,port:true,tilt:15,est:true,note:'Portrait only with the lamp door facing down; ±15° tilt'}
      :{ceil:false,port:false,tilt:15,roll:15,est:true,note:'No Roadie manual found; assumed to share the D4K35’s xenon limits'})
    :m.cls==='GS599'||m.cls==='GS599HD'?{...any,note:'Portrait needs the Portrait Side Cover, with that one side facing down'}
    :/^(Griffyn|Boxer)/.test(n)?{...any,note:'Portrait needs a rigging frame rated for the load'}
    :m.cls==='RGB40'?{...any,est:true,note:'Omnidirectional; portrait isn’t mentioned separately'}:{...any};});
/* fixed-lens models (extra fx:[min,max]) carry their own one-lens family */
MODELS.forEach(m=>{if(!m.fx)return;const [a,b]=m.fx;m.fam='FX:'+m.id;
  FAM[m.fam]={name:`Built-in ${a===b?a+':1 fixed':a+'–'+b+':1 zoom'}`,src:m.src||'',verified:!m.unc,fixed:true,lenses:[{id:'fx',name:`Built-in ${a===b?a+':1 fixed lens':a+'–'+b+':1 zoom'}`,min:a,max:b}]};});
/* lens shift limits. off = maker's "projection offset" (image bottom above the lens axis as % of image height: 100% = bottom edge on
   the axis, 0% = centred), so the image centre sits at base = off − 50. sv (V range) and sh (±H) adjust around base; a lens's own
   base / sv / sh win over the body's, and a family can set defaults (sv / sh / env) for all its lenses. `by` on a lens or family
   overrides them for one series or model. env 'diamond' = V and H share one budget. A known offset with no range is fixed.
   null = unknown, so anything goes. */
function shiftSpec(m,lens){if(!m)return null;const F=(m.fam&&FAM[m.fam])||{},pick=o=>{if(o)for(const k of bodyKeys(m))if(k&&o[k])return o[k];return {};};
  /* most specific first: this lens on this body, the lens, the body, the family on this body, the family */
  const lb=pick(lens&&lens.by),fb=pick(F.by),L=[lb,lens||{},m,fb,F],first=k=>{for(const o of L)if(o[k]!=null)return o[k];return null;};
  const base=lb.base!=null?lb.base:lens&&lens.base!=null?lens.base:m.off>0?+(m.off-50).toFixed(2):0;
  const sv=first('sv'),sh=first('sh')||0,env=first('env')||'rect',D=first('D'),hr=Array.isArray(sh)?sh:[-sh,sh];
  const circ=D&&m.chip?{R:D/2,W:m.chip[0],H:m.chip[1]}:null;
  if(sv)return {base,v:[base+sv[0],base+sv[1]],hr,h:Math.max(-hr[0],hr[1]),env,circ,fixed:sv[0]===sv[1]&&!hr[0]&&!hr[1]};
  if(m.off!=null||lens&&lens.base!=null)return {base,v:[base,base],hr:[0,0],h:0,fixed:true,env};return null;}
const hRange=ss=>ss.hr[0]===-ss.hr[1]?`±${ss.hr[1]}%`:`${ss.hr[0]}% to +${ss.hr[1]}%`;
function restShift(m,lens){const s=shiftSpec(m,lens);return s?clamp(s.base,s.v[0],s.v[1]):0;}
/* how much of the shift range is in use on each axis (1 = at the limit). A 'diamond' envelope trades V against H: fv + fh ≤ 1.
   With an image circle the chip's corners must stay inside it: ((|h|+½)·W)² + ((|v|+½)·H)² ≤ R², shifts as fractions of the image */
function circFrac(c,v,h){const k=((Math.abs(h)/100+.5)*c.W)**2+((Math.abs(v)/100+.5)*c.H)**2,k0=(.5*c.W)**2+(.5*c.H)**2;return c.R*c.R>k0?Math.max(0,(k-k0)/(c.R*c.R-k0)):Infinity;}
function circMax(c,other,oSize,size){const r=c.R*c.R-((Math.abs(other)/100+.5)*oSize)**2;return r>0?Math.max(0,(Math.sqrt(r)/size-.5)*100):0;}
function shiftUse(ss,v,h){const dv=v-ss.base,vm=dv>=0?ss.v[1]-ss.base:ss.base-ss.v[0],hm=h>=0?ss.hr[1]:-ss.hr[0];
  const fv=Math.abs(dv)<.05?0:vm>0?Math.abs(dv)/vm:Infinity,fh=Math.abs(h)<.05?0:hm>0?Math.abs(h)/hm:Infinity;
  const fc=ss.circ&&(fv||fh)?circFrac(ss.circ,v,h):0;
  return {fv,fh,fc,f:Math.max(ss.env==='diamond'?fv+fh:Math.max(fv,fh),fc)};}
/* pull one axis back inside the envelope, leaving the other alone; true if it had to move */
function clampShift(p,axis){const ss=shiftSpec(modelOf(p),lensOf(p));if(!ss||ss.fixed)return false;const u=shiftUse(ss,p.shiftV,p.shiftH),c=ss.circ;
  if(axis==='v'){const k=ss.env==='diamond'?clamp(1-u.fh,0,1):1;let lo=ss.base-k*(ss.base-ss.v[0]),hi=ss.base+k*(ss.v[1]-ss.base);
    if(c){const mx=circMax(c,p.shiftH,c.W,c.H);lo=Math.max(lo,-mx);hi=Math.min(hi,mx);}
    const v=+clamp(p.shiftV,Math.min(lo,hi),hi).toFixed(2);if(Math.abs(v-p.shiftV)<1e-6)return false;p.shiftV=v;return true;}
  const k=ss.env==='diamond'?clamp(1-u.fv,0,1):1;let lo=k*ss.hr[0],hi=k*ss.hr[1];
  if(c){const mx=circMax(c,p.shiftV,c.H,c.W);lo=Math.max(lo,-mx);hi=Math.min(hi,mx);}
  const h=+clamp(p.shiftH,Math.min(lo,hi),hi).toFixed(2);if(Math.abs(h-p.shiftH)<1e-6)return false;p.shiftH=h;return true;}
/* mounting: ceil = can hang upside down, port = can run on its side (portrait), free = any tilt (360°), tilt = max ± pitch
   in degrees when it isn't free. Keyed by "maker|series"; a model's own orient wins. Missing = not in the catalog, so nothing is checked. */
const ORIENT={
  'Barco|UDX':{ceil:true,port:true,free:true},'Barco|UDM':{ceil:true,port:true,free:true},'Barco|QDX':{ceil:true,port:true,free:true},
  'Barco|HDF / HDX':{ceil:true,port:true,roll:15,note:'Any pitch; side-to-side tilt within ±15°, and portrait only with the lamp door at the bottom (HDF limits taken from the HDX manual)'},
  'Barco|G Series':{ceil:true,port:true,free:true},'Barco|I Series':{ceil:true,port:true,free:true},'Barco|F Series':{ceil:true,port:true,free:true}};
/* BenQ: 360° / portrait claims from the product overview pages, lamp tilt limits from BenQ lamp-model manuals */
{const full='LU9235 LU9245 LU9255 LU9715 LU9750 LU9800 LU9915 LK936ST LK936ST+ LK954ST LU951ST LK953ST LU960ST LU960ST2 LU960UST LU785 LH830ST LK830ST LW830ST'.split(' '),
  any='LH930 LK935 LK952 LU710 LU930 LU935 LU950 LU951 LU895UST'.split(' '),tv='V5000i V5010i V7000i V7050i'.split(' '),
  portable='GP100A GS2 GS50 GV1 GV10 GV11 GV30 GV31 GV32 GV50 GV50P'.split(' ');
  MODELS.forEach(m=>{if(m.mfr!=='BenQ'||m.orient)return;const n=m.name;
    m.orient=full.includes(n)?{ceil:true,port:true,free:true,est:n==='LU9245'||n==='LU9255'}
      :any.includes(n)?{ceil:true,free:true,note:'BenQ lists 360° installation but doesn’t mention portrait'}
      :tv.includes(n)?{ceil:false,port:false,tilt:0,est:true,note:'Made to sit on a console in front of the screen'}
      :n==='GP520'?{ceil:true,note:'BenQ: front, side, inverted or upward projection from the 1/4" screw mount'}
      :portable.includes(n)?{ceil:false,port:false,est:true,note:'Portable: upward projection from its own stand, not a ceiling hang'}
      :/lamp/.test(m.tech)?{ceil:true,port:false,tilt:15,est:true,note:'BenQ lamp models: keep within ±15° front to back and ±10° side to side'}
      :{ceil:true,est:true,note:'Ceiling mount listed; BenQ doesn’t say whether it can run on its side or at any tilt'};});}
MODELS.forEach(m=>{if(m.mfr==='Barco'&&m.line==='F70')m.orient={ceil:true,port:true,free:true,est:true,note:'Assumed from the F90, which shares its platform'};});
function orientOf(m){return m&&(m.orient||ORIENT[m.mfr+'|'+m.series])||null;}
MODELS.push({id:'custom',mfr:'Other',series:'Custom',name:'Custom projector…',lm:10000,rw:1920,rh:1200,tech:'Enter your own specs',fam:null,custom:true});
const MODEL=Object.fromEntries(MODELS.map(m=>[m.id,m]));
/* renamed catalog entries: old ids in saved plans → the real model */
MODEL['barco-qdx-n4k-native-4k-40k-class-']=MODEL['barco-qdx-n4k45'];
const CUSTOM_LENS={id:'custom',name:'Custom lens / zoom range…',custom:true};

/* ---------- My equipment: user-defined projectors and lenses, kept in this browser and inside saved plans ---------- */
let LIB={projectors:[],lenses:[]};
function loadLib(){try{const j=localStorage.getItem('throwline:lib');if(j){const o=JSON.parse(j);LIB={projectors:Array.isArray(o.projectors)?o.projectors:[],lenses:Array.isArray(o.lenses)?o.lenses:[]};}}catch(e){}}
function saveLib(){try{localStorage.setItem('throwline:lib',JSON.stringify(LIB));}catch(e){}}
function mergeLib(o){if(!o)return 0;let n=0;['projectors','lenses'].forEach(k=>(Array.isArray(o[k])?o[k]:[]).forEach(it=>{if(!it||!it.name)return;if(!it.id)it.id=(k==='projectors'?'u-':'ul-')+Math.random().toString(36).slice(2,9);if(!LIB[k].some(x=>x.id===it.id)){LIB[k].push(it);n++;}}));saveLib();return n;}
function userModel(id){const u=LIB.projectors.find(x=>x.id===id);return u?{id:u.id,mfr:u.mfr||'My equipment',series:'My equipment',name:u.name,lm:+u.lm||1000,rw:+u.rw||1920,rh:+u.rh||1080,tech:u.tech||'Custom specs',fam:FAM[u.fam]?u.fam:null,user:true}:null;}
function userLenses(){return LIB.lenses.map(l=>({id:l.id,name:'My lens: '+l.name,min:Math.min(+l.min,+l.max),max:Math.max(+l.min,+l.max),lm:l.lm!=null&&l.lm!==''?(+l.lm)/100:1,note:l.note||'',user:true}));}
function modelOf(p){if(p.model&&String(p.model).startsWith('u-')){const u=userModel(p.model);if(u)return u;}const m=MODEL[p.model]||MODELS[0];if(m.custom)return {...m,lm:p.cLm,rw:p.cRw,rh:p.cRh,name:p.cName||m.name};return m;}
function lensesFor(m){const F=m.fam?FAM[m.fam]:null,ks=bodyKeys(m);let ls=F?F.lenses:[];if(m.noBig)ls=ls.filter(l=>!l.big);
  /* strict families only offer a lens on bodies it has a throw ratio for */
  ls=ls.filter(l=>!(l.no&&l.no.some(k=>ks.includes(k)))&&!(F.strict&&l.tr&&!l.tr[m.tc||'WU']));return [...ls,...userLenses(),CUSTOM_LENS];}
function lensOf(p){const m=modelOf(p);const ls=lensesFor(m);return ls.find(l=>l.id===p.lens)||ls.find(l=>l.id===defaultLens(m))||ls[0];}
function lensRangeFor(l,m,p){
  if(l.custom)return [Math.min(p.cMin,p.cMax),Math.max(p.cMin,p.cMax)];
  if(l.tr){const c=m.tc||'WU';let r=l.tr[c];if(!r)r=l.tr.WU.map(v=>+(v*0.95).toFixed(2));return r;}
  return [l.min,l.max];
}
function lensRange(p){return lensRangeFor(lensOf(p),modelOf(p),p);}
function defaultLens(m){const ls=lensesFor(m);let best=ls[0],bd=1e9;for(const l of ls){if(l.custom)continue;const [a,b]=lensRangeFor(l,m,{});const d=Math.abs((a+b)/2-1.7);if(d<bd){bd=d;best=l;}}return best.id;}

/* ============================== STATE ============================== */
const COLORS=['#E8873A','#3E8FD8','#3FB27F','#C55BC4','#D9C14A','#E05A5A','#5BC7C7','#9C7CE8'];
/* People and performers. Body = vertical capsule; props = extra capsules [ax,ay,az, bx,by,bz, radius] in local metres
   (x = performer's right, y = up, z = toward the audience they face). Props block light exactly like bodies do. */
const PT={
  standing:{g:'Audience',label:'Standing adult',h:1.75,r:.22},
  child:{g:'Audience',label:'Standing child',h:1.15,r:.17},
  chair:{g:'Audience',label:'Seated on chair',h:1.32,r:.27,seat:'chair'},
  floor:{g:'Audience',label:'Seated on floor',h:.9,r:.32},
  wheel:{g:'Audience',label:'Wheelchair user',h:1.35,r:.36,seat:'wheel'},
  arms:{g:'Audience',label:'Standing, arms raised',h:2.2,r:.24},
  drums:{g:'Musicians',label:'Drummer at kit',h:1.35,r:.27,seat:'stool',props:[
    [0,.3,.48, 0,.3,.86, .28],[.5,0,.3, .5,.58,.3, .2],[-.24,.56,.4, -.24,.66,.4, .18],[0,.86,.6, .34,.9,.58, .15],
    [-.55,0,.32, -.55,.92,.32, .025],[-.72,.95,.32, -.38,.95,.32, .04],[-.62,0,.78, -.62,1.5,.78, .025],[-.86,1.5,.78, -.4,1.5,.78, .04],
    [.78,0,.66, .78,1.3,.66, .025],[.54,1.3,.66, 1.02,1.3,.66, .04]]},
  guitar:{g:'Musicians',label:'Guitarist',h:1.78,r:.22,props:[[-.2,1.0,.2, .62,1.4,.16, .13]]},
  bass:{g:'Musicians',label:'Bassist',h:1.8,r:.22,props:[[-.2,.95,.2, .8,1.52,.16, .13]]},
  vocal:{g:'Musicians',label:'Vocalist with mic stand',h:1.72,r:.21,props:[[0,0,.4, 0,1.55,.32, .035],[-.14,.02,.4, .14,.02,.4, .05]]},
  keys:{g:'Musicians',label:'Keyboardist',h:1.75,r:.22,props:[[-.66,.95,.42, .66,.95,.42, .1],[-.5,0,.42, -.5,.88,.42, .03],[.5,0,.42, .5,.88,.42, .03]]},
  horn:{g:'Musicians',label:'Horn / sax player',h:1.75,r:.22,props:[[0,1.05,.18, 0,1.5,.4, .1]]},
  violin:{g:'Musicians',label:'Violinist',h:1.75,r:.22,props:[[-.1,1.45,.12, .32,1.5,.42, .07]]},
  cello:{g:'Musicians',label:'Cellist (seated)',h:1.32,r:.27,seat:'chair',props:[[0,.1,.44, 0,1.22,.38, .2]]},
  dj:{g:'Musicians',label:'DJ at booth',h:1.78,r:.22,props:[[-.75,.85,.5, .75,.85,.5, .32]]}
};
const RISER_SIZES=[['2.44x1.22','4 × 8 ft deck'],['1.22x1.22','4 × 4 ft deck'],['2.44x2.44','8 × 8 ft drum riser'],['2.44x3.66','8 × 12 ft riser'],['2x1','2 × 1 m deck'],['custom','Custom size']];
const RISER_H=[['.2','8 in (0.2 m)'],['.4','16 in (0.4 m)'],['.6','24 in (0.6 m)'],['.8','32 in (0.8 m)'],['1','40 in (1.0 m)'],['custom','Custom height']];
const AMBIENT=[[0.1,'Blackout gallery / night field (0.1 lx)'],[1,'Dim gallery, rural night (1 lx)'],[5,'Urban night, exit signs (5 lx)'],[20,'Dusk, lit lobby spill (20 lx)'],[100,'Museum general lighting (100 lx)'],[400,'Office / civil twilight (400 lx)']];
let S;
let uidN=1;const uid=p=>p+(uidN++).toString(36)+Math.random().toString(36).slice(2,5);

function newProjector(over={}){
  const m=MODEL[over.model]||MODEL['barco-udx-4k32'];
  return Object.assign({id:uid('p'),name:'P'+(S?S.projectors.length+1:1),model:m.id,lens:defaultLens(m),zoom:.5,x:5,z:12,h:3.2,yaw:0,pitch:0,roll:0,shiftV:restShift(m,lensesFor(m).find(l=>l.id===defaultLens(m))),shiftH:0,content:'native',out:100,on:true,target:'auto',cLm:10000,cRw:1920,cRh:1200,cMin:1.2,cMax:1.8,cName:'My projector',cLensName:'My lens',lvl:'floor',autoMount:false,img:null,cost:null,ks:false,color:COLORS[(S?S.projectors.length:0)%COLORS.length]},over);
}
function newScreen(over={}){return Object.assign({id:uid('s'),name:'Screen '+(S?S.screens.length+1:1),type:'flat',w:6,h:3.375,aspect:'16:9',x:5,z:.15,elev:.5,yaw:0,tilt:0,R:8,convex:false,bend:'h',gain:1.0,cost:null},over);}
function newPerson(over={}){return Object.assign({id:uid('h'),type:'standing',x:5,z:6,hh:null,yaw:0,lvl:'floor'},over);}
function newRiser(over={}){return Object.assign({id:uid('r'),name:'Riser '+((S&&S.risers?S.risers.length:0)+1),w:2.44,d:1.22,h:.4,x:siteDims().W/2,z:2.5,yaw:0,gain:.08},over);}
function thDefaults(){return {stageW:18,stageD:11,stageH:1.0,flyH:16,apron:1.8,apronW:14,proW:13,proH:7.5,houseW:20,houseL:24,houseH:11,rise:1,run:12,
  seatW:15,seatD:15,seatFront:2.5,rowPitch:.95,seatPitch:.55,bal:true,balH:5.5,balD:7,balRows:5,wallGain:.12,stageGain:.08,cycGain:.8};}
/* a new plan keeps the saved options, so trying an example or the wizard doesn't lose them */
function freshState(){const ns=baseState();if(S){ns.options=S.options||[];ns.currency=S.currency;ns.proposal=S.proposal||ns.proposal;ns.look=S.look;}return ns;}
function baseState(){return {name:'Untitled plan',units:'ft',mode:'indoor',look:lookDefaults(),room:{L:14,W:10,H:4.5,wallGain:.85,floorGain:.3,ceilGain:.8,walls:true,floor:true,ceil:true},
  site:{L:70,W:60,rise:1,run:12,dir:0,gain:.18},th:thDefaults(),model:modelDefaults(),ambient:1,derate:85,uniformity:90,target:100,quality:'fine',beams:true,dist:'sel',view:'lum',lumUnit:'nits',
  projectors:[],screens:[],people:[],risers:[],guides:[],snap:true,guideText:true,sel:null,measures:[],crowds:[],dimsV:1,
  options:[],currency:'$',proposal:{by:'',for:'',notes:'',compare:true}};}

/* ============================== GEOMETRY HELPERS ============================== */
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
function slope(){return S.mode==='outdoor'&&S.site.run>0?S.site.rise/S.site.run:0;}
function thG(){const t=S.th;const W=Math.max(t.houseW,t.stageW);const pw=Math.min(t.proW,t.houseW-.4,t.stageW-.4);const aw=clamp(t.apronW,pw,t.houseW);
  const zP=t.stageD,zA=t.stageD+t.apron,L=zA+t.houseL;return {t,W,cx:W/2,pw,aw,zP,zA,L,rake:t.run>0?t.rise/t.run:0,zB:L-t.balD,H:Math.max(t.houseH,t.flyH)};}
function siteDims(){if(S.mode==='model'){return MODELGEO?{W:Math.max(1,MODELGEO.size[0]),L:Math.max(1,MODELGEO.size[2])}:{W:10,L:10};}if(S.mode==='theatre'){const g=thG();return {W:g.W,L:g.L};}return S.mode==='outdoor'?{W:S.site.W,L:S.site.L}:{W:S.room.W,L:S.room.L};}
function groundY(x,z){
  if(S.mode==='model')return modelGround(x,z);
  if(S.mode==='theatre'){const g=thG(),t=g.t;if(z<=g.zA){const hw=z<=g.zP?t.stageW/2:g.aw/2;if(Math.abs(x-g.cx)<=hw)return t.stageH;}return Math.max(0,z-g.zA)*g.rake;}
  if(S.mode!=='outdoor')return 0;const s=slope(),d=S.site.dir*D2R,{W,L}=siteDims();return s*((x-W/2)*Math.sin(d)+(z-L/2)*Math.cos(d));}
function onBalcony(x,z,lvl){if(S.mode!=='theatre'||lvl!=='balcony'||!S.th.bal)return false;const g=thG();return z>=g.zB-1e-6&&Math.abs(x-g.cx)<=S.th.houseW/2;}
function baseAt(x,z,lvl){return onBalcony(x,z,lvl)?S.th.balH:groundY(x,z);}
function lensPos(p){return V(p.x,baseAt(p.x,p.z,p.lvl)+p.h,p.z);}
function projBasis(p){const m=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(p.pitch*D2R,p.yaw*D2R,p.roll*D2R,'YXZ'));const e=m.elements;return {r:V(e[0],e[1],e[2]),u:V(e[4],e[5],e[6]),f:V(-e[8],-e[9],-e[10])};}
function screenMatrix(s){const m=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(s.tilt*D2R,s.yaw*D2R,0,'YXZ'));m.setPosition(s.x,groundY(s.x,s.z)+s.elev,s.z);return m;}
/* curved screens bend left to right ('h'), top to bottom ('v') or both ways ('both', a dish) */
function bendOf(s){return s.type!=='curved'?null:s.bend||'h';}
function arcOf(s){return bendOf(s)&&bendOf(s)!=='v'?Math.min(s.w/Math.max(s.R,.1),2*PI):0;}
function arcVOf(s){const b=bendOf(s);return b==='v'||b==='both'?Math.min(s.h/Math.max(s.R,.1),PI):0;}
function screenLocal(s,u,v){
  if(s.type!=='curved')return {p:[(u-.5)*s.w,v*s.h,0],n:[0,0,1]};
  /* th: angle across, ph: angle up; centre of curvature at z = +R (concave) or −R (convex); bottom edge stays at y = 0 */
  const R=Math.max(s.R,.1),A=arcOf(s),B=arcVOf(s),cv=s.convex?-1:1,th=(u-.5)*A,ph=(v-.5)*B;
  const st=Math.sin(th),ct=Math.cos(th),sp=Math.sin(ph),cp=Math.cos(ph);
  return {p:[A?R*st*cp:(u-.5)*s.w,B?R*(sp+Math.sin(B/2)):v*s.h,cv*(R-R*ct*cp)],n:[-cv*st*cp,-cv*sp,ct*cp]};
}
function screenWorld(s,u,v,M){M=M||screenMatrix(s);const l=screenLocal(s,u,v);const p=V(...l.p).applyMatrix4(M);const n=V(...l.n).transformDirection(M);return {p,n};}
function chordOf(s){const A=arcOf(s),R=s.R;if(!A)return s.w;return A>=PI?2*R:2*R*Math.sin(A/2);}
function chordHOf(s){const B=arcVOf(s);return B?2*s.R*Math.sin(B/2):s.h;}
function segsOf(a){return a?Math.max(8,Math.ceil(a/(4*D2R))):1;}
function riserMatrix(r){const m=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0,r.yaw*D2R,0));m.setPosition(r.x,groundY(r.x,r.z),r.z);return m;}
function riserTopAt(x,z){let best=-Infinity;for(const r of (S.risers||[])){const dx=x-r.x,dz=z-r.z,c=Math.cos(r.yaw*D2R),s=Math.sin(r.yaw*D2R);const lx=dx*c-dz*s,lz=dx*s+dz*c;
  if(Math.abs(lx)<=r.w/2&&Math.abs(lz)<=r.d/2)best=Math.max(best,groundY(r.x,r.z)+r.h);}return best;}
function personBase(h){return Math.max(baseAt(h.x,h.z,h.lvl),onBalcony(h.x,h.z,h.lvl)?-Infinity:riserTopAt(h.x,h.z));}
/* riser faces: local box x∈[-w/2,w/2], y∈[0,h], z∈[-d/2,d/2]; outward normals */
function riserFaces(r){const w=r.w,d=r.d,h=r.h;return [
  ['top','top',w,d,(u,v)=>[-w/2+u*w,h,-d/2+v*d],[0,1,0]],
  ['front','front',w,h,(u,v)=>[-w/2+u*w,v*h,d/2],[0,0,1]],
  ['back','back',w,h,(u,v)=>[w/2-u*w,v*h,-d/2],[0,0,-1]],
  ['left','left side',d,h,(u,v)=>[-w/2,v*h,-d/2+u*d],[-1,0,0]],
  ['right','right side',d,h,(u,v)=>[w/2,v*h,d/2-u*d],[1,0,0]]];}
function aspectVal(a){if(!a||a==='custom')return null;const [x,y]=a.split(':').map(Number);return x/(y||1);}

/* ============================== THREE SETUP ============================== */
const view=$('#view'),labelsEl=$('#labels');
const renderer=new THREE.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1));renderer.localClippingEnabled=true;
view.prepend(renderer.domElement);
const scene=new THREE.Scene();
const PCAM=new THREE.PerspectiveCamera(50,1,.05,2000);
/* Top uses a true plan camera (orthographic): one scale everywhere, like a drafted floor plan. userData.vh = view height in metres */
const OCAM=new THREE.OrthographicCamera(-1,1,1,-1,.05,4000);OCAM.userData.vh=20;
let camera=PCAM;
function fitCam(c,aspect){if(c.isOrthographicCamera){const h=c.userData.vh/2;c.left=-h*aspect;c.right=h*aspect;c.top=h;c.bottom=-h;}else c.aspect=aspect;c.updateProjectionMatrix();}
const viewAspect=()=>{const r=view.getBoundingClientRect();return r.width/Math.max(1,r.height);};
const controls=new THREE.OrbitControls(camera,renderer.domElement);
controls.enableDamping=true;controls.dampingFactor=.12;
scene.add(new THREE.HemisphereLight(0xffffff,0x444444,.9));
const dl=new THREE.DirectionalLight(0xffffff,.5);dl.position.set(5,10,7);scene.add(dl);
const G={surf:new THREE.Group(),objs:new THREE.Group(),beams:new THREE.Group(),aux:new THREE.Group(),outl:new THREE.Group(),guides:new THREE.Group()};
Object.values(G).forEach(g=>scene.add(g));
let surfaces=[],pickables=[];
function cssVar(n){return getComputedStyle(document.documentElement).getPropertyValue(n).trim()||'#888';}
let TC={};
function readTheme(){['--scene','--scene-grid','--wall-base','--screen-base','--riser-base','--prop','--person','--edge','--accent','--ink','--ax-x','--ax-y','--ax-z'].forEach(k=>TC[k]=new THREE.Color(cssVar(k)));scene.background=TC['--scene'];}
readTheme();
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{readTheme();dirty.objs=dirty.color=dirty.surf=true;});
new MutationObserver(()=>{readTheme();dirty.objs=dirty.color=dirty.surf=true;}).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});

function resize(){const r=view.getBoundingClientRect();renderer.setSize(r.width,r.height,false);const a=r.width/Math.max(1,r.height);fitCam(PCAM,a);fitCam(OCAM,a);}
new ResizeObserver(resize).observe(view);

/* ---------- surfaces (sampled grids) ---------- */
function disposeGroup(g){g.traverse(o=>{if(o.geometry)o.geometry.dispose();const ms=[].concat(o.material||[],o.userData.mat0||[]);ms.forEach(m=>{if(!m.userData.shared)m.dispose();});});while(g.children.length)g.remove(g.children[0]);}
function makeSurface(key,kind,label,nu,nv,fn,gain,ref,owner,pick){
  const N=nu*nv,P=new Float32Array(N*3),Nn=new Float32Array(N*3);
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const k=j*nu+i;const r=fn(i/(nu-1),j/(nv-1));P[k*3]=r.p.x;P[k*3+1]=r.p.y;P[k*3+2]=r.p.z;Nn[k*3]=r.n.x;Nn[k*3+1]=r.n.y;Nn[k*3+2]=r.n.z;}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(P,3));
  const col=new Float32Array(N*3);geo.setAttribute('color',new THREE.BufferAttribute(col,3));
  const a0=V(P[0],P[1],P[2]),a1=V(P[3],P[4],P[5]),a2=V(P[nu*3],P[nu*3+1],P[nu*3+2]);
  const gn=a1.clone().sub(a0).cross(a2.clone().sub(a0));const n0=V(Nn[0],Nn[1],Nn[2]);const flip=gn.dot(n0)<0;
  const idx=[];for(let j=0;j<nv-1;j++)for(let i=0;i<nu-1;i++){const a=j*nu+i,b=a+1,c=a+nu,d=c+1;if(flip)idx.push(a,d,b,a,c,d);else idx.push(a,b,d,a,d,c);}
  geo.setIndex(idx);
  const mat=new THREE.MeshBasicMaterial({vertexColors:true,side:kind==='screen'?THREE.DoubleSide:THREE.FrontSide});
  const mesh=new THREE.Mesh(geo,mat);mesh.userData.surfKey=key;
  if(pick){mesh.userData.pick=pick;pickables.push(mesh);}
  G.surf.add(mesh);
  return {key,kind,label,owner,rear:!!(kind==='screen'&&ref&&ref.rear),nu,nv,N,P,N3:Nn,col,mesh,gain,ref,E:new Float32Array(N),cnt:new Uint8Array(N),src:new Int8Array(N),sh:new Uint8Array(N)};
}
function buildSurfaces(){
  disposeGroup(G.surf);disposeGroup(G.aux);surfaces=[];pickables=pickables.filter(m=>!m.userData.surfKey);
  const q=S.quality==='fine'?1:.55;const step=.07/q;
  for(const s of S.screens){
    const M=screenMatrix(s);const len=arcOf(s)?arcOf(s)*s.R:s.w,ht=arcVOf(s)?arcVOf(s)*s.R:s.h;
    const nu=clamp(Math.round(len/step),16,arcOf(s)?260:180),nv=clamp(Math.round(ht/step),10,arcVOf(s)?200:140);
    surfaces.push(makeSurface('scr:'+s.id,'screen',s.name,nu,nv,(u,v)=>screenWorld(s,u,v,M),s.gain,s,'scr:'+s.id,{kind:'scr',id:s.id}));
  }
  for(const r of (S.risers||[])){const M=riserMatrix(r);const nrot=new THREE.Matrix3().setFromMatrix4(M);
    for(const [fk,fl,a,b,fn,n] of riserFaces(r)){const nn=V(...n).applyMatrix3(nrot).normalize();
      surfaces.push(makeSurface('rs:'+r.id+':'+fk,'riser',r.name+' '+fl,clamp(Math.round(a/(step*1.4)),3,48),clamp(Math.round(b/(step*1.4)),3,48),(u,v)=>({p:V(...fn(u,v)).applyMatrix4(M),n:nn}),r.gain,r,'rs:'+r.id,{kind:'rsr',id:r.id}));}}
  const rs=.22/q;
  if(S.mode==='indoor'){
    const {L,W,H}=S.room;const R=S.room;
    const n=(a)=>clamp(Math.round(a/rs),8,90);
    const mk=(k,lab,a,b,fn,g)=>surfaces.push(makeSurface(k,'room',lab,n(a),n(b),fn,g,null,null,null));
    if(R.floor)mk('floor','Floor',W,L,(u,v)=>({p:V(u*W,0,v*L),n:V(0,1,0)}),R.floorGain);
    if(R.ceil)mk('ceil','Ceiling',W,L,(u,v)=>({p:V(u*W,H,v*L),n:V(0,-1,0)}),R.ceilGain);
    if(R.walls){
      mk('wF','Front wall',W,H,(u,v)=>({p:V(u*W,v*H,0),n:V(0,0,1)}),R.wallGain);
      mk('wB','Back wall',W,H,(u,v)=>({p:V(u*W,v*H,L),n:V(0,0,-1)}),R.wallGain);
      mk('wL','Left wall',L,H,(u,v)=>({p:V(0,v*H,u*L),n:V(1,0,0)}),R.wallGain);
      mk('wR','Right wall',L,H,(u,v)=>({p:V(W,v*H,u*L),n:V(-1,0,0)}),R.wallGain);
    }
    const box=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(W,H,L)),new THREE.LineBasicMaterial({color:TC['--edge']}));box.position.set(W/2,H/2,L/2);box.userData.vedge=true;G.aux.add(box);
  }else if(S.mode==='model'){buildModelSurfaces(q);
  }else if(S.mode==='theatre'){buildTheatre(rs);
  }else{
    const {W,L}=S.site;const s=slope(),d=S.site.dir*D2R;const nrm=V(-s*Math.sin(d),1,-s*Math.cos(d)).normalize();
    const n=(a)=>clamp(Math.round(a/(rs*2.2)),12,110);
    surfaces.push(makeSurface('ground','room','Ground',n(W),n(L),(u,v)=>({p:V(u*W,groundY(u*W,v*L),v*L),n:nrm}),S.site.gain,null,null,null));
  }
  // grid lines following ground
  const {W,L}=siteDims();const pts=[];if(S.mode!=='theatre'&&S.mode!=='model'){const st=S.mode==='outdoor'?5:1;const lift=.004;
  for(let x=0;x<=W+1e-6;x+=st)pts.push(x,groundY(x,0)+lift,0,x,groundY(x,L)+lift,L);
  for(let z=0;z<=L+1e-6;z+=st)pts.push(0,groundY(0,z)+lift,z,W,groundY(W,z)+lift,z);
  const gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
  G.aux.add(new THREE.LineSegments(gg,new THREE.LineBasicMaterial({color:TC['--scene-grid'],transparent:true,opacity:.7})));}
  // occluder quads from screens
  buildOccluders();
}
let quads=[];
/* ============================== IMPORTED MODEL (SketchUp export: .dae / .obj / .stl / .glb) ============================== */
let RAWMODEL=null,MODELGEO=null,BVH=null,HF=null,MODELFILE=null,MODELMSG='';
const UNIT_M={m:1,cm:.01,mm:.001,in:.0254,ft:.3048};
function modelDefaults(){return {name:'',ext:'',units:'m',up:'auto',rot:0,scale:1,gain:.6,twoSided:true,ground:false,floorH:2,cut:1};}
/* collect world-space triangles grouped by SketchUp group / component / material name */
function rebuildModel(){
  MODELGEO=null;BVH=null;HF=null;if(!RAWMODEL)return;const M=S.model;
  const root=new THREE.Group();const inner=RAWMODEL.clone(true);root.add(inner);
  const ext=M.ext;let up=M.up;if(up==='auto')up=(ext==='stl')?'z':'y';
  const u=ext==='dae'?1:(UNIT_M[M.units]||1);const sc=u*(+M.scale||1);
  inner.scale.multiplyScalar(sc);if(up==='z')root.rotation.x=-PI/2;
  const outer=new THREE.Group();outer.add(root);outer.rotation.y=(+M.rot||0)*D2R;outer.updateMatrixWorld(true);
  const groups={};const order=[];const tmp=V(),tmp2=V(),tmp3=V();
  outer.traverse(o=>{if(!o.isMesh||!o.geometry||!o.geometry.attributes.position)return;
    let nm=(o.name||'')||(o.parent&&o.parent.name)||'';const mat=Array.isArray(o.material)?o.material[0]:o.material;if(!nm&&mat&&mat.name)nm=mat.name;nm=nm.replace(/[_-]+/g,' ').trim()||'Model surface';
    if(!groups[nm]){groups[nm]=[];order.push(nm);}
    const g=o.geometry,pos=g.attributes.position,idx=g.index;const mw=o.matrixWorld;const arr=groups[nm];
    const n=idx?idx.count:pos.count;
    for(let i=0;i+2<n;i+=3){const ia=idx?idx.getX(i):i,ib=idx?idx.getX(i+1):i+1,ic=idx?idx.getX(i+2):i+2;
      tmp.fromBufferAttribute(pos,ia).applyMatrix4(mw);tmp2.fromBufferAttribute(pos,ib).applyMatrix4(mw);tmp3.fromBufferAttribute(pos,ic).applyMatrix4(mw);
      arr.push(tmp.x,tmp.y,tmp.z,tmp2.x,tmp2.y,tmp2.z,tmp3.x,tmp3.y,tmp3.z);}});
  // merge into at most 40 named groups (largest first), rest pooled
  let names=order.filter(n=>groups[n].length);names.sort((a,b)=>groups[b].length-groups[a].length);
  if(names.length>40){const rest=[];names.slice(39).forEach(n=>rest.push(...groups[n]));names=names.slice(0,39);groups['Other model surfaces']=rest;names.push('Other model surfaces');}
  let total=0;names.forEach(n=>total+=groups[n].length/9);if(!total){MODELMSG='The file loaded but contained no faces.';return;}
  const tris=new Float32Array(total*9),tg=new Int32Array(total);let k=0;
  const mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];
  names.forEach((n,gi)=>{const a=groups[n];for(let i=0;i<a.length;i+=9){tris.set(a.slice(i,i+9),k*9);tg[k]=gi;k++;}for(let i=0;i<a.length;i+=3){for(let c=0;c<3;c++){mn[c]=Math.min(mn[c],a[i+c]);mx[c]=Math.max(mx[c],a[i+c]);}}});
  for(let i=0;i<tris.length;i+=3){tris[i]-=mn[0];tris[i+1]-=mn[1];tris[i+2]-=mn[2];}
  MODELGEO={tris,tg,names,mn,size:[mx[0]-mn[0],mx[1]-mn[1],mx[2]-mn[2]],count:total};
  BVH=buildBVH(tris,tg);buildHF();
  MODELMSG='';
}
function buildBVH(tris,tg){
  const n=tris.length/9;const idx=new Int32Array(n);const cen=new Float32Array(n*3);const bb=new Float32Array(n*6);
  for(let i=0;i<n;i++){idx[i]=i;let a=1e9,b=1e9,c=1e9,d=-1e9,e=-1e9,f=-1e9;for(let v=0;v<3;v++){const x=tris[i*9+v*3],y=tris[i*9+v*3+1],z=tris[i*9+v*3+2];a=Math.min(a,x);b=Math.min(b,y);c=Math.min(c,z);d=Math.max(d,x);e=Math.max(e,y);f=Math.max(f,z);}
    bb.set([a,b,c,d,e,f],i*6);cen[i*3]=(a+d)/2;cen[i*3+1]=(b+e)/2;cen[i*3+2]=(c+f)/2;}
  const nodes=[];
  function build(s,e){const ni=nodes.length;const nd={b:[1e9,1e9,1e9,-1e9,-1e9,-1e9],s,e,l:-1,r:-1};nodes.push(nd);
    for(let i=s;i<e;i++){const t=idx[i]*6;for(let c=0;c<3;c++){nd.b[c]=Math.min(nd.b[c],bb[t+c]);nd.b[c+3]=Math.max(nd.b[c+3],bb[t+c+3]);}}
    if(e-s<=6)return ni;
    let ax=0,ext=-1;for(let c=0;c<3;c++){const w=nd.b[c+3]-nd.b[c];if(w>ext){ext=w;ax=c;}}
    const sub=Array.from(idx.subarray(s,e));sub.sort((p,q)=>cen[p*3+ax]-cen[q*3+ax]);idx.set(sub,s);
    const m=(s+e)>>1;nd.l=build(s,m);nd.r=build(m,e);return ni;}
  build(0,n);
  const N=nodes.length,B=new Float32Array(N*6),L=new Int32Array(N),R=new Int32Array(N),Sx=new Int32Array(N),E=new Int32Array(N);
  nodes.forEach((d,i)=>{B.set(d.b,i*6);L[i]=d.l;R[i]=d.r;Sx[i]=d.s;E[i]=d.e;});
  return {tris,tg,idx,B,L,R,S:Sx,E,stack:new Int32Array(128)};
}
/* segment/ray vs BVH. any=true: return true on first hit with t in (t0,t1). Otherwise nearest {t,tri}. d need not be normalised. */
function bvhTrace(ox,oy,oz,dx,dy,dz,t0,t1,any){
  const b=BVH;if(!b)return any?false:null;const T=b.tris;const ix=1/dx,iy=1/dy,iz=1/dz;const st=b.stack;let sp=0;st[sp++]=0;let best=t1,bi=-1;
  while(sp){const ni=st[--sp];const o=ni*6;
    let ta=(b.B[o]-ox)*ix,tb=(b.B[o+3]-ox)*ix;let tmin=Math.min(ta,tb),tmax=Math.max(ta,tb);
    ta=(b.B[o+1]-oy)*iy;tb=(b.B[o+4]-oy)*iy;tmin=Math.max(tmin,Math.min(ta,tb));tmax=Math.min(tmax,Math.max(ta,tb));
    ta=(b.B[o+2]-oz)*iz;tb=(b.B[o+5]-oz)*iz;tmin=Math.max(tmin,Math.min(ta,tb));tmax=Math.min(tmax,Math.max(ta,tb));
    if(tmax<Math.max(tmin,t0)||tmin>best)continue;
    if(b.L[ni]<0){for(let i=b.S[ni];i<b.E[ni];i++){const tr=b.idx[i]*9;
        const ax=T[tr],ay=T[tr+1],az=T[tr+2];const e1x=T[tr+3]-ax,e1y=T[tr+4]-ay,e1z=T[tr+5]-az,e2x=T[tr+6]-ax,e2y=T[tr+7]-ay,e2z=T[tr+8]-az;
        const px=dy*e2z-dz*e2y,py=dz*e2x-dx*e2z,pz=dx*e2y-dy*e2x;const det=e1x*px+e1y*py+e1z*pz;if(det>-1e-12&&det<1e-12)continue;const inv=1/det;
        const sx=ox-ax,sy=oy-ay,sz=oz-az;const u=(sx*px+sy*py+sz*pz)*inv;if(u<0||u>1)continue;
        const qx=sy*e1z-sz*e1y,qy=sz*e1x-sx*e1z,qz=sx*e1y-sy*e1x;const v=(dx*qx+dy*qy+dz*qz)*inv;if(v<0||u+v>1)continue;
        const t=(e2x*qx+e2y*qy+e2z*qz)*inv;if(t>t0&&t<best){if(any)return true;best=t;bi=b.idx[i];}}}
    else{st[sp++]=b.L[ni];st[sp++]=b.R[ni];}}
  return any?false:(bi>=0?{t:best,tri:bi}:null);
}
function bvhRay(o,d,maxT){const h=bvhTrace(o.x,o.y,o.z,d.x,d.y,d.z,1e-4,maxT,false);if(!h)return null;const T=BVH.tris,i=h.tri*9;
  const a=V(T[i],T[i+1],T[i+2]),n=V(T[i+3]-T[i],T[i+4]-T[i+1],T[i+5]-T[i+2]).cross(V(T[i+6]-T[i],T[i+7]-T[i+1],T[i+8]-T[i+2])).normalize();
  return {point:o.clone().addScaledVector(d,h.t),distance:h.t,n,key:'md:'+BVH.tg[h.tri]};}
/* floor height-field: objects stand on the highest model surface below the floor search height */
function buildHF(){if(!MODELGEO)return;const [W,,L]=MODELGEO.size;const res=Math.max(.2,Math.max(W,L)/260);const nx=Math.ceil(W/res)+1,nz=Math.ceil(L/res)+1;const data=new Float32Array(nx*nz);
  const top=+S.model.floorH||2;
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const h=bvhTrace(i*res,top,j*res,0,-1,0,0,top+50,false);data[j*nx+i]=h?top-h.t:0;}
  HF={res,nx,nz,data};}
function modelGround(x,z){if(!HF)return 0;const i=clamp(Math.round(x/HF.res),0,HF.nx-1),j=clamp(Math.round(z/HF.res),0,HF.nz-1);if(x<-.01||z<-.01||i*HF.res>MODELGEO.size[0]+HF.res||j*HF.res>MODELGEO.size[2]+HF.res)return 0;return HF.data[j*HF.nx+i];}
/* sample mesh: subdivide to a target edge length, merge shared vertices, keep hard edges */
function makeMeshSurface(key,label,tris,gain,twoSided,target){
  const out=[];const L2=target*target;
  const sub=(a,b,c,dp)=>{const ab=(a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2,bc=(b[0]-c[0])**2+(b[1]-c[1])**2+(b[2]-c[2])**2,ca=(c[0]-a[0])**2+(c[1]-a[1])**2+(c[2]-a[2])**2;const m=Math.max(ab,bc,ca);
    if(m<=L2||dp>14){out.push(a,b,c);return;}const mid=(p,q)=>[(p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2];
    if(m===ab){const d=mid(a,b);sub(a,d,c,dp+1);sub(d,b,c,dp+1);}else if(m===bc){const d=mid(b,c);sub(a,b,d,dp+1);sub(a,d,c,dp+1);}else{const d=mid(c,a);sub(a,b,d,dp+1);sub(d,b,c,dp+1);}};
  for(let i=0;i<tris.length;i+=9)sub([tris[i],tris[i+1],tris[i+2]],[tris[i+3],tris[i+4],tris[i+5]],[tris[i+6],tris[i+7],tris[i+8]],0);
  const map=new Map();const P=[],Nn=[],ind=[];
  for(let i=0;i<out.length;i+=3){const a=out[i],b=out[i+1],c=out[i+2];const n=V(b[0]-a[0],b[1]-a[1],b[2]-a[2]).cross(V(c[0]-a[0],c[1]-a[1],c[2]-a[2]));if(n.lengthSq()<1e-14)continue;n.normalize();
    const nk=`${Math.round(n.x*3)},${Math.round(n.y*3)},${Math.round(n.z*3)}`;
    for(const p of [a,b,c]){const k=`${Math.round(p[0]*500)},${Math.round(p[1]*500)},${Math.round(p[2]*500)},${nk}`;let id=map.get(k);if(id===undefined){id=P.length/3;map.set(k,id);P.push(p[0],p[1],p[2]);Nn.push(n.x,n.y,n.z);}ind.push(id);}}
  const N=P.length/3;if(!N)return null;
  const geo=new THREE.BufferGeometry();const PA=new Float32Array(P),NA=new Float32Array(Nn);geo.setAttribute('position',new THREE.BufferAttribute(PA,3));const col=new Float32Array(N*3);geo.setAttribute('color',new THREE.BufferAttribute(col,3));geo.setIndex(ind);
  const cut=modelCutPlanes();
  const mesh=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,clippingPlanes:cut}));mesh.userData.surfKey=key;G.surf.add(mesh);
  const edges=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array(tris),3)),25),new THREE.LineBasicMaterial({color:TC['--edge'],transparent:true,opacity:.55,clippingPlanes:cut}));edges.userData.model=edges.userData.vedge=true;G.aux.add(edges);
  return {key,kind:'model',isModel:true,label,owner:key,rear:twoSided,nu:0,nv:0,N,P:PA,N3:NA,col,mesh,gain,ref:null,E:new Float32Array(N),cnt:new Uint8Array(N),src:new Int8Array(N),sh:new Uint8Array(N)};
}
function modelCutPlanes(){if(!MODELGEO||(+S.model.cut)>=.999)return [];return [new THREE.Plane(V(0,-1,0),MODELGEO.size[1]*(+S.model.cut)+.001)];}
function buildModelSurfaces(q){
  if(!MODELGEO)return;const M=S.model;let area=0;const T=MODELGEO.tris;
  for(let i=0;i<T.length;i+=9){area+=V(T[i+3]-T[i],T[i+4]-T[i+1],T[i+5]-T[i+2]).cross(V(T[i+6]-T[i],T[i+7]-T[i+1],T[i+8]-T[i+2])).length()/2;}
  const cap=q<1?25000:70000;let target=q<1?.6:.32;const est=area/(target*target*.43)+MODELGEO.count*1.5;if(est>cap)target*=Math.sqrt(est/cap);
  MODELGEO.target=target;
  MODELGEO.names.forEach((nm,gi)=>{const parts=[];for(let i=0;i<MODELGEO.count;i++)if(MODELGEO.tg[i]===gi)for(let c=0;c<9;c++)parts.push(T[i*9+c]);
    const sf=makeMeshSurface('md:'+gi,nm,parts,M.gain,M.twoSided,target);if(sf)surfaces.push(sf);});
  if(M.ground){const [W,,L]=MODELGEO.size;const pad=10;const n=(a)=>clamp(Math.round(a/1.2),8,90);
    surfaces.push(makeSurface('ground','room','Ground',n(W+2*pad),n(L+2*pad),(u,v)=>({p:V(-pad+u*(W+2*pad),-.005,-pad+v*(L+2*pad)),n:V(0,1,0)}),S.site.gain,null,null,null));}
}
/* ---- reading files ---- */
async function parseModelFile(name,ext,data){
  const mgr=new THREE.LoadingManager();mgr.setURLModifier(()=>'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=');
  if(ext==='dae'){if(!THREE.ColladaLoader)throw new Error('The COLLADA reader did not load. Check your connection and reload the page.');const txt=typeof data==='string'?data:new TextDecoder().decode(data);const c=new THREE.ColladaLoader(mgr).parse(txt,'');if(!c||!c.scene)throw new Error('This .dae file could not be read.');return c.scene;}
  if(ext==='obj'){if(!THREE.OBJLoader)throw new Error('The OBJ reader did not load.');const txt=typeof data==='string'?data:new TextDecoder().decode(data);return new THREE.OBJLoader(mgr).parse(txt);}
  if(ext==='stl'){if(!THREE.STLLoader)throw new Error('The STL reader did not load.');const g=new THREE.STLLoader(mgr).parse(data);const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial());m.name=name.replace(/\.[^.]+$/,'');const gr=new THREE.Group();gr.add(m);return gr;}
  if(ext==='glb'||ext==='gltf'){if(!THREE.GLTFLoader)throw new Error('The glTF reader did not load.');return await new Promise((res,rej)=>new THREE.GLTFLoader(mgr).parse(data,'',g=>res(g.scene),e=>rej(new Error('This glTF file could not be read. Use a self-contained .glb.'))));}
  throw new Error('Unsupported file type .'+ext);
}
async function importModelFile(file){
  const name=file.name;const ext=(name.split('.').pop()||'').toLowerCase();
  if(ext==='skp'){openModal('SketchUp file needs exporting',b=>{b.append(el('p','note','SketchUp’s .skp format is closed and can’t be read in a web browser. Export the model from SketchUp, then import that file here:'),
    el('ul','msgs','<li><b>SketchUp Pro / Studio (desktop):</b> File → Export → 3D Model… → COLLADA File (*.dae). OBJ also works.</li><li><b>SketchUp for Web:</b> the Download / Export menu offers .dae or .stl depending on your plan; STL keeps geometry only.</li><li>Export only what you need (hide furniture and entourage) to keep the model light. Groups and components keep their names as surface labels.</li>'));});return;}
  if(!['dae','obj','stl','glb','gltf'].includes(ext)){toast('Choose a .dae, .obj, .stl or .glb file exported from SketchUp.');return;}
  const data=await file.arrayBuffer();
  await loadModelData(name,ext,data,true);
}
async function loadModelData(name,ext,data,fresh){
  MODELMSG='Reading '+name+'…';updateReadouts();
  try{RAWMODEL=await parseModelFile(name,ext,data);}catch(e){RAWMODEL=null;MODELMSG=e.message||String(e);toast(MODELMSG);render();return;}
  if(fresh){const keep=S.model||modelDefaults();S.model={...modelDefaults(),gain:keep.gain,ground:keep.ground,name,ext};
    if(ext==='obj'){const head=new TextDecoder().decode(data.slice(0,600));S.model.units=/sketchup/i.test(head)?'in':'m';}
    if(ext==='stl')S.model.units='in';
    S.mode='model';idbPut({name,ext,data}).catch(()=>{});}
  MODELFILE={name,ext};rebuildModel();
  if(fresh&&MODELGEO&&MODELGEO.size[0]>2&&MODELGEO.size[2]>2){const [W,,L]=MODELGEO.size;let moved=0;const fit=o=>{const x=clamp(o.x,.3,W-.3),z=clamp(o.z,.3,L-.3);if(x!==o.x||z!==o.z){o.x=+x.toFixed(3);o.z=+z.toFixed(3);moved++;}};
    [...S.projectors,...S.screens,...S.people,...(S.risers||[])].forEach(fit);if(moved)setTimeout(()=>toast(`Moved ${moved} item${moved>1?'s':''} inside the model's footprint.`),900);}
  if(fresh&&MODELGEO){const big=Math.max(...MODELGEO.size);if(ext!=='dae'&&ext!=='glb'&&ext!=='gltf'&&(big>500||big<1))toast(`Model is ${big.toFixed(1)} m across. If that looks wrong, change the import units.`);}
  changed('surf');render();if(fresh)setTimeout(()=>setCam('orbit'),50);
}
/* keep the source file in this browser so the plan reopens with its model */
function idb(){return new Promise((res,rej)=>{try{const r=indexedDB.open('throwline',1);r.onupgradeneeded=()=>r.result.createObjectStore('files');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);}catch(e){rej(e);}});}
async function idbPut(v,key='model'){const db=await idb();return new Promise((res,rej)=>{const t=db.transaction('files','readwrite');t.objectStore('files').put(v,key);t.oncomplete=()=>res();t.onerror=()=>rej(t.error);});}
async function idbGet(key='model'){const db=await idb();return new Promise((res,rej)=>{const t=db.transaction('files','readonly');const r=t.objectStore('files').get(key);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});}
async function idbDel(key){const db=await idb();return new Promise((res,rej)=>{const t=db.transaction('files','readwrite');t.objectStore('files').delete(key);t.oncomplete=()=>res();t.onerror=()=>rej(t.error);});}
function renderModel(){
  const M=S.model;
  const a=sec('Imported model (SketchUp)');
  const fi=el('input');fi.type='file';fi.id='f-model-file';fi.accept='.dae,.obj,.stl,.glb,.gltf,.skp';fi.addEventListener('change',()=>{const f=fi.files[0];if(f)importModelFile(f);});
  const fl=el('label','fld');fl.append(el('span','','Import a model file'),fi);a.append(fl);
  const info=el('dl','readout');info.dataset.ro='modelinfo';a.append(info);
  a.append(el('p','note','From SketchUp: File → Export → 3D Model → COLLADA (.dae) is best: it keeps units, orientation and group names. OBJ, STL and .glb also work. The native .skp format can’t be read in a browser. The model file stays in this browser; on another device, import it again.'));
  panel.append(a);
  const b=sec('Import settings');const g=el('div','grid2');
  g.append(fld('File units',sel(M,'units',[['in','Inches'],['ft','Feet'],['mm','Millimetres'],['cm','Centimetres'],['m','Metres']],{id:'f-model-units',on:'model'})),fld('Up axis',sel(M,'up',[['auto','Auto'],['y','Y is up'],['z','Z is up (SketchUp native)']],{id:'f-model-up',on:'model'})));
  g.append(fld('Rotate model °',sel(M,'rot',[['0','0°'],['90','90°'],['180','180°'],['270','270°']],{id:'f-model-rot',on:'model'})),fld('Extra scale ×',num(M,'scale',{kind:'n',step:.01,min:.001,max:1000,id:'f-model-scale',on:'model'})));
  b.append(g);b.append(el('p','note','COLLADA files carry their own units, so “File units” only applies to OBJ, STL and glTF. Rotate so the main projection wall faces +Z if you want the wall buttons on the Screens tab to line up.'));panel.append(b);
  const c=sec('Surfaces & floors');const g2=el('div','grid2');
  g2.append(fld('Model surface gain',num(M,'gain',{kind:'n',step:.05,min:0,max:2,id:'f-model-gain',on:'surf'})),fld('Floor search height',num(M,'floorH',{min:.2,max:500,id:'f-model-floorh',on:'model'})));
  const cut=el('input');cut.type='range';cut.min=.05;cut.max=1;cut.step=.01;cut.id='f-model-cut';cut.value=M.cut;cut.addEventListener('input',()=>{M.cut=+cut.value;const cp=modelCutPlanes();surfaces.forEach(s=>{if(s.isModel)s.mesh.userData.mat0.clippingPlanes=cp;});G.aux.children.forEach(o=>{if(o.userData.model)o.material.clippingPlanes=cp;});applyLook();save();});
  g2.append(fld('Section cut (hide above)',cut,{wide:true,ro:'cutro'}));
  c.append(g2);
  c.append(chk(M,'twoSided','Faces receive light on both sides',{on:'surf'}),chk(M,'ground','Add a ground plane around the model',{on:'surf'}));
  c.append(el('p','note','People, projectors, screens and risers stand on the highest model surface below the floor search height. Raise it to put them on a mezzanine or balcony; lower it if they land on a table. The section cut only hides geometry in the view so you can see inside; it still blocks and receives light.'));
  panel.append(c);
}

let thOcc=[];
/* Theatre shell: stage + fly tower, proscenium wall with opening, apron, raked house, optional balcony. X centred on cx, Z = 0 is the upstage wall. */
function buildTheatre(rs){
  const g=thG(),t=g.t,cx=g.cx,hw=t.houseW/2,sw=t.stageW/2,pw=g.pw/2,aw=g.aw/2,Hs=t.stageH;thOcc=[];
  const n=(a)=>clamp(Math.round(a/rs),4,90);
  const rect=(key,lab,kind,o,a,b,nrm,gain,occ)=>{const la=a.length(),lb=b.length();if(la<.02||lb<.02)return;
    surfaces.push(makeSurface('th:'+key,kind,lab,n(la),n(lb),(u,v)=>({p:o.clone().addScaledVector(a,u).addScaledVector(b,v),n:nrm}),gain,null,'th:'+key,null));
    if(occ)thOcc.push({key:'th:'+key,o,a,b});};
  const zP=g.zP,zA=g.zA,L=g.L,fly=Math.max(t.flyH,Hs+t.proH+.5),hh=Math.max(t.houseH,Hs+t.proH+.3);
  rect('stage','Stage floor','stage',V(cx-sw,Hs,0),V(t.stageW,0,0),V(0,0,zP),V(0,1,0),t.stageGain,true);
  if(t.apron>0){rect('apron','Apron','stage',V(cx-aw,Hs,zP),V(g.aw,0,0),V(0,0,t.apron),V(0,1,0),t.stageGain,true);
    rect('apronF','Apron front','stage',V(cx-aw,0,zA),V(g.aw,0,0),V(0,Hs,0),V(0,0,1),t.stageGain,true);
    rect('pit','House floor by apron','room',V(cx-hw,0,zP),V(t.houseW,0,0),V(0,0,t.apron),V(0,1,0),t.wallGain,false);}
  else rect('stageF','Stage front','stage',V(cx-pw,0,zP),V(g.pw,0,0),V(0,Hs,0),V(0,0,1),t.stageGain,true);
  rect('cyc','Upstage wall / cyc','room',V(cx-sw,Hs,0),V(t.stageW,0,0),V(0,fly-Hs,0),V(0,0,1),t.cycGain,false);
  rect('sl','Stage left wall','room',V(cx-sw,Hs,0),V(0,0,zP),V(0,fly-Hs,0),V(1,0,0),t.wallGain,false);
  rect('sr','Stage right wall','room',V(cx+sw,Hs,zP),V(0,0,-zP),V(0,fly-Hs,0),V(-1,0,0),t.wallGain,false);
  rect('flyc','Fly tower ceiling','room',V(cx-sw,fly,0),V(t.stageW,0,0),V(0,0,zP),V(0,-1,0),t.wallGain,false);
  rect('proL','Proscenium wall (left)','room',V(cx-hw,0,zP),V(hw-pw,0,0),V(0,hh,0),V(0,0,1),t.wallGain,true);
  rect('proR','Proscenium wall (right)','room',V(cx+pw,0,zP),V(hw-pw,0,0),V(0,hh,0),V(0,0,1),t.wallGain,true);
  rect('proH','Proscenium header','room',V(cx-pw,Hs+t.proH,zP),V(g.pw,0,0),V(0,hh-Hs-t.proH,0),V(0,0,1),t.wallGain,true);
  rect('hf','House floor (raked)','room',V(cx-hw,0,zA),V(t.houseW,0,0),V(0,g.rake*t.houseL,t.houseL),V(0,1,-g.rake).normalize(),t.wallGain,false);
  const top=hh+g.rake*t.houseL*0;
  rect('hl','House left wall','room',V(cx-hw,0,zP),V(0,0,L-zP),V(0,hh,0),V(1,0,0),t.wallGain,false);
  rect('hr','House right wall','room',V(cx+hw,0,L),V(0,0,zP-L),V(0,hh,0),V(-1,0,0),t.wallGain,false);
  rect('hb','House back wall','room',V(cx+hw,0,L),V(-t.houseW,0,0),V(0,hh,0),V(0,0,-1),t.wallGain,false);
  rect('hc','House ceiling','room',V(cx-hw,hh,zP),V(t.houseW,0,0),V(0,0,L-zP),V(0,-1,0),t.wallGain,false);
  if(t.bal){const zB=g.zB,bh=t.balH;
    rect('balU','Balcony underside','room',V(cx-hw,bh-.4,zB),V(t.houseW,0,0),V(0,0,t.balD),V(0,-1,0),t.wallGain,true);
    rect('balT','Balcony floor','room',V(cx-hw,bh,zB),V(t.houseW,0,0),V(0,0,t.balD),V(0,1,0),t.wallGain,true);
    rect('balF','Balcony front (fascia)','room',V(cx+hw,bh-.4,zB),V(-t.houseW,0,0),V(0,1.45,0),V(0,0,-1),t.wallGain,true);}
  // outlines
  const pts=[];const seg=(a,b)=>pts.push(a.x,a.y,a.z,b.x,b.y,b.z);
  const po=[V(cx-pw,Hs,zP+.01),V(cx+pw,Hs,zP+.01),V(cx+pw,Hs+t.proH,zP+.01),V(cx-pw,Hs+t.proH,zP+.01)];po.forEach((p,i)=>seg(p,po[(i+1)%4]));
  seg(V(cx-aw,Hs+.01,zA),V(cx+aw,Hs+.01,zA));seg(V(cx-sw,Hs+.01,0),V(cx-sw,Hs+.01,zP));seg(V(cx+sw,Hs+.01,0),V(cx+sw,Hs+.01,zP));
  [[cx-hw,0],[cx+hw,0]].forEach(([x])=>{seg(V(x,0,zP),V(x,0,L));seg(V(x,hh,zP),V(x,hh,L));});seg(V(cx-hw,hh,L),V(cx+hw,hh,L));seg(V(cx-hw,0,L),V(cx+hw,0,L));
  seg(V(cx-sw,fly,0),V(cx+sw,fly,0));seg(V(cx-sw,fly,zP),V(cx+sw,fly,zP));seg(V(cx-sw,fly,0),V(cx-sw,fly,zP));seg(V(cx+sw,fly,0),V(cx+sw,fly,zP));
  if(t.bal){seg(V(cx-hw,t.balH+1.05,g.zB),V(cx+hw,t.balH+1.05,g.zB));seg(V(cx-hw,t.balH-.4,g.zB),V(cx+hw,t.balH-.4,g.zB));}
  G.aux.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(pts,3)),new THREE.LineBasicMaterial({color:TC['--edge']})));
  // seating block outline on the rake
  const z0=zA+t.seatFront,z1=Math.min(z0+t.seatD,t.bal?L:L),x0=cx-t.seatW/2,x1=cx+t.seatW/2,y=z=>(z-zA)*g.rake+.02;
  const sp=[V(x0,y(z0),z0),V(x1,y(z0),z0),V(x1,y(z1),z1),V(x0,y(z1),z1)];const sq=[];sp.forEach((p,i)=>{const q=sp[(i+1)%4];sq.push(p,q);});
  const sl=new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(sq),new THREE.LineDashedMaterial({color:TC['--accent'],dashSize:.4,gapSize:.25}));sl.computeLineDistances();G.aux.add(sl);
}
function buildOccluders(){
  quads=[];
  if(S.mode==='theatre')for(const q of thOcc){const nn=q.a.clone().cross(q.b);quads.push({owner:q.key,ox:q.o.x,oy:q.o.y,oz:q.o.z,ax:q.a.x,ay:q.a.y,az:q.a.z,bx:q.b.x,by:q.b.y,bz:q.b.z,nx:nn.x,ny:nn.y,nz:nn.z,aa:q.a.lengthSq(),bb:q.b.lengthSq()});}
  for(const s of S.screens){const M=screenMatrix(s);const K=segsOf(arcOf(s)),J=segsOf(arcVOf(s));
    for(let k=0;k<K;k++)for(let j=0;j<J;j++){const o=screenWorld(s,k/K,j/J,M).p,p1=screenWorld(s,(k+1)/K,j/J,M).p,p2=screenWorld(s,k/K,(j+1)/J,M).p;const a=p1.clone().sub(o),b=p2.clone().sub(o),n=a.clone().cross(b);
      quads.push({owner:'scr:'+s.id,ox:o.x,oy:o.y,oz:o.z,ax:a.x,ay:a.y,az:a.z,bx:b.x,by:b.y,bz:b.z,nx:n.x,ny:n.y,nz:n.z,aa:a.lengthSq(),bb:b.lengthSq()});}}
  for(const r of (S.risers||[])){const M=riserMatrix(r);for(const f of riserFaces(r)){const fn=f[4];const o=V(...fn(0,0)).applyMatrix4(M),p1=V(...fn(1,0)).applyMatrix4(M),p2=V(...fn(0,1)).applyMatrix4(M);const a=p1.clone().sub(o),b=p2.clone().sub(o),n=a.clone().cross(b);
    quads.push({owner:'rs:'+r.id,ox:o.x,oy:o.y,oz:o.z,ax:a.x,ay:a.y,az:a.z,bx:b.x,by:b.y,bz:b.z,nx:n.x,ny:n.y,nz:n.z,aa:a.lengthSq(),bb:b.lengthSq()});}}
}

/* ---------- objects (projectors, people) ---------- */
function buildObjects(){
  disposeGroup(G.objs);pickables=pickables.filter(m=>m.userData.surfKey);buildGuides();
  for(const p of S.projectors){
    const g=new THREE.Group();
    const [bw,bh,bd]=projBody(p);
    const body=new THREE.Mesh(new THREE.BoxGeometry(bw,bh,bd),new THREE.MeshLambertMaterial({color:new THREE.Color(p.color),transparent:!p.on,opacity:p.on?1:.35}));
    body.position.set(0,0,bd/2);g.add(body);
    const lensM=new THREE.Mesh(new THREE.CylinderGeometry(bh*.33,bh*.38,.12,20),new THREE.MeshLambertMaterial({color:0x222222}));lensM.rotation.x=PI/2;lensM.position.set(0,0,-.05);g.add(lensM);
    const L=lensPos(p);g.position.copy(L);g.rotation.set(p.pitch*D2R,p.yaw*D2R,p.roll*D2R,'YXZ');
    body.userData.pick={kind:'proj',id:p.id};pickables.push(body);
    // stand / drop line to ground
    const gy=groundY(p.x,p.z);const lg=new THREE.BufferGeometry().setFromPoints([V(p.x,gy,p.z),V(p.x,L.y,p.z)]);
    G.objs.add(new THREE.Line(lg,new THREE.LineDashedMaterial({color:TC['--edge'],dashSize:.15,gapSize:.1})).computeLineDistances());
    G.objs.add(g);
    if(S.sel&&S.sel.id===p.id){g.updateMatrixWorld(true);G.objs.add(new THREE.BoxHelper(body,TC['--accent']));}
  }
  const ss=S.sel&&S.sel.kind==='scr'&&S.screens.find(s=>s.id===S.sel.id);
  if(ss){const M=screenMatrix(ss);const pts=[];const K=arcOf(ss)?64:1,J=arcVOf(ss)?64:1;
    for(let k=0;k<=K;k++)pts.push(screenWorld(ss,k/K,0,M).p);for(let j=1;j<=J;j++)pts.push(screenWorld(ss,1,j/J,M).p);
    for(let k=K-1;k>=0;k--)pts.push(screenWorld(ss,k/K,1,M).p);for(let j=J-1;j>=0;j--)pts.push(screenWorld(ss,0,j/J,M).p);
    const n=screenWorld(ss,.5,.5,M).n.multiplyScalar(.03);pts.forEach(p=>p.add(n));
    G.objs.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:TC['--accent']})));}
  const sr=S.sel&&S.sel.kind==='rsr'&&(S.risers||[]).find(r=>r.id===S.sel.id);
  if(sr){const bx=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(sr.w+.02,sr.h+.02,sr.d+.02)),new THREE.LineBasicMaterial({color:TC['--accent']}));
    bx.applyMatrix4(new THREE.Matrix4().makeTranslation(0,sr.h/2,0));bx.applyMatrix4(riserMatrix(sr));G.objs.add(bx);}
  for(const h of S.people){
    const t=PT[h.type]||PT.standing;const H=personH(h);const r=t.r;const g=new THREE.Group();
    const selP=S.sel&&S.sel.id===h.id;
    const mat=new THREE.MeshLambertMaterial({color:selP?TC['--accent']:TC['--person']});
    const pmat=new THREE.MeshLambertMaterial({color:TC['--prop']});const smat=new THREE.MeshLambertMaterial({color:TC['--edge']});
    const headR=Math.min(.11,H*.08);
    /* shoulders wider than chest, and a nose, so you can see which way someone faces (display only: shadow checks use round capsules) */
    const body=new THREE.Mesh(new THREE.CylinderGeometry(r*.75,r*.9,H-headR*2.2,14),mat);body.position.y=(H-headR*2.2)/2;body.scale.z=.7;g.add(body);
    const head=new THREE.Mesh(new THREE.SphereGeometry(headR,14,10),mat);head.position.y=H-headR;g.add(head);
    const nose=new THREE.Mesh(new THREE.ConeGeometry(headR*.5,headR*1.3,8),smat);nose.rotation.x=PI/2;nose.position.set(0,H-headR*1.05,headR*1.35);g.add(nose);
    if(t.seat==='chair'){const c=new THREE.Mesh(new THREE.BoxGeometry(.45,.45,.45),smat);c.position.set(0,.225,-.12);g.add(c);}
    if(t.seat==='stool'){const c=new THREE.Mesh(new THREE.CylinderGeometry(.18,.18,.5,14),smat);c.position.set(0,.25,-.1);g.add(c);}
    if(t.seat==='wheel'){const w=new THREE.Mesh(new THREE.TorusGeometry(.3,.03,8,24),smat);w.rotation.y=PI/2;w.position.set(r*.9,.3,0);g.add(w);const w2=w.clone();w2.position.x=-r*.9;g.add(w2);}
    if(h.type==='arms'){const a=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,.7,8),mat);a.position.set(.18,H-.35,0);g.add(a);const a2=a.clone();a2.position.x=-.18;g.add(a2);}
    (t.props||[]).forEach(pr=>{const a=V(pr[0],pr[1],pr[2]),b=V(pr[3],pr[4],pr[5]);const len=Math.max(.01,a.distanceTo(b));const thin=pr[6]<.06&&Math.abs(pr[1]-pr[4])<.01;
      const m=thin?new THREE.Mesh(new THREE.CylinderGeometry(len/2,len/2,.015,24),pmat):new THREE.Mesh(new THREE.CylinderGeometry(pr[6],pr[6],len,16),pr[6]<.05?smat:pmat);
      m.position.copy(a.clone().add(b).multiplyScalar(.5));if(!thin)m.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize());g.add(m);});
    g.position.set(h.x,personBase(h),h.z);g.rotation.y=(h.yaw||0)*D2R;
    g.traverse(o=>{if(o.isMesh){o.userData.pick={kind:'ppl',id:h.id};pickables.push(o);}});
    G.objs.add(g);
  }
}
function personH(h){const t=PT[h.type]||PT.standing;return h.hh?h.hh:t.h;}

/* ============================== LIGHT COMPUTATION ============================== */
let PJ=[],stats={scr:{},proj:{},warn:[]};
function prep(){
  return S.projectors.map((p,k)=>{
    const m=modelOf(p),lens=lensOf(p),[a,b]=lensRange(p);const tr=a+(b-a)*clamp(p.zoom,0,1);
    const asp=m.rw/m.rh,W1=1/tr,H1=W1/asp;const ca=p.content==='native'?asp:(aspectVal(p.content)||asp);
    let Wc,Hc;if(ca>=asp){Wc=W1;Hc=W1/ca;}else{Hc=H1;Wc=H1*ca;}
    const cx=p.shiftH/100*W1,cy=p.shiftV/100*H1;const L=lensPos(p);const B=projBasis(p);
    const lm=m.lm*(lens.lm||1)*p.out/100*S.derate/100;const un=S.uniformity/100;
    return {p,k,m,lens,a,b,tr,asp,W1,H1,Wc,Hc,cx,cy,L,...B,lm,lmContent:lm*(Wc*Hc)/(W1*H1),sigma:lm/(W1*H1),un,vn:1/(1-(1-un)/3),on:p.on!==false};
  });
}
function blockedByQuads(Lx,Ly,Lz,dx,dy,dz,owner){
  for(let i=0;i<quads.length;i++){const q=quads[i];if(q.owner===owner)continue;
    const den=q.nx*dx+q.ny*dy+q.nz*dz;if(den>-1e-12&&den<1e-12)continue;
    const t=(q.nx*(q.ox-Lx)+q.ny*(q.oy-Ly)+q.nz*(q.oz-Lz))/den;if(t<=1e-4||t>=0.999)continue;
    const wx=Lx+t*dx-q.ox,wy=Ly+t*dy-q.oy,wz=Lz+t*dz-q.oz;
    const u=(wx*q.ax+wy*q.ay+wz*q.az)/q.aa;if(u<0||u>1)continue;
    const v=(wx*q.bx+wy*q.by+wz*q.bz)/q.bb;if(v<0||v>1)continue;return true;}
  return false;
}
let CAPS=[];
/* every person (and their instrument) becomes a list of capsules in world space; CAPS[i] = {i, parts:[...]} */
function buildCaps(){CAPS=S.people.map((h,i)=>{const t=PT[h.type]||PT.standing;const H=personH(h),r=t.r,g=personBase(h);const yw=(h.yaw||0)*D2R,c=Math.cos(yw),s=Math.sin(yw);
  const W=(lx,ly,lz)=>[h.x+lx*c+lz*s,g+ly,h.z-lx*s+lz*c];
  const parts=[[[h.x,g+r,h.z],[h.x,g+Math.max(H-r,r+.01),h.z],r]];
  (t.props||[]).forEach(p=>parts.push([W(p[0],p[1],p[2]),W(p[3],p[4],p[5]),p[6]]));
  let mnx=1e9,mny=1e9,mnz=1e9,mxx=-1e9,mxy=-1e9,mxz=-1e9;
  const P=parts.map(([a,b,rr])=>{mnx=Math.min(mnx,a[0]-rr,b[0]-rr);mxx=Math.max(mxx,a[0]+rr,b[0]+rr);mny=Math.min(mny,a[1]-rr,b[1]-rr);mxy=Math.max(mxy,a[1]+rr,b[1]+rr);mnz=Math.min(mnz,a[2]-rr,b[2]-rr);mxz=Math.max(mxz,a[2]+rr,b[2]+rr);
    const ex=b[0]-a[0],ey=b[1]-a[1],ez=b[2]-a[2];const e=Math.max(ex*ex+ey*ey+ez*ez,1e-6);return {ax:a[0],ay:a[1],az:a[2],ex,ey,ez,e,r2:rr*rr};});
  return {i,parts:P,box:[mnx,mny,mnz,mxx,mxy,mxz]};});}
function segSeg(Lx,Ly,Lz,dx,dy,dz,c){
  const rx=Lx-c.ax,ry=Ly-c.ay,rz=Lz-c.az;const a=dx*dx+dy*dy+dz*dz,e=c.e,f=c.ex*rx+c.ey*ry+c.ez*rz,cc=dx*rx+dy*ry+dz*rz,b=dx*c.ex+dy*c.ey+dz*c.ez;const den=a*e-b*b;
  let s=den>1e-12?clamp((b*f-cc*e)/den,0,1):0;let t=(b*s+f)/e;
  if(t<0){t=0;s=clamp(-cc/a,0,1);}else if(t>1){t=1;s=clamp((b-cc)/a,0,1);}
  if(s>0.995)return false; // touching the receiving point itself is not a shadow
  const px=Lx+dx*s-(c.ax+c.ex*t),py=Ly+dy*s-(c.ay+c.ey*t),pz=Lz+dz*s-(c.az+c.ez*t);return px*px+py*py+pz*pz<c.r2;
}
function segBox(Lx,Ly,Lz,dx,dy,dz,b){let t0=0,t1=1;const o=[Lx,Ly,Lz],d=[dx,dy,dz];for(let k=0;k<3;k++){if(Math.abs(d[k])<1e-12){if(o[k]<b[k]||o[k]>b[k+3])return false;}else{let ta=(b[k]-o[k])/d[k],tb=(b[k+3]-o[k])/d[k];if(ta>tb){const x=ta;ta=tb;tb=x;}t0=Math.max(t0,ta);t1=Math.min(t1,tb);if(t0>t1)return false;}}return true;}
function segCap(Lx,Ly,Lz,dx,dy,dz,c){if(!segBox(Lx,Ly,Lz,dx,dy,dz,c.box))return false;for(const p of c.parts)if(segSeg(Lx,Ly,Lz,dx,dy,dz,p))return true;return false;}
/* ---------- keystone correction: digital, so it reshapes the picture on the chip instead of moving the lens ---------- */
/* The picture is squeezed into a quad K on the chip so it lands as an upright rectangle on the flat surface under its centre. q.K holds
   K's corners (chip units, relative to the content centre, order (−,−) (+,−) (+,+) (−,+)) and q.H the homography K → content rectangle.
   Anything outside K is black. The correction is limited to what the projector's spec allows (m.ks: m = 'none' | '1D' | '2D' | 'warp',
   v / h = ± degrees or null when unpublished); 1D corrects only the vertical part. */
const KS_CORNERS=[[-1,-1],[1,-1],[1,1],[-1,1]];
function solveLin(A,b){const n=b.length,M=A.map((r,i)=>[...r,b[i]]);
  for(let c=0;c<n;c++){let p=c;for(let r=c+1;r<n;r++)if(Math.abs(M[r][c])>Math.abs(M[p][c]))p=r;if(Math.abs(M[p][c])<1e-12)return null;[M[c],M[p]]=[M[p],M[c]];
    for(let r=0;r<n;r++){if(r===c)continue;const f=M[r][c]/M[c][c];for(let k=c;k<=n;k++)M[r][k]-=f*M[c][k];}}
  return M.map((r,i)=>r[n]/r[i]);}
/* 3×3 homography (row-major, h33 = 1) taking four points src to dst */
function homog(src,dst){const A=[],b=[];for(let i=0;i<4;i++){const [x,y]=src[i],[u,v]=dst[i];A.push([x,y,1,0,0,0,-u*x,-u*y]);b.push(u);A.push([0,0,0,x,y,1,-v*x,-v*y]);b.push(v);}
  const h=solveLin(A,b);return h?[...h,1]:null;}
/* largest rectangle of aspect a, sides along the axes, inside a convex quad: a 3-variable LP (centre x, y and width w) solved at its vertices */
function rectInQuad(Q,a){let area=0;for(let i=0;i<4;i++){const p=Q[i],n=Q[(i+1)%4];area+=p[0]*n[1]-n[0]*p[1];}const sg=area>0?1:-1;
  const C=Q.map((p,i)=>{const n=Q[(i+1)%4],ex=n[0]-p[0],ey=n[1]-p[1],mx=-ey*sg,my=ex*sg;return [mx,my,-(Math.abs(mx)/2+Math.abs(my)/(2*a)),mx*p[0]+my*p[1]];});
  let best=null;for(let i=0;i<4;i++)for(let j=i+1;j<4;j++)for(let k=j+1;k<4;k++){const r=solveLin([C[i],C[j],C[k]].map(c=>c.slice(0,3)),[C[i][3],C[j][3],C[k][3]]);
    if(!r||!(r[2]>0))continue;if(C.every(c=>c[0]*r[0]+c[1]*r[1]+c[2]*r[2]>=c[3]-1e-7)&&(!best||r[2]>best[2]))best=r;}
  return best;}
/* the angles the projector meets a surface with normal n at: vertical (tilt) and horizontal (sideways), in degrees */
function ksAngles(q,n){const nf=Math.abs(n.dot(q.f));return {v:Math.atan2(Math.abs(n.dot(q.u)),nf)/D2R,h:Math.atan2(Math.abs(n.dot(q.r)),nf)/D2R};}
function ksSpec(m){return m.ks||null;}
function ksApply(q,meshes){q.ks=null;const p=q.p;
  const hit=castRay(q.L,q.f.clone().addScaledVector(q.r,q.cx).addScaledVector(q.u,q.cy).normalize(),meshes);if(!hit){q.ks={state:'nohit'};return;}
  const n=hit.n.clone();if(n.dot(q.f)>0)n.negate();const need=ksAngles(q,n),sf=surfaces.find(s=>s.key===hit.key),spec=ksSpec(q.m);
  const info=q.ks={need,spec,surf:sf?sf.label:'surface',on:!!p.ks,state:'off'};
  if(!p.ks)return;
  if(sf&&sf.kind==='screen'&&sf.ref&&sf.ref.type==='curved'){info.state='curved';return;}
  if(spec&&spec.m==='none'){info.state='none';return;}
  /* the surface as the correction sees it: 1D drops the sideways part, and published limits cap each angle */
  let nr=n.dot(q.r),nu=n.dot(q.u);const nf=n.dot(q.f),lim=(ang,max)=>max==null?ang:Math.min(ang,max);
  const vMax=spec?spec.v:null,hMax=spec?(spec.m==='1D'?0:spec.h):null;
  const av=lim(need.v,vMax),ah=lim(need.h,hMax);info.capped=av<need.v-.05||ah<need.h-.05;info.got={v:av,h:ah};
  nu=Math.sign(nu)*Math.abs(nf)*Math.tan(av*D2R);nr=Math.sign(nr)*Math.abs(nf)*Math.tan(ah*D2R);
  const ne=q.f.clone().multiplyScalar(nf).addScaledVector(q.u,nu).addScaledVector(q.r,nr).normalize();
  /* rectangle axes on that plane: world up where it makes sense (walls), else the projector's own up (floors, ceilings) */
  let U=V(0,1,0).addScaledVector(ne,-ne.y);if(U.lengthSq()<.04)U=q.u.clone().addScaledVector(ne,-ne.dot(q.u));U.normalize();if(U.dot(q.u)<0)U.negate();
  const R=U.clone().cross(ne).normalize();if(R.dot(q.r)<0)R.negate();
  const O=hit.point,hw=q.Wc/2,hh=q.Hc/2,Q=[];
  for(const [sx,sy] of KS_CORNERS){const d=q.f.clone().addScaledVector(q.r,q.cx+sx*hw).addScaledVector(q.u,q.cy+sy*hh),den=d.dot(ne);
    const t=O.clone().sub(q.L).dot(ne)/den;if(!(t>0)){info.state='edge';return;}const P=q.L.clone().addScaledVector(d,t).sub(O);Q.push([P.dot(R),P.dot(U)]);}
  const r=rectInQuad(Q,q.Wc/q.Hc);if(!r){info.state='edge';return;}
  const [x0,y0,w]=r,h=w*q.Hc/q.Wc;
  const K=KS_CORNERS.map(([sx,sy])=>{const P=O.clone().addScaledVector(R,x0+sx*w/2).addScaledVector(U,y0+sy*h/2),d=P.sub(q.L),z=d.dot(q.f);return [d.dot(q.r)/z-q.cx,d.dot(q.u)/z-q.cy];});
  const H=homog(K,KS_CORNERS.map(([sx,sy])=>[sx*hw,sy*hh]));if(!H){info.state='edge';return;}
  let ka=0;for(let i=0;i<4;i++){const a=K[i],b=K[(i+1)%4];ka+=a[0]*b[1]-b[0]*a[1];}
  info.use=Math.abs(ka)/2/(q.Wc*q.Hc);info.state=info.capped?'capped':'ok';q.K=K;q.H=H;}
/* a point on the edge of the picture: corner i to corner j, fraction t (chip units relative to the content centre) */
function picEdge(q,i,j,t){if(q.K){const a=q.K[i],b=q.K[j];return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];}
  const a=KS_CORNERS[i],b=KS_CORNERS[j];return [(a[0]+(b[0]-a[0])*t)*q.Wc/2,(a[1]+(b[1]-a[1])*t)*q.Hc/2];}
function ksSpecText(sp){if(!sp)return 'not on file for this model';const tp=sp.tp?' (third-party source)':'';if(sp.m==='none')return (/^Needs an option/.test(sp.t||'')?'no on-board keystone (needs an option or external processor)':'no keystone correction')+tp;
  const d=v=>v==null?'limit not published':`±${v}°`,c=(sp.c?' · corner adjustment':'')+(sp.a?' · auto vertical':'')+tp;
  if(sp.m==='1D')return `1D: vertical ${d(sp.v)}${c}`;if(sp.m==='2D')return `2D: vertical ${d(sp.v)}, horizontal ${d(sp.h)}${c}`;
  return `built-in warp / geometry correction${sp.v!=null||sp.h!=null?`: vertical ${d(sp.v)}, horizontal ${d(sp.h)}`:', no published angle limit'}${c}`;}
function ksReadout(q){const k=q&&q.ks;if(!k)return '';if(k.state==='nohit')return '<dt>Keystone</dt><dd>The centre of the picture doesn’t land on a surface.</dd>';
  const sp=k.spec,sq=k.need.v<1&&k.need.h<1,rows=[];
  rows.push(`<dt>Needed</dt><dd>${sq?'none: square to the '+esc(k.surf):`${k.need.v.toFixed(1)}° vertical, ${k.need.h.toFixed(1)}° horizontal (on the ${esc(k.surf)})`}</dd>`);
  const url=sp&&sp.src&&(sp.src.match(/https?:\/\/[^\s;,)]+/)||[])[0];
  rows.push(`<dt>This model</dt><dd>${esc(ksSpecText(sp))}${url?` · <a href="${esc(url)}" target="_blank" rel="noopener" title="${esc((sp.t||'')+(sp.src!==url?' — '+sp.src:''))}">source</a>`:sp&&sp.src?` · <span class="muted" title="${esc(sp.t||'')}">${esc(sp.src)}</span>`:''}</dd>`);
  if(k.on){const px=contentPx(q),py=Math.round(px*q.Hc/q.Wc),sc=Math.sqrt(k.use||0);
    const res=k.state==='ok'?`<span class="ok">Square</span> on the ${esc(k.surf)}. The picture uses ${pct(k.use)} of the chip, about ${Math.round(px*sc)} × ${Math.round(py*sc)} of ${px} × ${py} px.`:k.state==='capped'?`<span class="warn">Partly corrected</span>: the projector stops at ${k.got.v.toFixed(0)}° vertical${sp&&sp.m==='1D'?' and can’t correct sideways':`, ${k.got.h.toFixed(0)}° horizontal`}, so the picture is still a little keystoned. Uses ${pct(k.use)} of the chip.`:k.state==='curved'?'<span class="warn">Not applied</span>: keystone can only square a picture on a flat surface. A curved screen needs warp mapping from a media server or the projector’s warp tools.':k.state==='none'?'<span class="bad">Not possible</span>: this projector has no keystone correction. Square it up or use lens shift.':k.state==='edge'?'<span class="warn">Not applied</span>: the picture runs off the surface at this angle. Aim closer to square first.':'';
    rows.push(`<dt>Result</dt><dd>${res}</dd>`);}
  return rows.join('');}
function ksText(q){const k=q.ks;if(!k||k.state==='nohit')return '';const sq=k.need.v<1&&k.need.h<1;
  const need=sq?`Square to the ${esc(k.surf)}: no keystone needed.`:`Meets the ${esc(k.surf)} ${k.need.v.toFixed(1)}° off vertically and ${k.need.h.toFixed(1)}° sideways.`;
  return need;}

function compute(){
  const t0=performance.now();PJ=prep();buildCaps();{const ms=rayBegin();PJ.forEach(q=>{if(q.on)ksApply(q,ms);});rayEnd(ms);}
  const nP=PJ.length;const pAcc=PJ.map(()=>({}));const shadowBy={};
  const cview=S.view==='content';CSLOT=cview?PJ.map((q,k)=>k).filter(k=>PJ[k].on).slice(0,CMAX):[];const slotOf=new Int8Array(nP).fill(-1);CSLOT.forEach((k,j)=>slotOf[k]=j);
  for(const sf of surfaces){
    const P=sf.P,Nn=sf.N3,E=sf.E,cnt=sf.cnt,src=sf.src,sh=sf.sh;const isScr=sf.kind==='screen';
    if(cview){if(!sf.W0){sf.W0=new Float32Array(sf.N*4);sf.W1=new Float32Array(sf.N*4);}else{sf.W0.fill(0);sf.W1.fill(0);}}const wg=sf.gain/PI/Math.max(1,S.target);
    const acc=PJ.map(()=>({sum:0,n:0}));const shp=isScr?(shadowBy[sf.key]=new Uint32Array(S.people.length)):null;
    for(let i=0;i<sf.N;i++){
      const px=P[i*3],py=P[i*3+1],pz=P[i*3+2],nx=Nn[i*3],ny=Nn[i*3+1],nz=Nn[i*3+2];
      let e=0,c=0,best=-1,bestE=0,s=0;
      for(let k=0;k<nP;k++){const q=PJ[k];if(!q.on)continue;
        const dx=px-q.L.x,dy=py-q.L.y,dz=pz-q.L.z;const z=dx*q.f.x+dy*q.f.y+dz*q.f.z;if(z<1e-3)continue;
        const xn=(dx*q.r.x+dy*q.r.y+dz*q.r.z)/z-q.cx,yn=(dx*q.u.x+dy*q.u.y+dz*q.u.z)/z-q.cy;const hw=q.Wc/2,hh=q.Hc/2;
        let out=xn<-hw||xn>hw||yn<-hh||yn>hh;const sl=slotOf[k];
        if(q.H&&!out){const H=q.H,w=H[6]*xn+H[7]*yn+H[8],X=(H[0]*xn+H[1]*yn+H[2])/w,Y=(H[3]*xn+H[4]*yn+H[5])/w;out=!(w>0)||X<-hw||X>hw||Y<-hh||Y>hh;}if(out&&(sl<0||Math.abs(xn)>hw*1.25||Math.abs(yn)>hh*1.25))continue;
        const dist=Math.sqrt(dx*dx+dy*dy+dz*dz);let ci=-(dx*nx+dy*ny+dz*nz)/dist;if(ci<=0){if(sf.rear)ci=-ci;else continue;}
        if(quads.length&&blockedByQuads(q.L.x,q.L.y,q.L.z,dx,dy,dz,sf.owner))continue;
        if(BVH&&S.mode==='model'&&bvhTrace(q.L.x,q.L.y,q.L.z,dx,dy,dz,1e-3,1-.02/dist,true))continue;
        let hit=-1;for(let j=0;j<CAPS.length;j++){if(segCap(q.L.x,q.L.y,q.L.z,dx,dy,dz,CAPS[j])){hit=j;break;}}
        if(hit>=0){if(!out){s=1;if(shp)shp[hit]++;}continue;}
        const ca=z/dist;const rr=.5*(xn/hw)*(xn/hw)+.5*(yn/hh)*(yn/hh);const vig=(1-(1-q.un)*rr)*q.vn;
        const ek=q.sigma*ci/(ca*z*z)*vig;if(sl>=0)(sl<4?sf.W0:sf.W1)[i*4+(sl&3)]=ek*wg;if(out)continue;e+=ek;c++;if(ek>bestE){bestE=ek;best=k;}
        acc[k].sum+=ek;acc[k].n++;
      }
      E[i]=e;cnt[i]=c;src[i]=best;sh[i]=s;
    }
    PJ.forEach((q,k)=>{pAcc[k][sf.key]=acc[k];});
    if(cview)contentAttrs(sf);
  }

  // stats
  const amb=S.ambient;stats={scr:{},proj:{},warn:[],ms:0};
  for(const sf of surfaces){if(sf.kind!=='screen')continue;
    let cov=0,sum=0,mn=Infinity,mx=0,ov=0,shd=0;const g=sf.gain/PI;
    for(let i=0;i<sf.N;i++){if(sf.cnt[i]>0){cov++;const Lv=sf.E[i]*g;sum+=Lv;if(Lv<mn)mn=Lv;if(Lv>mx)mx=Lv;if(sf.cnt[i]>1)ov++;}if(sf.sh[i])shd++;}
    const avg=cov?sum/cov:0;const Lamb=amb*g;
    stats.scr[sf.ref.id]={sf,cov:cov/sf.N,avg,mn:cov?mn:0,mx,ov:cov?ov/sf.N:0,shd:shd/sf.N,contrast:Lamb>0?(avg+Lamb)/Lamb:Infinity,shadowBy:shadowBy[sf.key]};
  }
  if(cview){const top=Math.max(S.target,...Object.values(stats.scr).map(x=>x.avg));CUNI.EXP.value=S.target/top;CEXPN=top;contentUniforms();}
  const meshes=rayBegin();
  PJ.forEach((q,k)=>{
    const hit=castRay(q.L,q.f.clone().add(q.r.clone().multiplyScalar(q.cx)).add(q.u.clone().multiplyScalar(q.cy)).normalize(),meshes);
    let tgt=null,dist=null,key=null;if(hit){key=hit.key;tgt=surfaces.find(s=>s.key===key);dist=hit.distance;}
    if(q.p.target!=='auto'){const s2=surfaces.find(s=>s.key==='scr:'+q.p.target);if(s2){tgt=s2;key=s2.key;}}
    const a=key?pAcc[k][key]:null;let avg=a&&a.n?a.sum/a.n*(tgt.gain/PI):0;
    let key2=null;if(hit){const n=hit.n;key2=Math.acos(clamp(Math.abs(n.dot(q.f)),0,1))/D2R;}
    stats.proj[q.p.id]={q,tgt,dist,avg,keystone:key2,hit,cov:tgt&&a?a.n/tgt.N:0};
  });
  rayEnd(meshes);
  // eye-in-beam
  const inBeam={};
  S.people.forEach((h,i)=>{const H=personH(h);const eye=V(h.x,personBase(h)+H-.11,h.z);const cr=crowdOf(h);
    PJ.forEach(q=>{if(!q.on)return;const d=eye.clone().sub(q.L);const z=d.dot(q.f);if(z<.05)return;const xn=d.dot(q.r)/z-q.cx,yn=d.dot(q.u)/z-q.cy;
      if(Math.abs(xn)<=q.Wc/2&&Math.abs(yn)<=q.Hc/2){const sp=stats.proj[q.p.id];if(sp&&sp.dist&&z>sp.dist)return;
        if(cr){const k=cr.id+'|'+q.p.id,g=inBeam[k]||(inBeam[k]={c:cr,q,n:0,near:Infinity});g.n++;g.near=Math.min(g.near,d.length());return;}stats.warn.push({lvl:'bad',t:`${personLabel(h,i)} stands in the beam of ${q.p.name} with eyes ${fmtLen(d.length())} from the lens. They will see straight into the lens and cast a head shadow.`});}});
  });
  Object.values(inBeam).forEach(g=>stats.warn.push({lvl:'bad',t:`${g.n} ${g.n===1?'person':'people'} in ${g.c.name} ${g.n===1?'has their':'have their'} eyes in the beam of ${g.q.p.name} (nearest ${fmtLen(g.near)} from the lens). They will see straight into the lens and cast head shadows.`}));
  stats.ms=performance.now()-t0;
  paint();buildBeams();buildOutlines();
}
function personLabel(h,i){return `${(PT[h.type]||PT.standing).label} #${i+1}`;}

/* ---------- colors ---------- */
const RAMP=[[0,[24,18,66]],[.2,[72,38,138]],[.42,[160,48,140]],[.62,[230,86,62]],[.82,[248,166,58]],[1,[253,244,180]]];
function ramp(t){t=clamp(t,0,1);for(let i=1;i<RAMP.length;i++){if(t<=RAMP[i][0]){const [t0,c0]=RAMP[i-1],[t1,c1]=RAMP[i];const f=(t-t0)/(t1-t0);return [c0[0]+(c1[0]-c0[0])*f,c0[1]+(c1[1]-c0[1])*f,c0[2]+(c1[2]-c0[2])*f].map(v=>v/255);}}return RAMP[RAMP.length-1][1].map(v=>v/255);}
function scaleRange(){return S.lumUnit==='lux'?[3,3000]:[1,1000];} // nits or lux
function tFor(val){const [a,b]=scaleRange();return val<=0?0:(Math.log10(val)-Math.log10(a))/(Math.log10(b)-Math.log10(a));}
/* ---------- content preview: one JPG per projector, projected onto every surface ---------- */
/* compute() gives each surface vertex the light it receives from up to CMAX projectors (cw0 / cw1, as a fraction of the target
   luminance, zero where blocked; EXP rescales so the brightest screen's average shows as white); the fragment shader projects each picture through its projector's frustum so it stays sharp */
const CMAX=8,IMGS={};let CSLOT=[],CEXPN=0;
const WHITE=new THREE.DataTexture(new Uint8Array([255,255,255,255]),1,1,THREE.RGBAFormat);WHITE.needsUpdate=true;
const CUNI={EXP:{value:1},T:{value:Array(CMAX).fill(WHITE)},PL:{value:[]},PR:{value:[]},PU:{value:[]},PF:{value:[]},PG:{value:[]},PA:{value:[]},PH:{value:[]}};
for(let k=0;k<CMAX;k++){['PL','PR','PU','PF'].forEach(n=>CUNI[n].value.push(V(0,0,1)));CUNI.PH.value.push(new THREE.Matrix3());CUNI.PG.value.push(new THREE.Vector4(0,0,1,1));CUNI.PA.value.push(new THREE.Vector4(1,1,1,0));}
/* venue look: the room and imported-model surfaces share these, for face shading, a world-space pattern and see-through */
const LUNI={AL:{value:1},PAT:{value:0},GS:{value:1},SH:{value:0}};
function cMat(side,{venue=false,content=true}={}){let f='';
  if(content)for(let k=0;k<CMAX;k++){const w=(k<4?'vW0.':'vW1.')+'xyzw'[k%4];
    f+=`  if(${w}>0.){vec3 d=vPos-PL[${k}];float z=dot(d,PF[${k}]);if(z>0.){vec3 hk=PH[${k}]*vec3(vec2(dot(d,PR[${k}]),dot(d,PU[${k}]))/z-PG[${k}].xy,1.);vec2 uv=hk.xy/max(hk.z,1e-6)/PG[${k}].zw*PA[${k}].xy*PA[${k}].z+.5;if(hk.z<=0.)uv=vec2(-1.);
    if(uv.x>=0.&&uv.x<=1.&&uv.y>=0.&&uv.y<=1.)c+=texture2D(T[${k}],uv).rgb*${w}*EXP;}}\n`;}
  const vf=venue?`vec3 n=normalize(cross(dFdx(vPos),dFdy(vPos)));vec3 an=abs(n);float vf=mix(1.,.58+.42*abs(dot(n,vec3(.36,.82,.44))),SH);
  if(PAT>.5){vec3 p=vPos/GS;
    if(PAT<1.5){vec3 d=abs(fract(p+.5)-.5)/max(fwidth(p),vec3(1e-4));float l=9.;if(an.x<.9)l=min(l,d.x);if(an.y<.9)l=min(l,d.y);if(an.z<.9)l=min(l,d.z);vf*=mix(.6,1.,clamp(l-.6,0.,1.));}
    else{vec3 q=floor(p-n*.01);vf*=mod(q.x+q.y+q.z,2.)<.5?.82:1.;}}
  c*=vf;
`:'';
  const m=new THREE.ShaderMaterial({uniforms:venue?{...CUNI,...LUNI}:CUNI,vertexColors:true,side,clipping:venue,extensions:{derivatives:venue},
    vertexShader:`attribute vec4 cw0;attribute vec4 cw1;varying vec4 vW0;varying vec4 vW1;varying vec3 vPos;varying vec3 vCol;
#include <clipping_planes_pars_vertex>
void main(){vW0=cw0;vW1=cw1;vCol=color;vec4 wp=modelMatrix*vec4(position,1.);vPos=wp.xyz;vec4 mvPosition=viewMatrix*wp;gl_Position=projectionMatrix*mvPosition;
#include <clipping_planes_vertex>
}`,
    fragmentShader:`uniform float EXP;uniform sampler2D T[${CMAX}];uniform vec3 PL[${CMAX}];uniform vec3 PR[${CMAX}];uniform vec3 PU[${CMAX}];uniform vec3 PF[${CMAX}];uniform vec4 PG[${CMAX}];uniform vec4 PA[${CMAX}];uniform mat3 PH[${CMAX}];
uniform float AL;uniform float PAT;uniform float GS;uniform float SH;
varying vec4 vW0;varying vec4 vW1;varying vec3 vPos;varying vec3 vCol;
#include <clipping_planes_pars_fragment>
void main(){
#include <clipping_planes_fragment>
vec3 c=vCol;
${vf}${f}  gl_FragColor=vec4(min(c,vec3(1.)),${venue?'AL':'1.'});}`});
  m.userData.shared=true;return m;}
const CMAT={front:cMat(THREE.FrontSide),double:cMat(THREE.DoubleSide)};
const VMAT={front:cMat(THREE.FrontSide,{venue:true,content:false}),double:cMat(THREE.DoubleSide,{venue:true,content:false}),
  cfront:cMat(THREE.FrontSide,{venue:true}),cdouble:cMat(THREE.DoubleSide,{venue:true})};
const LOOK_COLS=[['theme','Theme grey'],['#CBB89D','Warm sand'],['#9FB4CC','Cool blue'],['#A9BBA2','Sage'],['#E9E6DF','Off-white'],['#5B6068','Charcoal']];
const LOOK_PRESETS=[['Plain',{col:'theme',shade:false,style:'solid',pat:'none',edges:true}],['Clay',{col:'#CBB89D',shade:true,style:'solid',pat:'none',edges:true}],
  ['Blueprint',{col:'#9FB4CC',shade:true,style:'solid',pat:'grid',edges:true}],['See-through',{col:'theme',shade:true,style:'ghost',pat:'none',edges:true}],['Lines only',{col:'theme',shade:false,style:'lines',pat:'none',edges:true}]];
function lookDefaults(){return {col:'theme',shade:false,style:'solid',op:.45,pat:'none',gs:S&&S.units==='m'?1:+(3/FT).toFixed(4),edges:true};}
function isVenueSurf(sf){return sf.kind==='room'||sf.kind==='stage'||!!sf.isModel;}
/* apply the look to the shared venue materials and the venue edge lines */
function applyLook(){const L=S.look,see=L.style!=='solid';
  LUNI.AL.value=L.style==='lines'?.05:L.style==='ghost'?clamp(+L.op||.45,.05,.95):1;LUNI.SH.value=L.shade?1:0;LUNI.PAT.value=L.pat==='grid'?1:L.pat==='check'?2:0;LUNI.GS.value=Math.max(.05,+L.gs||1);
  const cp=modelCutPlanes();Object.values(VMAT).forEach(m=>{m.transparent=see;m.depthWrite=!see;m.clippingPlanes=cp;});
  G.aux.children.forEach(o=>{if(!o.userData.vedge)return;o.material.visible=!!L.edges||L.style==='lines';o.material.opacity=L.style==='solid'?.55:1;o.material.transparent=true;if(L.style==='lines')o.material.color.copy(TC['--ink']);else o.material.color.copy(TC['--edge']);});}
/* per-slot projector frustum; the picture is fitted inside the content area without stretching, and turned for ceiling hangs */
function contentUniforms(){CSLOT.forEach((k,j)=>{const q=PJ[k],im=q.p.img,ci=im&&IMGS[im.key];
  CUNI.PL.value[j].copy(q.L);CUNI.PR.value[j].copy(q.r);CUNI.PU.value[j].copy(q.u);CUNI.PF.value[j].copy(q.f);CUNI.PG.value[j].set(q.cx,q.cy,q.Wc,q.Hc);if(q.H)CUNI.PH.value[j].set(...q.H);else CUNI.PH.value[j].identity();
  const ia=ci?ci.w/ci.h:q.Wc/q.Hc,ca=q.Wc/q.Hc;CUNI.T.value[j]=ci?ci.tex:WHITE;
  CUNI.PA.value[j].set(ia>ca?1:ca/ia,ia>ca?ia/ca:1,Math.cos(q.p.roll*D2R)<0?-1:1,0);});}
function contentAttrs(sf){const g=sf.mesh.geometry;
  for(const [n,a] of [['cw0',sf.W0],['cw1',sf.W1]]){const at=g.attributes[n];if(at&&at.array===a)at.needsUpdate=true;else g.setAttribute(n,new THREE.BufferAttribute(a,4));}}
const IMG_ACCEPT='image/*,.jpg,.jpeg,.png,.webp,.gif,.avif,.bmp';
async function readImg(file){if(!/^image\//.test(file.type)&&!/\.(jpe?g|png|webp|gif|avif|bmp)$/i.test(file.name))throw new Error('not an image');
  const bmp=await createImageBitmap(file);const cv=fitCanvas(bmp,2048,'#000');const blob=await new Promise(r=>cv.toBlob(r,'image/jpeg',.9));return {cv,blob};}
function fitCanvas(src,max,bg){const sc=Math.min(1,max/Math.max(src.width,src.height));const cv=document.createElement('canvas');cv.width=Math.max(1,Math.round(src.width*sc));cv.height=Math.max(1,Math.round(src.height*sc));const x=cv.getContext('2d');if(bg){x.fillStyle=bg;x.fillRect(0,0,cv.width,cv.height);}x.drawImage(src,0,0,cv.width,cv.height);return cv;}
function imgEntry(cv){const t=new THREE.CanvasTexture(cv);t.anisotropy=renderer.capabilities.getMaxAnisotropy();return {tex:t,w:cv.width,h:cv.height,thumb:fitCanvas(cv,240).toDataURL('image/jpeg',.8)};}
async function setContent(p,file){
  try{const {cv,blob}=await readImg(file);const key=uid('img');IMGS[key]=imgEntry(cv);idbPut({name:file.name,blob},'img:'+key).catch(()=>{});
    const old=p.img;p.img={key,name:file.name,w:cv.width,h:cv.height};dropImg(old);changed();if(S.view!=='content')setView('content');render();}
  catch(e){toast('Could not read that file. Choose a JPG, PNG or WebP image.');}}
/* forget an image once no projector uses it */
function dropImg(im){const uses=ps=>(ps||[]).some(p=>p.img&&p.img.key===im.key);if(!im||uses(S.projectors)||(S.options||[]).some(o=>uses(o.plan.projectors)))return;const c=IMGS[im.key];if(c)c.tex.dispose();delete IMGS[im.key];idbDel('img:'+im.key).catch(()=>{});}
/* IMGS[key]: entry when loaded, null while loading, false when this browser doesn't have it */
async function loadContent(){for(const p of S.projectors){const im=p.img;if(!im||im.key in IMGS)continue;IMGS[im.key]=null;
  try{const v=await idbGet('img:'+im.key);if(!v){IMGS[im.key]=false;}else{IMGS[im.key]=imgEntry(fitCanvas(await createImageBitmap(v.blob),2048));}}catch(e){IMGS[im.key]=false;}
  dirty.compute=true;if(tab==='proj')render();}}
let PCOL=[];const LCOL=new THREE.Color();
const OVC=[null,[.36,.52,.72],[.95,.62,.2],[.88,.28,.25],[.75,.3,.8]];
function paint(){
  PCOL=S.projectors.map(p=>new THREE.Color(p.color));
  for(const sf of surfaces){
    const base=sf.kind==='screen'?TC['--screen-base']:(sf.kind==='riser'||sf.kind==='stage')?TC['--riser-base']:S.look.col!=='theme'?LCOL.set(S.look.col):TC['--wall-base'];const br=base.r,bg=base.g,bb=base.b;const col=sf.col;const g=sf.gain/PI;
    for(let i=0;i<sf.N;i++){let r=br,gg=bg,b=bb;const c=sf.cnt[i];
      if(S.view==='lum'){if(c>0){const val=S.lumUnit==='lux'?sf.E[i]:sf.E[i]*g;const t=tFor(val);const cc=ramp(t);r=cc[0];gg=cc[1];b=cc[2];}}
      else if(S.view==='real'){const Lv=sf.E[i]*g+S.ambient*g;const k=1-Math.exp(-Lv/120);r=br*.35+(1-br*.35)*k;gg=bg*.35+(1-bg*.35)*k;b=bb*.35+(.97-bb*.35)*k;}
      else if(S.view==='overlap'){if(c>0){const o=OVC[Math.min(c,4)];r=o[0];gg=o[1];b=o[2];}}
      else if(S.view==='edges'){if(c>0&&sf.src[i]>=0){const pc=PCOL[sf.src[i]];const k=c>1?.5:.26;r=br+(pc.r-br)*k;gg=bg+(pc.g-bg)*k;b=bb+(pc.b-bb)*k;}}
      else if(S.view==='content'){r=br*.3;gg=bg*.3;b=bb*.3;}
      else if(S.view==='source'){if(c>0&&sf.src[i]>=0){const pc=new THREE.Color(S.projectors[sf.src[i]].color);const k=c>1?1:.8;r=pc.r*k;gg=pc.g*k;b=pc.b*k;}}
      if(sf.sh[i]&&S.view!=='real'&&S.view!=='content'){r=r*.55+.0;gg=gg*.55;b=b*.55;if(c===0){r=br*.5;gg=bg*.5;b=bb*.5;}}
      col[i*3]=r;col[i*3+1]=gg;col[i*3+2]=b;}
    sf.mesh.geometry.attributes.color.needsUpdate=true;
    const mesh=sf.mesh;if(!mesh.userData.mat0)mesh.userData.mat0=mesh.material;const two=mesh.userData.mat0.side===THREE.DoubleSide,cv=S.view==='content'&&sf.W0;
    mesh.material=isVenueSurf(sf)?VMAT[(cv?'c':'')+(two?'double':'front')]:cv?(two?CMAT.double:CMAT.front):mesh.userData.mat0;
  }
  applyLook();drawLegend();
}

/* ---------- beams ---------- */
function buildBeams(){
  disposeGroup(G.beams);if(!S.beams)return;
  const meshes=rayBegin();
  for(const q of PJ){if(!q.on)continue;const col=new THREE.Color(q.p.color);
    const cs=[0,1,2,3].map(i=>{const [X,Y]=picEdge(q,i,i,0);const d=q.f.clone().add(q.r.clone().multiplyScalar(q.cx+X)).add(q.u.clone().multiplyScalar(q.cy+Y)).normalize();const h=castRay(q.L,d,meshes);return h?h.point:q.L.clone().add(d.multiplyScalar(30));});
    const pts=[];cs.forEach((c,i)=>{pts.push(q.L,c,c,cs[(i+1)%4]);});
    const lg=new THREE.BufferGeometry().setFromPoints(pts);G.beams.add(new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:col,transparent:true,opacity:.85})));
    const tri=[];cs.forEach((c,i)=>{tri.push(q.L,c,cs[(i+1)%4]);});
    const tg=new THREE.BufferGeometry().setFromPoints(tri);G.beams.add(new THREE.Mesh(tg,new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.07,side:THREE.DoubleSide,depthWrite:false})));
  }
  rayEnd(meshes);
}
const _rc=new THREE.Raycaster();
function rayBegin(){const ms=surfaces.filter(s=>!s.isModel).map(s=>s.mesh);ms.forEach(m=>m.material.side=THREE.DoubleSide);return ms;}
function rayEnd(ms){ms.forEach(m=>{m.material.side=m.userData.surfKey.startsWith('scr:')?THREE.DoubleSide:THREE.FrontSide;});}
function castRay(o,d,ms){_rc.set(o,d);_rc.far=Infinity;const h=ms.length?_rc.intersectObjects(ms,false)[0]:null;
  let best=h?{point:h.point,distance:h.distance,n:h.face.normal.clone().transformDirection(h.object.matrixWorld),key:h.object.userData.surfKey}:null;
  if(BVH&&S.mode==='model'){const b=bvhRay(o,d,best?best.distance:1e9);if(b)best=b;}return best;}

/* ---------- image edges: trace each side of every projector's picture onto whatever it lands on ---------- */
function buildOutlines(){
  disposeGroup(G.outl);if(S.view!=='edges')return;
  const meshes=rayBegin();
  const N=draft?60:180;
  for(const q of PJ){if(!q.on)continue;const hits=[];
    for(let e=0;e<4;e++){
      for(let i=0;i<=N;i++){const [X,Y]=picEdge(q,e,(e+1)%4,i/N);
        const d=q.f.clone().addScaledVector(q.r,q.cx+X).addScaledVector(q.u,q.cy+Y).normalize();const h=castRay(q.L,d,meshes);
        if(!h){hits.push(null);continue;}const n=h.n.clone();if(n.dot(d)>0)n.negate();hits.push({p:h.point,n,o:h.key,dist:h.distance});}
      hits.push(null);}
    const pos=[];const w0=Math.max(.025,.0035*((stats.proj[q.p.id]||{}).dist||8));
    for(let i=0;i<hits.length-1;i++){const a=hits[i],b=hits[i+1];if(!a||!b||a.o!==b.o)continue;
      const seg=b.p.clone().sub(a.p);const len=seg.length();if(len>Math.max(.6,a.dist*.08))continue;
      const nn=a.n.clone().add(b.n).normalize();const side=seg.clone().cross(nn).normalize().multiplyScalar(w0/2);const lift=nn.clone().multiplyScalar(.015);
      const a1=a.p.clone().add(lift).add(side),a2=a.p.clone().add(lift).sub(side),b1=b.p.clone().add(lift).add(side),b2=b.p.clone().add(lift).sub(side);
      pos.push(a1.x,a1.y,a1.z,a2.x,a2.y,a2.z,b1.x,b1.y,b1.z, b1.x,b1.y,b1.z,a2.x,a2.y,a2.z,b2.x,b2.y,b2.z);}
    if(pos.length){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
      G.outl.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:new THREE.Color(q.p.color),side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})));}
  }
  rayEnd(meshes);
}

/* ============================== FORMATTING ============================== */
const toD=m=>S.units==='ft'?m*FT:m, fromD=v=>S.units==='ft'?v/FT:v;
function fmtLen(m,d=2){return m==null||!isFinite(m)?'—':`${toD(m).toFixed(d)} ${S.units}`;}
function fmtLum(nits,E){if(S.lumUnit==='lux')return `${Math.round(E)} lx`;if(S.lumUnit==='fl')return `${(nits/NITS_PER_FL).toFixed(1)} fL`;return `${nits<10?nits.toFixed(1):Math.round(nits)} nits`;}
function lumUnitLabel(){return S.lumUnit==='fl'?'fL':S.lumUnit==='lux'?'lx':'nits';}
function fmtL(nits,gain){return fmtLum(nits,nits*PI/(gain||1));}
const pct=v=>`${(v*100).toFixed(v<.1&&v>0?1:0)}%`;

/* ============================== LEGEND ============================== */
function drawLegend(){
  const lg=$('#legend');lg.innerHTML='';
  if(S.view==='lum'){
    const [a,b]=scaleRange();const lt=el('div','lbl',S.lumUnit==='lux'?'Illuminance on surface (lux)':`Surface luminance (${lumUnitLabel()})`);lt.append(' ',help('heat'));lg.append(lt);
    const c=el('canvas');c.width=260;c.height=12;const x=c.getContext('2d');for(let i=0;i<260;i++){const cc=ramp(i/259);x.fillStyle=`rgb(${cc.map(v=>v*255|0)})`;x.fillRect(i,0,1,12);}lg.append(c);
    const tk=el('div','ticks');const vals=S.lumUnit==='lux'?[3,10,30,100,300,1000,3000]:[1,3,10,30,100,300,1000];
    vals.forEach(v=>{const s=el('span');s.style.left=(tFor(v)*100)+'%';s.textContent=S.lumUnit==='fl'?(v/NITS_PER_FL).toFixed(v<10?1:0):v;tk.append(s);});
    if(S.lumUnit!=='lux'){const s=el('span');s.style.left=(tFor(S.target)*100)+'%';s.style.top='-17px';s.style.color='var(--accent)';s.textContent='▼';s.title='Target';tk.append(s);}
    lg.append(tk);
  }else if(S.view==='overlap'){lg.append(el('div','lbl','Projectors overlapping'));const w=el('div','swatches');[1,2,3,4].forEach(n=>{const s=el('span');const i=el('i');i.style.background=`rgb(${OVC[n].map(v=>v*255|0)})`;s.append(i,n===4?'4+':String(n)+(n===2?' (blend)':''));w.append(s);});lg.append(w);}
  else if(S.view==='edges'){lg.append(el('div','lbl','Image edges · line = edge of each picture, tint = covered, deeper tint = overlap'));const w=el('div','swatches');S.projectors.filter(p=>p.on).forEach(p=>{const s=el('span');const i=el('i');i.style.background=p.color;s.append(i,p.name);w.append(s);});lg.append(w);}
  else if(S.view==='content'){lg.append(el('div','lbl',`Content preview · full white = ${Math.round(CEXPN||S.target)} nits${CEXPN>S.target+.5?' (brightest screen; target '+S.target+')':' (target)'}`+(S.projectors.filter(p=>p.on).length>CMAX?` · first ${CMAX} projectors shown`:'')));lg.append(el('div','note','Projectors without an image show plain white. Brightness follows falloff, overlap and shadows.'));}
  else if(S.view==='source'){lg.append(el('div','lbl','Brightest projector on each point'));const w=el('div','swatches');S.projectors.forEach(p=>{const s=el('span');const i=el('i');i.style.background=p.color;s.append(i,p.name);w.append(s);});lg.append(w);}
  else{lg.append(el('div','lbl','Realistic glow · includes ambient light'));}
  const sh=el('div','note');sh.style.marginTop='4px';sh.textContent='Darkened patches = people shadows';lg.append(sh);
}

/* ============================== UI: FORM BUILDERS ============================== */
let tab='proj';
const panel=$('#panel');
function changed(kind){
  if(kind==='look'){dirty.color=true;save();return;}
  if(kind==='model'){rebuildModel();kind='surf';}
  if(kind==='surf'){dirty.surf=true;}
  if(kind==='obj'||kind==='surf'){dirty.objs=true;}
  dirty.compute=true;save();
}
function fld(label,input,opts={}){const w=el('label','fld'+(opts.wide?' wide':''));const s=el('span');s.textContent=label;
  const hk=opts.help||(HELP_BY_LABEL.find(([re])=>re.test(label))||[])[1];if(hk){const t=el('i','fldt');t.append(...s.childNodes,help(hk));s.append(t);}if(opts.ro){const em=el('em');em.dataset.ro=opts.ro;s.append(em);}w.append(s,input);return w;}
function num(obj,key,{kind='len',step,min,max,id,on='obj',after,onClamp}={}){
  const i=el('input');i.type='number';i.id=id||('f-'+(obj.id||'g')+'-'+key);
  const toV=v=>kind==='len'?+toD(v).toFixed(3):v;const fromV=v=>kind==='len'?fromD(v):v;
  i.value=toV(obj[key]);i.step=step!=null?step:(kind==='len'?(S.units==='ft'?.5:.1):1);if(min!=null)i.min=kind==='len'?toD(min):min;if(max!=null)i.max=kind==='len'?toD(max):max;
  i.addEventListener('input',()=>{const v=parseFloat(i.value);if(!isFinite(v))return;let mv=fromV(v);const raw=mv;if(min!=null)mv=Math.max(min,mv);if(max!=null)mv=Math.min(max,mv);obj[key]=mv;if(mv!==raw&&onClamp)onClamp();after&&after();changed(on);});
  i.addEventListener('change',()=>{i.value=toV(obj[key]);});/* show the clamped value once editing ends */
  return i;
}
function sel(obj,key,options,{id,on='obj',after}={}){const s=el('select');s.id=id||('f-'+(obj.id||'g')+'-'+key);
  for(const o of options){if(o.group){const og=el('optgroup');og.label=o.group;o.items.forEach(it=>{const op=el('option');op.value=it[0];op.textContent=it[1];og.append(op);});s.append(og);}else{const op=el('option');op.value=o[0];op.textContent=o[1];s.append(op);}}
  s.value=obj[key];s.addEventListener('change',()=>{const v=s.value;obj[key]=isNaN(+v)||v===''||typeof obj[key]==='string'?v:+v;after&&after();changed(on);});return s;}
function chk(obj,key,label,{on='obj',after}={}){const l=el('label','check');const i=el('input');i.type='checkbox';i.id='f-'+(obj.id||'g')+'-'+key;i.checked=!!obj[key];i.addEventListener('change',()=>{obj[key]=i.checked;after&&after();changed(on);});l.append(i,document.createTextNode(label));return l;}
function sec(title,actions){const s=el('div','sec');const h=el('h3');h.append(document.createTextNode(title));if(actions){const r=el('div','row');actions.forEach(a=>r.append(a));h.append(r);}s.append(h);return s;}
function btn(t,fn,cls='btn sm'){const b=el('button',cls);b.type='button';b.textContent=t;b.addEventListener('click',fn);return b;}

function select(kind,id){S.sel=id?{kind,id}:null;dirty.objs=true;const t={proj:'proj',scr:'scr',ppl:'ppl',rsr:'ppl'}[kind];if(t&&tab!==t)setTab(t);else render();}
function setTab(t){tab=t;document.querySelectorAll('.tab').forEach(b=>b.setAttribute('aria-selected',b.dataset.t===t?'true':'false'));render();try{localStorage.setItem('throwline:tab',t);}catch(e){}}
document.querySelectorAll('.tab').forEach(b=>b.addEventListener('click',()=>setTab(b.dataset.t)));

function render(){panel.innerHTML='';({venue:renderVenue,proj:renderProj,scr:renderScr,ppl:renderPpl,rep:renderReport,cat:renderCatalog})[tab]();updateReadouts();}

/* ---------- Venue ---------- */
/* how the walls, floors and imported model are drawn, so beams, screens and equipment stand out; display only */
function renderLook(){const L=S.look;
  const s=sec(S.mode==='model'?'Model display':'Venue display');
  const ps=el('div','seg');LOOK_PRESETS.forEach(([n,v])=>{const b=btn(n,()=>{Object.assign(L,v);changed('look');render();},'');b.setAttribute('aria-pressed',Object.keys(v).every(k=>L[k]===v[k])?'true':'false');ps.append(b);});s.append(ps);
  const g=el('div','grid2');
  const cs=el('select');cs.id='f-look-col';[...LOOK_COLS,['custom','Custom…']].forEach(([v,l])=>{const o=el('option');o.value=v;o.textContent=l;cs.append(o);});const known=LOOK_COLS.some(c=>c[0]===L.col);cs.value=known?L.col:'custom';
  const cc=el('input');cc.type='color';cc.id='f-look-custom';cc.value=L.col==='theme'?'#c3cad3':L.col;cc.style.height='28px';cc.hidden=known;
  cs.addEventListener('change',()=>{if(cs.value==='custom'){cc.hidden=false;L.col=cc.value;}else{cc.hidden=true;L.col=cs.value;}changed('look');});
  cc.addEventListener('input',()=>{L.col=cc.value;changed('look');});
  const cw=el('div','row');cw.append(cs,cc);
  g.append(fld('Colour',cw),fld('Style',sel(L,'style',[['solid','Solid'],['ghost','See-through'],['lines','Lines only']],{id:'f-look-style',on:'look',after:()=>render()})));
  g.append(fld('Pattern',sel(L,'pat',[['none','None'],['grid','Grid lines'],['check','Checker']],{id:'f-look-pat',on:'look',after:()=>render()})));
  if(L.pat!=='none'){const sz=S.units==='ft'?[1,2,3,5,10].map(f=>[String(+(f/FT).toFixed(4)),f+' ft']):[.25,.5,1,2,5].map(m=>[String(m),m+' m']);
    if(!sz.some(o=>+o[0]===+L.gs))sz.push([String(L.gs),fmtLen(+L.gs,2)]);const gs=sel(L,'gs',sz,{id:'f-look-gs',on:'look'});gs.value=sz.find(o=>+o[0]===+L.gs)[0];g.append(fld('Pattern size',gs));}
  if(L.style==='ghost'){const op=el('input');op.type='range';op.min=.05;op.max=.9;op.step=.05;op.id='f-look-op';op.value=L.op;op.addEventListener('input',()=>{L.op=+op.value;changed('look');});g.append(fld('Opacity',op,{wide:true}));}
  s.append(g);
  const r=el('div','row');r.append(chk(L,'shade','Shade faces by direction',{on:'look'}));if(S.mode==='model'||S.mode==='indoor')r.append(chk(L,'edges','Edge lines',{on:'look'}));s.append(r);
  s.append(el('p','note','Changes how the '+(S.mode==='model'?'imported model':'walls, floors and stage')+' are drawn so beams, screens and equipment stand out. It doesn’t change any light readings: surfaces still receive and block light as before, and gain still sets how much they reflect. The pattern is fixed to the venue, so the grid also helps judge distances.'));
  panel.append(s);}
function renderVenue(){
  const s1=sec('Venue type');const seg=el('div','seg');[['indoor','Indoor gallery'],['theatre','Theatre'],['outdoor','Outdoor site'],['model','Imported model']].forEach(([v,l])=>{const b=btn(l,()=>{S.mode=v;changed('surf');render();},'');b.setAttribute('aria-pressed',S.mode===v?'true':'false');seg.append(b);});s1.append(seg);panel.append(s1);
  if(S.mode==='model'){renderModel();}
  else if(S.mode==='theatre'){renderTheatre();}
  else if(S.mode==='indoor'){
    const s=sec('Room');const g=el('div','grid3');
    g.append(fld('Length (Z)',num(S.room,'L',{min:2,max:200,on:'surf'})),fld('Width (X)',num(S.room,'W',{min:2,max:200,on:'surf'})),fld('Height',num(S.room,'H',{min:2,max:60,on:'surf'})));s.append(g);
    const g2=el('div','grid3');g2.append(fld('Wall gain',num(S.room,'wallGain',{kind:'n',step:.05,min:0,max:2,on:'surf'})),fld('Floor gain',num(S.room,'floorGain',{kind:'n',step:.05,min:0,max:2,on:'surf'})),fld('Ceiling gain',num(S.room,'ceilGain',{kind:'n',step:.05,min:0,max:2,on:'surf'})));s.append(g2);
    const r=el('div','row');r.append(chk(S.room,'walls','Walls receive light',{on:'surf'}),chk(S.room,'floor','Floor',{on:'surf'}),chk(S.room,'ceil','Ceiling',{on:'surf'}));s.append(r);
    s.append(el('p','note','Gain is the surface reflectance vs. a matte white reference: white paint ≈ 0.8–0.9, grey ≈ 0.3–0.5, black ≈ 0.05. The front wall sits at Z = 0 and the room runs toward +Z.'));panel.append(s);
  }else{
    const s=sec('Site & ground slope');const g=el('div','grid2');
    g.append(fld('Site length (Z)',num(S.site,'L',{min:5,max:1000,on:'surf'})),fld('Site width (X)',num(S.site,'W',{min:5,max:1000,on:'surf'})));
    g.append(fld('Rise',num(S.site,'rise',{kind:'n',step:.1,min:-50,max:50,on:'surf'}),{ro:'grade'}),fld('Run',num(S.site,'run',{kind:'n',step:.5,min:.1,max:1000,on:'surf'})));
    g.append(fld('Uphill direction (°)',num(S.site,'dir',{kind:'n',step:5,min:-180,max:180,on:'surf'})),fld('Ground gain',num(S.site,'gain',{kind:'n',step:.02,min:0,max:1.5,on:'surf'})));
    s.append(g);s.append(el('p','note','Rise over run sets the slope of the field (1 over 12 ≈ 8.3% grade). Direction 0° means the ground climbs toward the back of the site (+Z), like a hillside audience facing a screen at the front. Projectors, screens and people all sit on the slope at their positions; their heights are measured from the ground under them.'));
    panel.append(s);
  }
  renderLook();
  const s3=sec('Light & planning');const g3=el('div','grid2');
  const ambOpts=AMBIENT.map(a=>[String(a[0]),a[1]]);const amb=el('select');amb.id='f-amb-preset';const o0=el('option');o0.value='';o0.textContent='Preset…';amb.append(o0);ambOpts.forEach(o=>{const op=el('option');op.value=o[0];op.textContent=o[1];amb.append(op);});
  amb.addEventListener('change',()=>{if(amb.value){S.ambient=+amb.value;changed();render();}});
  g3.append(fld('Ambient light (lux)',num(S,'ambient',{kind:'n',step:.1,min:0,max:100000})),fld('Ambient preset',amb));
  g3.append(fld('Lumen derate %',num(S,'derate',{kind:'n',step:1,min:10,max:120}),{}),fld('Uniformity %',num(S,'uniformity',{kind:'n',step:1,min:50,max:100})));
  g3.append(fld(`Target (nits)`,num(S,'target',{kind:'n',step:5,min:1,max:5000,after:()=>drawLegend()}),{ro:'targetfl'}),fld('Resolution',sel(S,'quality',[['fine','Fine (slower)'],['draft','Draft (faster)']],{on:'surf'})));
  s3.append(g3);
  s3.append(el('p','note',`Lumen derate scales every projector’s spec-sheet lumens before any brightness is calculated (${S.derate}% now), because installed projectors rarely reach their rated output once lamps or lasers age and colour is calibrated. 100% uses the raw spec figures.`));
  s3.append(el('p','note','Derate covers calibration, colour correction and laser/lamp ageing (80–85% is a common planning figure). Uniformity models the corner fall-off of the lens. Typical targets: 48 nits (14 fL) cinema in blackout, 80–150 nits gallery art, 200–400+ nits outdoors with ambient light.'));
  panel.append(s3);
  renderGuides();
}

function fillSeats(where){
  const g=thG(),t=g.t;const out=[];
  if(where==='house'){S.people=S.people.filter(h=>h.aud!=='house');const z0=g.zA+t.seatFront,z1=Math.min(z0+t.seatD,g.L-.4);
    for(let z=z0+.45;z<=z1-.2;z+=Math.max(.5,t.rowPitch))for(let x=g.cx-t.seatW/2+.3;x<=g.cx+t.seatW/2-.3+1e-6;x+=Math.max(.4,t.seatPitch))out.push(newPerson({type:'chair',x:+x.toFixed(3),z:+z.toFixed(3),yaw:180,aud:'house'}));}
  else{S.people=S.people.filter(h=>h.aud!=='bal');if(!t.bal)return 0;const rows=Math.max(1,Math.round(t.balRows));const pitch=Math.min(Math.max(.5,t.rowPitch),(t.balD-.6)/rows);
    for(let r=0;r<rows;r++){const z=g.zB+.55+r*pitch;for(let x=g.cx-t.houseW/2+.8;x<=g.cx+t.houseW/2-.8+1e-6;x+=Math.max(.4,t.seatPitch))out.push(newPerson({type:'chair',x:+x.toFixed(3),z:+z.toFixed(3),yaw:180,aud:'bal',lvl:'balcony'}));}}
  S.people.push(...out);return out.length;
}
function thPlace(where){
  const p=curProj();if(!p){toast('Select a projector on the Projectors tab first.');return;}
  const g=thG(),t=g.t;p.x=g.cx;p.lvl='floor';
  if(where==='booth'){p.z=+(g.L-.7).toFixed(3);p.lvl=t.bal?'balcony':'floor';p.h=t.bal?Math.min(2.6,t.houseH-t.balH-.5):Math.max(2,t.houseH-1.5-(g.L-.7-g.zA)*g.rake);}
  else if(where==='rail'){if(!t.bal){toast('Turn on the balcony first.');return;}p.z=+(g.zB-.35).toFixed(3);p.h=+(t.balH+.9-groundY(p.x,p.z)).toFixed(3);}
  else if(where==='foh'){p.z=+(g.zA+t.houseL*.3).toFixed(3);p.h=+(t.houseH-.8-groundY(p.x,p.z)).toFixed(3);}
  else if(where==='rear'){p.z=.9;p.h=3.5;}
  p.yaw=where==='rear'?180:0;changed('obj');fitProj(p,'aim');
  if(where==='rear'){const sc=targetScreen(p);if(sc&&!sc.rear)toast('Tip: tick “Rear-projection screen” on the target screen so light from behind counts.');}
}
function renderTheatre(){
  const t=S.th;const o={on:'surf'};
  const a=sec('Proscenium opening');const g1=el('div','grid2');
  g1.append(fld('Opening width',num(t,'proW',{min:2,max:60,...o})),fld('Opening height',num(t,'proH',{min:2,max:30,...o})));a.append(g1);
  a.append(el('p','note','The opening is measured from the stage floor up. The proscenium wall blocks any beam that misses the opening, so front-of-house projectors aiming at an upstage cyc show exactly what gets through.'));panel.append(a);
  const b=sec('Stage');const g2=el('div','grid3');
  g2.append(fld('Stage width',num(t,'stageW',{min:2,max:80,...o})),fld('Stage depth',num(t,'stageD',{min:1,max:60,...o})),fld('Deck height',num(t,'stageH',{min:0,max:3,...o})));
  g2.append(fld('Fly / grid height',num(t,'flyH',{min:3,max:50,...o})),fld('Apron depth',num(t,'apron',{min:0,max:15,...o})),fld('Apron width',num(t,'apronW',{min:1,max:80,...o})));
  g2.append(fld('Stage floor gain',num(t,'stageGain',{kind:'n',step:.02,min:0,max:2,...o})),fld('Cyc / back wall gain',num(t,'cycGain',{kind:'n',step:.05,min:0,max:2,...o})),fld('House surfaces gain',num(t,'wallGain',{kind:'n',step:.02,min:0,max:2,...o})));
  b.append(g2);b.append(el('p','note','Z = 0 is the upstage wall. The stage runs to the proscenium line, then the apron. Screens, risers and performers placed on the stage sit on the deck automatically.'));panel.append(b);
  const c=sec('House');const g3=el('div','grid3');
  g3.append(fld('House width',num(t,'houseW',{min:3,max:100,...o})),fld('House length',num(t,'houseL',{min:3,max:120,...o})),fld('Ceiling height',num(t,'houseH',{min:3,max:40,...o})));
  g3.append(fld('Rake rise',num(t,'rise',{kind:'n',step:.1,min:0,max:10,...o}),{ro:'rake'}),fld('Rake run',num(t,'run',{kind:'n',step:.5,min:.5,max:100,...o})));c.append(g3);panel.append(c);
  const d=sec('Seating area',[btn('Fill house seats',()=>{const n=fillSeats('house');changed('obj');render();toast(`Seated ${n} audience members.`);}),btn('Clear',()=>{S.people=S.people.filter(h=>h.aud!=='house');changed('obj');render();},'btn sm danger')]);
  const g4=el('div','grid3');
  g4.append(fld('Seating width',num(t,'seatW',{min:1,max:100,...o})),fld('Seating depth',num(t,'seatD',{min:1,max:120,...o})),fld('First row from stage edge',num(t,'seatFront',{min:0,max:30,...o})));
  g4.append(fld('Row pitch',num(t,'rowPitch',{min:.5,max:3,on:'none'})),fld('Seat width',num(t,'seatPitch',{min:.4,max:2,on:'none'})));
  d.append(g4);d.append(el('p','note','The dashed outline on the rake marks the seating area. Filling seats places seated audience members facing the stage; a large house slows the calculation, so widen row pitch to sample every other row.'));panel.append(d);
  const e=sec('Balcony',[btn('Fill balcony',()=>{const n=fillSeats('bal');changed('obj');render();toast(n?`Seated ${n} on the balcony.`:'Turn on the balcony first.');}),btn('Clear',()=>{S.people=S.people.filter(h=>h.aud!=='bal');changed('obj');render();},'btn sm danger')]);
  e.append(chk(t,'bal','Theatre has a balcony',{on:'surf',after:()=>render()}));
  if(t.bal){const g5=el('div','grid3');g5.append(fld('Balcony floor height',num(t,'balH',{min:1.5,max:30,...o})),fld('Balcony depth',num(t,'balD',{min:1,max:40,...o})),fld('Balcony rows',num(t,'balRows',{kind:'n',step:1,min:1,max:30,on:'none'})));e.append(g5);
    e.append(el('p','note','Height is measured from the house floor at the stage end. The balcony front (fascia) and underside block light, so check booth throws over it and under-balcony sightlines.'));}
  panel.append(e);
  const f=sec('Place the selected projector');const r=el('div','row');
  r.append(btn('Booth (back of house)',()=>thPlace('booth')),btn('Balcony rail',()=>thPlace('rail')),btn('FOH catwalk',()=>thPlace('foh')),btn('Upstage, rear projection',()=>thPlace('rear')));
  f.append(r);f.append(el('p','note','Each button moves the projector on the Projectors tab, keeps its lens, and aims it at its target screen. Then use Zoom to fill.'));panel.append(f);
}
/* ---------- Projectors ---------- */
function modelOptions(){const groups={};if(LIB.projectors.length)groups['My equipment']=LIB.projectors.map(u=>[u.id,`${u.mfr?u.mfr+' ':''}${u.name} — ${(+u.lm/1000).toFixed(1)}k lm`]);MODELS.forEach(m=>{const g=m.mfr+' · '+m.series;(groups[g]=groups[g]||[]).push([m.id,m.custom?m.name:`${m.name} — ${(m.lm/1000).toFixed(m.lm%1000?1:0)}k lm${m.dis?' (discontinued)':''}`]);});return Object.entries(groups).map(([g,items])=>({group:g,items}));}
function renderProj(){
  const s=sec('Projectors',[btn('+ Add projector',()=>{const p=newProjector({x:siteDims().W/2,z:siteDims().L*.8});S.projectors.push(p);S.sel={kind:'proj',id:p.id};changed('obj');render();})]);
  const list=el('div','list');
  S.projectors.forEach(p=>{const m=modelOf(p);const it=el('button','item');it.type='button';it.setAttribute('aria-current',S.sel&&S.sel.id===p.id?'true':'false');
    const d=el('span','dot');d.style.background=p.color;const mid=el('div');mid.style.minWidth='0';mid.append(el('div','nm',esc(p.name)+(p.on?'':' <span class="muted">(off)</span>')),el('div','sub',esc(m.name)));
    const ro=el('div','ro');ro.dataset.ro='plist-'+p.id;it.append(d,mid,ro);it.addEventListener('click',()=>select('proj',p.id));list.append(it);});
  if(!S.projectors.length)list.append(el('p','note','No projectors yet. Add one, then aim it at a screen with “Aim at target”.'));
  s.append(list);panel.append(s);
  const p=S.sel&&S.sel.kind==='proj'&&S.projectors.find(x=>x.id===S.sel.id);if(!p)return;
  const m=modelOf(p),lens=lensOf(p);
  const e=sec(p.name,[btn('Duplicate',()=>{const c=JSON.parse(JSON.stringify(p));c.id=uid('p');c.name=p.name+'b';c.x+=1;c.color=COLORS[S.projectors.length%COLORS.length];S.projectors.push(c);S.sel={kind:'proj',id:c.id};changed('obj');render();}),btn('Delete',()=>{S.projectors=S.projectors.filter(x=>x!==p);dropImg(p.img);S.sel=null;changed('obj');render();},'btn sm danger')]);
  const g=el('div','grid2');
  const nm=el('input');nm.type='text';nm.id='f-'+p.id+'-name';nm.value=p.name;nm.addEventListener('input',()=>{p.name=nm.value;changed();});
  const cl=el('input');cl.type='color';cl.id='f-'+p.id+'-color';cl.value=p.color;cl.style.height='28px';cl.addEventListener('input',()=>{p.color=cl.value;changed('obj');});
  g.append(fld('Name',nm),fld('Colour',cl));
  g.append(fld(`Cost (${S.currency||'$'}, optional)`,costIn(p)));
  g.append(fld('Make & model',sel(p,'model',modelOptions(),{on:'obj',after:()=>{const mm=modelOf(p);p.lens=defaultLens(mm);p.shiftV=restShift(mm,lensOf(p));p.shiftH=0;render();}}),{wide:true}));
  if(m.custom){
    const cn=el('input');cn.type='text';cn.id='f-'+p.id+'-cName';cn.value=p.cName||'';cn.addEventListener('input',()=>{p.cName=cn.value;changed();});
    g.append(fld('Model name',cn,{wide:true}));
    g.append(fld('Lumens',num(p,'cLm',{kind:'n',step:500,min:100,max:200000,on:'obj'})),fld('Native W × H px',(()=>{const r=el('div','row');r.style.flexWrap='nowrap';const a=num(p,'cRw',{kind:'n',min:100,max:20000});const b=num(p,'cRh',{kind:'n',min:100,max:20000});r.append(a,b);return r;})()));
    const sv=el('div','fld wide');sv.append(btn('Save to my equipment',()=>{const id='u-'+Math.random().toString(36).slice(2,9);LIB.projectors.push({id,mfr:'',name:(p.cName||'My projector').trim(),lm:p.cLm,rw:p.cRw,rh:p.cRh,tech:'Custom specs',fam:''});saveLib();p.model=id;changed('obj');render();toast('Saved. It now appears under “My equipment” in the model list.');}));g.append(sv);
  }
  const lensOpts=lensesFor(m).map(l=>{const [a,b]=lensRangeFor(l,m,p);return [l.id,l.custom?l.name:`${l.name}${l.tr?` → ${a===b?a:a+'–'+b}:1 on this chip`:''}`];});
  g.append(fld('Lens',sel(p,'lens',lensOpts,{after:()=>{p.shiftV=restShift(modelOf(p),lensOf(p));p.shiftH=0;render();}}),{wide:true}));
  if(lens.custom){
    const ln=el('input');ln.type='text';ln.id='f-'+p.id+'-cLensName';ln.value=p.cLensName||'';ln.addEventListener('input',()=>{p.cLensName=ln.value;});
    g.append(fld('Lens name',ln,{wide:true}));
    g.append(fld('Throw ratio min',num(p,'cMin',{kind:'n',step:.01,min:.1,max:30})),fld('Throw ratio max',num(p,'cMax',{kind:'n',step:.01,min:.1,max:30})));
    const sv=el('div','fld wide');sv.append(btn('Save lens to my equipment',()=>{const id='ul-'+Math.random().toString(36).slice(2,9);LIB.lenses.push({id,name:(p.cLensName||'My lens').trim(),min:p.cMin,max:p.cMax,lm:100,note:''});saveLib();p.lens=id;changed('obj');render();toast('Saved. The lens is now offered for every projector.');}));g.append(sv);
  }
  const zr=el('input');zr.type='range';zr.min=0;zr.max=1;zr.step=.001;zr.id='f-'+p.id+'-zoom';zr.value=p.zoom;zr.addEventListener('input',()=>{p.zoom=+zr.value;changed();});
  g.append(fld('Zoom (throw ratio)',zr,{wide:true,ro:'tr'}));
  e.append(g);
  if(lens.note)e.append(el('p','note',esc(lens.note)));
  e.append(el('p','note',`${esc(m.tech)} · ${(+m.lm).toLocaleString()} lm · ${m.rw}×${m.rh} (${(m.rw/m.rh).toFixed(2)}:1)${m.fam?' · '+esc(FAM[m.fam].name):''}${m.user?' · from My equipment':''}${m.dis?` · <span class="warn">Discontinued: ${esc(m.dis)}</span>`:''}${m.src?` · <a href="${esc(m.src)}" target="_blank" rel="noopener">spec source</a>`:''}. Add or import your own projectors and lenses in Catalog → My equipment.`));
  const pos=sec('Position & aim');const g2=el('div','grid3');
  g2.append(fld('X',num(p,'x',{min:-500,max:1500})),fld('Z',num(p,'z',{min:-500,max:1500})),fld('Height above ground',num(p,'h',{min:-5,max:100})));
  if(S.mode==='theatre'&&S.th.bal)g2.append(fld('Level',sel(p,'lvl',[['floor','House floor / stage'],['balcony','Balcony']],{on:'obj'})));
  const o=orientOf(m),ms=el('select');ms.id='f-'+p.id+'-mount';
  [['auto','Auto (pick for the target)'],...MOUNTS].forEach(([v,t])=>{const op=el('option');op.value=v;op.disabled=!mountOK(o,v);op.textContent=t+(mountOK(o,v)?'':' (not supported)');ms.append(op);});
  ms.value=p.autoMount?'auto':mountOf(p);
  ms.addEventListener('change',()=>{p.autoMount=ms.value==='auto';if(p.autoMount)applyAutoMount(p);else setMount(p,ms.value);changed('obj');render();});
  g2.append(fld('Mounting',ms,{wide:true}));
  const roll=num(p,'roll',{kind:'n',step:.5,min:-180,max:180,after:()=>{p.autoMount=false;ms.value=mountOf(p);}});
  g2.append(fld('Yaw °',num(p,'yaw',{kind:'n',step:.5,min:-360,max:360})),fld('Pitch °',num(p,'pitch',{kind:'n',step:.5,min:-90,max:90})),fld('Roll °',roll));
  /* shift is limited to the published range for this body and lens where we know it; trying to go past it flashes the alert */
  const ss=shiftSpec(m,lens),vr=ss?ss.v:[-150,150],hr=ss?ss.hr:[-100,100];
  const shV=num(p,'shiftV',{kind:'n',step:1,min:vr[0],max:vr[1],onClamp:()=>flashShift(p),after:()=>{if(clampShift(p,'v')){shV.value=p.shiftV;flashShift(p);}}}),
    shH=num(p,'shiftH',{kind:'n',step:1,min:hr[0],max:hr[1],onClamp:()=>flashShift(p),after:()=>{if(clampShift(p,'h')){shH.value=p.shiftH;flashShift(p);}}});if(ss){shV.disabled=!!ss.fixed;shH.disabled=!ss.h;}
  const rng=ss?(ss.fixed?' (fixed)':` (${+vr[0].toFixed(1)} to ${+vr[1].toFixed(1)})`):'';
  g2.append(fld('Lens shift V %'+rng,shV),fld('Lens shift H %'+(ss?(ss.h?` (${hRange(ss).replace(/%/g,'')})`:' (none)'):''),shH),fld('Light output %',num(p,'out',{kind:'n',step:1,min:1,max:100})));
  pos.append(g2);
  if(ss&&ss.fixed)pos.append(el('p','note',`Fixed lens offset${m.off!=null?` (${m.off}% projection offset)`:''}: the image centre sits ${ss.base}% of the image height above the lens axis (below it when hung upside down). There is no lens shift: “Place level for target” positions it the way it would be installed, while “Aim at target” tilts it instead (which adds keystone).`));
  else if(ss)pos.append(el('p','note',`Lens shift range: V ${ss.v[0]}% to ${ss.v[1]}%${ss.h?`, H ${hRange(ss)}`:', no horizontal shift'}${(ss.env==='diamond'||ss.circ)&&ss.h?`. V and H share one range${ss.circ?' (the image corners must stay inside the lens’s image circle)':''}: using H reduces the V available, and the other way round`:''}${m.mfr==='Christie'&&ss.h?'. Christie lists each axis with the other centred, so using both at full stretch may not be possible':''}. V is where the image centre sits above the lens axis, in % of image height (0 = centred).`));
  else pos.append(el('p','note','This lens’s shift range isn’t in the catalog, so shift isn’t limited. Check the lens spec.'));
  const sm=el('div','shiftmeter');sm.dataset.ro='pshift';pos.append(sm);
  const yn=v=>v===false?'<span class="bad">no</span>':v?'<span class="ok">yes</span>':'not listed';
  pos.append(el('p','note',o?`Mounting for the ${esc(m.name)}: ceiling ${yn(o.ceil)} · portrait ${yn(o.port)} · ${o.free?'any tilt (360°)':o.tilt===0?'no tilt':o.tilt!=null?`tilt up to ±${o.tilt}°`:'tilt limits not listed'}${o.roll!=null?` · side tilt ±${o.roll}°`:''}${o.note?'. '+esc(o.note):''}${o.est?' (estimated)':''}.`:`Mounting limits for the ${esc(m.name)} aren’t in the catalog; check the maker’s manual before hanging it upside down or on its side.`));
  pos.append(el('p','note','Auto mounting turns the projector portrait for a tall target and hangs it upside down when its lens is above the image, if this model allows it; it re-checks when you move the projector or use Fit to target. Yaw 0° points toward the front (−Z). Pitch is positive upward; −90° points straight down for floor projection. Roll fine-tunes the mount.'));
  const g3=el('div','grid2');
  g3.append(fld('Content aspect',sel(p,'content',[['native','Native chip'],['1.78','16:9'],['1.6','16:10'],['1.33','4:3'],['1.85','1.85:1 flat'],['2.39','2.39:1 scope'],['1','1:1'],['0.5625','9:16 portrait'],['3.56','32:9']],{})),
    fld('Target surface',sel(p,'target',[['auto','Whatever the beam hits'],...S.screens.map(s=>[s.id,s.name])],{})));
  pos.append(g3);
  pos.append(chk(p,'on','Projector on',{on:'obj'}));
  const fit=sec('Fit to target');
  fit.append(el('p','note','Uses the target surface, or the first screen if set to “whatever the beam hits”. “Place level for target” sets the projector level and square to the surface, at the distance that fills it and the height its lens offset needs, which is how short-throw and ultra-short-throw projectors are installed.'));
  const r=el('div','row');
  r.append(btn('Aim at target',()=>{fitProj(p,'aim');}),btn('Zoom to fill',()=>{fitProj(p,'fill');}),btn('Zoom to fit inside',()=>{fitProj(p,'fit');}),btn('Move to fill distance',()=>{fitProj(p,'move');}),btn('Place level for target',()=>{fitProj(p,'place');}));
  fit.append(r);
  const out=el('dl','readout');out.dataset.ro='pread';fit.append(out);
  const pv=el('p','verdict');pv.dataset.ro='pverdict';e.append(pv);
  const lmn=el('p','note');lmn.dataset.ro='plm';fit.append(lmn);
  const w=el('ul','msgs');w.dataset.ro='pwarn';fit.append(w);
  const sug=el('div','sec');sug.dataset.ro='psug';fit.append(sug);
  sug.addEventListener('click',e=>{const b=e.target.closest('[data-use-model]');if(!b)return;p.model=b.dataset.useModel;p.lens=b.dataset.useLens;
    p.shiftV=restShift(modelOf(p),lensOf(p));p.shiftH=0;fitProj(p,'fill');toast(`${p.name}: ${modelOf(p).name} with ${lensOf(p).name.split(' (')[0]}, aimed and zoomed to fill.`);});
  const dm=sec('Dimensions');
  dm.append(el('p','note','All measurements are taken from the center of the projector body. Distances run along the floor plan: square to each screen face, and straight to the walls. Left and right of a screen centre are as seen facing the screen. Height is above the floor, not the stage deck.'));
  const dro=el('dl','readout');dro.dataset.ro='pdim';dm.append(dro);
  const ct=sec('Artwork');const im=p.img,ci=im&&IMGS[im.key];
  if(im){const r2=el('div','row');r2.style.flexWrap='nowrap';if(ci){const t=el('img');t.src=ci.thumb;t.alt='';t.style.cssText='width:96px;height:auto;border:1px solid var(--line);border-radius:4px';r2.append(t);}
    r2.append(el('div','note',`${esc(im.name)} · ${im.w} × ${im.h} px${ci===false?' · <b>not in this browser</b>, choose it again':ci===null?' · loading…':''}`));ct.append(r2);}
  const fi=el('input');fi.type='file';fi.accept=IMG_ACCEPT;fi.id='f-'+p.id+'-img';fi.addEventListener('change',()=>{const f=fi.files[0];if(f)setContent(p,f);});
  const fl=el('label','fld wide');fl.append(el('span','',im?'Replace artwork':'Choose artwork (JPG, PNG, WebP)'),fi);ct.append(fl);
  /* drop an image anywhere on this section */
  ct.addEventListener('dragover',e=>{if([...e.dataTransfer.types].includes('Files')){e.preventDefault();ct.classList.add('drop');}});
  ct.addEventListener('dragleave',e=>{if(!ct.contains(e.relatedTarget))ct.classList.remove('drop');});
  ct.addEventListener('drop',e=>{e.preventDefault();ct.classList.remove('drop');const f=e.dataTransfer.files[0];if(f)setContent(p,f);});
  if(im)ct.append(btn('Remove image',()=>{const o=p.img;p.img=null;dropImg(o);changed();render();}));
  ct.append(el('p','note','Drop an image here or choose a file. Show it with Show → Content preview; it also appears on the proposal sheet. The picture fills the projector’s content area without stretching (upside-down hangs are turned upright). Its brightness follows the light that actually lands, with the target luminance as full white. Transparent areas project as black. Images are kept in this browser, not in the plan code.'));
  const kss=sec('Keystone');
  kss.append(chk(p,'ks','Apply keystone correction',{on:'obj'}));
  const kro=el('dl','readout');kro.dataset.ro='ksro';kss.append(kro);
  kss.append(el('p','note','Keystone correction is digital: it squeezes the picture on the chip so it lands square, which costs pixels, and it can’t fix the far side being dimmer. Lens shift moves the picture without losing anything, so level the projector and use shift first where the lens allows it.'));
  panel.append(e,pos,kss,ct,fit,dm);
}
/* ---------- lens and projector suggestions for where the projector stands now ---------- */
/* fill ratio for a body: content-area fraction of the raster (as in prep) sets how wide the image must be */
function needFor(m,p,s,dist){const asp=m.rw/m.rh,ca=p.content==='native'?asp:(aspectVal(p.content)||asp);
  const kw=ca>=asp?1:ca/asp,kh=ca>=asp?1/ca:1/asp;return dist/Math.max(chordOf(s)/kw,chordHOf(s)/kh);}
const SUG_TOL=.01;
function reaches(r,need){return need>=r[0]*(1-SUG_TOL)&&need<=r[1]*(1+SUG_TOL);}
function lensSuggest(p,s){const m=modelOf(p),dist=screenWorld(s,.5,.5).p.distanceTo(lensPos(p)),need=needFor(m,p,s,dist);
  const lname=(l,r)=>{const n=esc(l.name.split(' (')[0]);return /:1/.test(n)?n:`${n} (${r[0]===r[1]?r[0]:r[0]+'–'+r[1]}:1)`;};
  const useBtn=(mid,lid,t)=>`<button type="button" class="btn sm" data-use-model="${esc(mid)}" data-use-lens="${esc(lid)}">${t}</button>`;
  let h=`<p class="note">At ${fmtLen(dist)} from ${esc(s.name)}, filling it needs <b class="mono">${need.toFixed(2)}:1</b>.</p>`;
  const own=lensesFor(m).filter(l=>!l.custom).map(l=>({l,r:lensRangeFor(l,m,p)}));const fits=own.filter(o=>reaches(o.r,need));
  if(fits.length)return h+`<p class="note">Lenses for the ${esc(m.name)} that reach it from here:</p><div class="row">${fits.map(o=>useBtn(m.id,o.l.id,`${o.l.id===p.lens?'✓ ':''}${esc(o.l.name.split(' (')[0])}`)).join('')}</div>`;
  /* nearest lens for this body, and the distance it would need */
  const k=dist/need;let near=null,nd=Infinity;
  for(const o of own){const g=need<o.r[0]?o.r[0]/need:need/o.r[1];if(g<nd){nd=g;near=o;}}
  h+=`<p class="note">No lens for the ${esc(m.name)} reaches that.${near?` Closest: ${lname(near.l,near.r)}, which fills it from <b>${fmtLen(near.r[0]*k)}${near.r[0]===near.r[1]?'':' – '+fmtLen(near.r[1]*k)}</b> away.`:''}</p>`;
  /* comparable bodies (similar lumens) with a catalog lens that reaches it from this spot */
  const lm0=+m.lm||1;const alt=[];
  for(const [lo,hi] of [[.7,1.45],[.5,2]]){alt.length=0;
    for(const c of MODELS){if(c.custom||c.id===m.id||c.lm<lm0*lo||c.lm>lm0*hi)continue;const nc=needFor(c,p,s,dist);
      let best=null,bs=Infinity;for(const l of lensesFor(c)){if(l.custom||l.user)continue;const r=lensRangeFor(l,c,p);if(!reaches(r,nc))continue;
        const sc=Math.abs(nc-(r[0]+r[1])/2)/((r[1]-r[0])/2+.05);if(sc<bs){bs=sc;best={l,r};}}
      if(best)alt.push({c,...best,d:Math.abs(Math.log(c.lm/lm0))+(c.mfr===m.mfr?0:.05)});}
    if(alt.length>=3)break;}
  alt.sort((a,b)=>a.d-b.d);
  if(!alt.length)return h+`<p class="note">Nothing in the catalog with similar brightness reaches it from here. Move the projector${near?` to about ${fmtLen((near.r[0]+near.r[1])/2*k)} away`:''} or add your own lens in Catalog → My equipment.</p>`;
  return h+`<p class="note">Projectors of similar brightness (the ${esc(m.name)} is ${lm0.toLocaleString()} lm) that fill it from this spot:</p><div class="sugl">${alt.slice(0,6).map(a=>`<div class="row">${useBtn(a.c.id,a.l.id,'Use')}<span><b>${esc(a.c.mfr)} ${esc(a.c.name)}</b> · ${a.c.lm.toLocaleString()} lm · ${lname(a.l,a.r)}</span></div>`).join('')}</div>`;}
function targetScreen(p){if(p.target!=='auto'){const s=S.screens.find(s=>s.id===p.target);if(s)return s;}const st=stats.proj[p.id];if(st&&st.tgt&&st.tgt.kind==='screen')return st.tgt.ref;return S.screens[0]||null;}
function fitProj(p,mode){
  const s=targetScreen(p);if(!s){toast('Add a screen first');return;}
  if(p.autoMount)applyAutoMount(p,true);
  const c=screenWorld(s,.5,.5).p;
  /* place: level and square to the target, at the distance that fills it and the height its offset needs (how ST / UST units are installed) */
  if(mode==='place'){const n=screenWorld(s,.5,.5).n;const nh=V(n.x,0,n.z);if(nh.lengthSq()<1e-6){toast('The target faces up or down. Use “Aim at target” instead.');return;}nh.normalize();
    const L0=lensPos(p);if(L0.clone().sub(c).dot(nh)<0)nh.negate();
    p.yaw=+(Math.atan2(nh.x,nh.z)/D2R).toFixed(2);p.pitch=0;p.shiftH=0;p.shiftV=restShift(modelOf(p),lensOf(p));
    const q=prep().find(x=>x.p===p);const D=Math.max(chordOf(s)/q.Wc,chordHOf(s)/q.Hc);const B=projBasis(p);const L=c.clone().addScaledVector(nh,D).addScaledVector(B.r,-q.cx*D).addScaledVector(B.u,-q.cy*D);
    p.x=+L.x.toFixed(3);p.z=+L.z.toFixed(3);p.h=+(L.y-baseAt(L.x,L.z,p.lvl)).toFixed(3);
    if(p.h<0)toast(`Level, ${p.name} would need its lens ${fmtLen(-p.h)} below the floor. ${mountOK(orientOf(modelOf(p)),'ceiling')?'Set Mounting to Ceiling':'Pick a projector that can hang upside down'} or use a smaller image.`);
    changed('obj');render();return;}
  if(mode==='aim'||mode==='fill'||mode==='fit'||mode==='move'){const L=lensPos(p);const d=c.clone().sub(L);p.yaw=+(Math.atan2(-d.x,-d.z)/D2R).toFixed(2);p.pitch=+(Math.atan2(d.y,Math.hypot(d.x,d.z))/D2R).toFixed(2);const ss=shiftSpec(modelOf(p),lensOf(p));p.shiftV=ss?clamp(0,ss.v[0],ss.v[1]):0;p.shiftH=0;}
  if(mode!=='aim'){
    const q=prep().find(x=>x.p===p);const kw=q.Wc/q.W1,kh=q.Hc/q.W1;const sw=chordOf(s),sh=chordHOf(s);const L=lensPos(p);let dist=c.distanceTo(L);
    const qf=Math.max(sw/kw,sh/kh),qi=Math.min(sw/kw,sh/kh);
    if(mode==='move'){const tr=q.tr;const need=tr*qf;const dir=L.clone().sub(c).normalize();const nl=c.clone().add(dir.multiplyScalar(need));p.x=+nl.x.toFixed(3);p.z=+nl.z.toFixed(3);p.h=+(nl.y-groundY(nl.x,nl.z)).toFixed(3);}
    else{const tr=dist/(mode==='fill'?qf:qi);const [a,b]=lensRange(p);if(b>a)p.zoom=clamp((tr-a)/(b-a),0,1);if(tr<a-1e-3||tr>b+1e-3)toast(`Needs throw ratio ${tr.toFixed(2)}:1; this lens covers ${a}–${b}:1. See lens suggestions below.`);}
  }
  /* an offset the lens can't shift away throws the image centre off the lens axis: tilt so the centre, not the axis, lands on the target */
  if(p.shiftV&&mode!=='move'){const q=prep().find(x=>x.p===p),t=Math.atan(q.cy)/D2R;p.pitch=+(p.pitch-t*Math.cos(p.roll*D2R)).toFixed(2);p.yaw=+(p.yaw-t*Math.sin(p.roll*D2R)).toFixed(2);}
  changed('obj');render();
}

/* ---------- Screens ---------- */
const ASPECTS=[['16:9','16:9'],['16:10','16:10'],['4:3','4:3'],['1.85:1','1.85:1'],['2.39:1','2.39:1'],['1:1','1:1'],['9:16','9:16'],['32:9','32:9'],['3:1','3:1'],['2:1','2:1'],['custom','Custom (free)']];
function renderScr(){
  const s=sec('Screens & surfaces',[btn('+ Flat',()=>addScreen('flat')),btn('+ Curved',()=>addScreen('curved'))]);
  const list=el('div','list');
  S.screens.forEach(x=>{const it=el('button','item');it.type='button';it.setAttribute('aria-current',S.sel&&S.sel.id===x.id?'true':'false');const d=el('span','dot');d.style.background='var(--screen-base)';d.style.border='1px solid var(--edge)';
    const mid=el('div');mid.style.minWidth='0';mid.append(el('div','nm',esc(x.name)),el('div','sub',`${x.type==='curved'?(x.convex?'Convex':'Curved')+{h:'',v:' top–bottom',both:' dish'}[bendOf(x)]+' R '+fmtLen(x.R,1)+' · ':''}${fmtLen(x.w,1)} × ${fmtLen(x.h,1)} · gain ${x.gain}`));
    const ro=el('div','ro');ro.dataset.ro='slist-'+x.id;it.append(d,mid,ro);it.addEventListener('click',()=>select('scr',x.id));list.append(it);});
  if(!S.screens.length)list.append(el('p','note','No screens. Room walls and floor still receive light; add a screen to get per-screen readings.'));
  s.append(list);panel.append(s);
  const x=S.sel&&S.sel.kind==='scr'&&S.screens.find(a=>a.id===S.sel.id);if(!x)return;
  const e=sec(x.name,[btn('Duplicate',()=>{const c=JSON.parse(JSON.stringify(x));c.id=uid('s');c.name=x.name+' copy';c.x+=1;S.screens.push(c);S.sel={kind:'scr',id:c.id};changed('surf');render();}),btn('Delete',()=>{S.screens=S.screens.filter(a=>a!==x);S.projectors.forEach(p=>{if(p.target===x.id)p.target='auto';});S.sel=null;changed('surf');render();},'btn sm danger')]);
  const g=el('div','grid2');const nm=el('input');nm.type='text';nm.id='f-'+x.id+'-name';nm.value=x.name;nm.addEventListener('input',()=>{x.name=nm.value;changed();});
  g.append(fld('Name',nm),fld('Shape',sel(x,'type',[['flat','Flat'],['curved','Curved']],{on:'surf',after:()=>render()})));
  const syncH=()=>{const a=aspectVal(x.aspect);if(a)x.h=+(x.w/a).toFixed(3);};
  const hIn=num(x,'h',{min:.1,max:300,on:'surf',after:()=>{x.aspect='custom';const sl=$('#f-'+x.id+'-aspect');if(sl)sl.value='custom';}});
  const bd=bendOf(x);g.append(fld(bd==='h'||bd==='both'?'Width (along arc)':'Width',num(x,'w',{min:.1,max:2000,on:'surf',after:()=>{syncH();hIn.value=+toD(x.h).toFixed(3);}})),fld(bd==='v'||bd==='both'?'Height (along arc)':'Height',hIn));
  g.append(fld('Aspect ratio',sel(x,'aspect',ASPECTS,{on:'surf',after:()=>{syncH();render();}})),fld('Screen gain',num(x,'gain',{kind:'n',step:.05,min:.05,max:5,on:'surf'})));
  g.append(fld(`Cost (${S.currency||'$'}, optional)`,costIn(x)));
  if(x.type==='curved'){if(!x.bend)x.bend='h';g.append(fld('Curves',sel(x,'bend',[['h','Left to right'],['v','Top to bottom'],['both','Both ways (dish)']],{on:'surf',after:()=>render()})),fld('Radius',num(x,'R',{min:.3,max:500,on:'surf'}),{ro:'arc'}),fld('Curve',sel(x,'convex',[['false','Concave (wraps viewer)'],['true','Convex (bulges out)']],{on:'surf',after:()=>{x.convex=x.convex==='true'||x.convex===true;}})));
    if(bd!=='v'){/* toggle: going full remembers the width and aspect so switching back restores them */
      const isFull=x.w>=2*PI*x.R-1e-3;const full=btn(isFull?'Full 360° (click to undo)':'Make full 360°',()=>{
        if(isFull){x.w=x.prevW&&x.prevW<2*PI*x.R-1e-3?x.prevW:+(PI*x.R/2).toFixed(3);x.aspect=x.prevAspect||'custom';delete x.prevW;delete x.prevAspect;}
        else{x.prevW=x.w;x.prevAspect=x.aspect;x.w=+(2*PI*x.R).toFixed(3);x.aspect='custom';}
        changed('surf');render();});full.setAttribute('aria-pressed',isFull?'true':'false');const fw=el('div','fld wide');fw.append(full);g.append(fw);}}
  e.append(g);
  const pos=sec('Placement');const g2=el('div','grid3');
  g2.append(fld('X (centre)',num(x,'x',{min:-500,max:1500,on:'surf'})),fld('Z',num(x,'z',{min:-500,max:1500,on:'surf'})),fld('Bottom above ground',num(x,'elev',{min:-10,max:200,on:'surf'})));
  g2.append(fld('Facing (yaw °)',num(x,'yaw',{kind:'n',step:1,min:-360,max:360,on:'surf'})),fld('Tilt °',num(x,'tilt',{kind:'n',step:1,min:-90,max:90,on:'surf'})));
  pos.append(g2);
  pos.append(chk(x,'rear','Rear-projection screen (lit from behind counts)',{on:'surf'}));
  const r=el('div','row');const W=siteDims();
  r.append(btn('On front wall',()=>{x.z=.05;x.yaw=0;x.tilt=0;changed('surf');render();}),btn('On left wall',()=>{x.x=.05;x.yaw=90;x.tilt=0;changed('surf');render();}),btn('On right wall',()=>{x.x=W.W-.05;x.yaw=-90;x.tilt=0;changed('surf');render();}),btn('Lay flat on floor',()=>{x.tilt=-90;x.elev=.01;changed('surf');render();}));
  pos.append(r);
  pos.append(el('p','note','Yaw 0° faces +Z (toward the audience from the front wall). Tilt rotates about the bottom edge; −90° lays the surface on the floor. Concave curves wrap toward the side the screen faces. Curves sets the direction: left to right, top to bottom (the top and bottom edges come toward you), or both ways as a dish. Widen a left-to-right curve to 2πR for a full panorama.'));
  const sv=el('p','verdict');sv.dataset.ro='sverdict';pos.append(sv);
  const out=el('dl','readout');out.dataset.ro='sread';pos.append(out);
  const w=el('ul','msgs');w.dataset.ro='swarn';pos.append(w);
  panel.append(e,pos);
}
function addScreen(type){const {W}=siteDims();const sc=newScreen(type==='curved'?{type:'curved',w:10,h:3.5,aspect:'custom',R:7,x:W/2,z:.6}:{x:W/2});S.screens.push(sc);S.sel={kind:'scr',id:sc.id};changed('surf');render();}

/* ---------- People ---------- */
function typeOptions(){const g={};Object.entries(PT).forEach(([k,v])=>{(g[v.g]=g[v.g]||[]).push([k,v.label]);});return Object.entries(g).map(([group,items])=>({group,items}));}
function stageAnchor(){const sc=S.screens[0];const {W,L}=siteDims();if(sc){const yw=sc.yaw*D2R;return {x:sc.x,z:sc.z,yaw:sc.yaw,c:Math.cos(yw),s:Math.sin(yw)};}return {x:W/2,z:0,yaw:0,c:1,s:0};}
function stagePt(A,lx,lz){const {W,L}=siteDims();return {x:+clamp(A.x+lx*A.c+lz*A.s,0,W).toFixed(3),z:+clamp(A.z-lx*A.s+lz*A.c,0,L).toFixed(3)};}
function addBand(){const dr=placeBand();S.sel={kind:'rsr',id:dr.id};changed('surf');render();
  toast('Added a 5-piece band on two risers in front of '+(S.screens[0]?S.screens[0].name:'the front wall')+'.');}
function placeBand(){
  const A=stageAnchor();if(!Array.isArray(S.risers))S.risers=[];
  const dr=newRiser({name:'Drum riser',w:2.44,d:2.44,h:.6,yaw:A.yaw,...stagePt(A,0,1.9)});
  const kr=newRiser({name:'Keys riser',w:2.44,d:1.22,h:.4,yaw:A.yaw,...stagePt(A,3.0,2.3)});
  S.risers.push(dr,kr);
  const band=[['drums',0,1.75],['keys',3.0,2.25],['guitar',-2.8,3.4],['bass',1.5,3.7],['vocal',0,4.7]];
  band.forEach(([t,lx,lz])=>{S.people.push(newPerson({type:t,yaw:A.yaw,...stagePt(A,lx,lz)}));});
  return dr;
}
/* ---------- crowd areas: drag a rectangle on the floor and it fills with people at a building-code density ---------- */
/* IBC 2021 Table 1004.5 occupant load factors, net floor area per person (sq ft); 'loose' is a comfortable crowd, not a code figure.
   r = seat spacing across ÷ row spacing, j = how far each person wanders from their spot (fraction of the spacing) */
const CROWD_DENS={
  standing:[['code','Standing space: code maximum (5 sq ft each)',5,1,.35],['loose','Loose standing crowd (10 sq ft each, not a code figure)',10,1,.4]],
  seated:[['code','Chairs in rows: code maximum (7 sq ft each)',7,.4,.05],['tables','Tables and chairs (15 sq ft each)',15,1,.25]]};
const CROWD_FACE={N:[0,-1],S:[0,1],E:[1,0],W:[-1,0]};
function faceOptions(){const w=wallNames();return [['screen','Toward the nearest screen'],['N',`North: toward the ${w.front}`],['S',`South: toward the ${w.back}`],['E',`East: toward the ${w.right}`],['W',`West: toward the ${w.left}`],['random','Random: everyone their own way']];}
let crowdTool=null,crowdDrag=null,crowdSel=null;
function newCrowd(kind,over={}){const n=(S.crowds||[]).filter(c=>c.kind===kind).length+1;
  return Object.assign({id:uid('c'),name:`${kind==='seated'?'Seated':'Standing'} area ${n}`,kind,density:'code',face:'screen',cx:0,cz:0,w:4,d:3,seed:Math.floor(Math.random()*1e9)},over);}
function crowdDens(c){const list=CROWD_DENS[c.kind]||CROWD_DENS.standing;return list.find(x=>x[0]===c.density)||list[0];}
function crowdCount(c){return Math.floor(c.w*c.d*FT*FT/crowdDens(c)[2]);}
function crowdOf(h){return h.aud&&String(h.aud).startsWith('c:')?(S.crowds||[]).find(c=>'c:'+c.id===h.aud)||null:null;}
/* seeded random numbers, so an area keeps its layout until it is reshuffled */
function rng(seed){let a=seed>>>0;return ()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;};}
/* replace the area's people: a grid sized to the code count, front rows (nearest the screen) filled first, each person facing the
   nearest screen with a little variety, and adult statures from about 5 ft to 6 ft 5 in (mean 5 ft 7 in) */
function genCrowd(c){S.people=S.people.filter(h=>h.aud!=='c:'+c.id);const N=crowdCount(c);if(!N)return 0;const R=rng(c.seed),gauss=()=>{let u=0;for(let k=0;k<6;k++)u+=R();return (u-3)/Math.sqrt(.5);};
  /* facing: the nearest screen, a compass direction on the plan (N = toward the front wall, the top of the Top view), or everyone their own way */
  const face=c.face||'screen',rand=face==='random';let fx=0,fz=-1;
  if(face==='screen'){let bd=Infinity;S.screens.forEach(s=>{const p=screenWorld(s,.5,.5).p,dd=Math.hypot(p.x-c.cx,p.z-c.cz);if(dd<bd){bd=dd;fx=p.x-c.cx;fz=p.z-c.cz;}});}
  else if(CROWD_FACE[face])[fx,fz]=CROWD_FACE[face];
  const yaw=Math.atan2(fx,fz)/D2R,acrossX=Math.abs(fz)>=Math.abs(fx);
  const A=acrossX?c.w:c.d,B=acrossX?c.d:c.w,[,,,ratio,jit]=crowdDens(c);
  const sa=Math.sqrt(A*B/N*ratio),cols=clamp(Math.round(A/sa),1,N),rows=Math.ceil(N/cols),ca=A/cols,cb=B/rows;
  /* rows run from the side facing the screen backwards */
  const toward=acrossX?Math.sign(fz)||-1:Math.sign(fx)||-1,seated=c.kind==='seated';
  for(let k=0;k<N;k++){const r=Math.floor(k/cols),q=k%cols,inRow=Math.min(cols,N-r*cols),off=(cols-inRow)*ca/2;
    const a=-A/2+off+(q+.5)*ca+(R()-.5)*2*jit*ca,b=toward*(B/2-(r+.5)*cb)+(R()-.5)*2*jit*cb;
    const x=+(c.cx+(acrossX?a:b)).toFixed(3),z=+(c.cz+(acrossX?b:a)).toFixed(3),stature=clamp(1.70+.09*gauss(),1.52,1.96);
    const lvl=S.mode==='theatre'&&S.th.bal&&onBalcony(x,z,'balcony')?'balcony':'floor';
    S.people.push(newPerson({type:seated?'chair':'standing',x,z,lvl,aud:'c:'+c.id,yaw:+(rand?R()*360-180:yaw+(R()-.5)*(seated?14:50)).toFixed(1),
      hh:+(seated?PT.chair.h*stature/1.75:stature).toFixed(3)}));}
  return N;}
function regenCrowd(c){genCrowd(c);changed('obj');render();}
function deleteCrowd(c){S.people=S.people.filter(h=>h.aud!=='c:'+c.id);S.crowds=S.crowds.filter(x=>x!==c);if(crowdSel===c.id)crowdSel=null;if(S.sel&&S.sel.kind==='ppl'&&!S.people.some(h=>h.id===S.sel.id))S.sel=null;changed('obj');render();}

/* drawing: the floor point under the cursor (stage decks, rakes and slopes included) */
function floorPick(e){setMouse(e);const hit=castRay(ray.ray.origin,ray.ray.direction,surfaces.filter(s=>!s.isModel).map(s=>s.mesh));
  if(hit&&hit.n.y>.6)return hit.point.clone();const p=V();return ray.ray.intersectPlane(S.mode==='outdoor'?groundPlane():new THREE.Plane(V(0,1,0),0),p)?p:null;}
const CROWD_HINT=k=>`Drag a rectangle on the floor for a ${k} area · Esc to cancel`;
function setCrowdTool(kind){crowdTool=kind;crowdDrag=null;if(kind){if(measTool)setMeasTool(false);if(guideTool)setGuideTool(false);}
  renderer.domElement.style.cursor=kind?'crosshair':'';$('#hint').textContent=kind?CROWD_HINT(kind):'Drag objects to move them · drag space to orbit · WASD to walk, Q/E down/up, Shift for faster';}
function crowdRect(d){const {W,L}=siteDims(),walled=S.mode==='indoor'||S.mode==='theatre',cl=(v,m)=>walled?clamp(v,0,m):v;
  const x0=cl(Math.min(d.a.x,d.b.x),W),x1=cl(Math.max(d.a.x,d.b.x),W),z0=cl(Math.min(d.a.z,d.b.z),L),z1=cl(Math.max(d.a.z,d.b.z),L);
  return {cx:(x0+x1)/2,cz:(z0+z1)/2,w:x1-x0,d:z1-z0};}
function crowdDown(e){const p=floorPick(e);if(!p){toast('Drag on the floor.');return;}crowdDrag={a:p,b:p.clone()};controls.enabled=false;renderer.domElement.setPointerCapture(e.pointerId);}
function crowdMove(e){if(!crowdDrag)return;const p=floorPick(e);if(p)crowdDrag.b=p;}
function crowdUp(){if(!crowdDrag)return;const r=crowdRect(crowdDrag),kind=crowdTool;crowdDrag=null;controls.enabled=camMode==='orbit'||camMode==='top';
  if(r.w<.6||r.d<.6){toast('Drag a bigger rectangle: at least 2 × 2 ft.');return;}
  const c=newCrowd(kind,{cx:+r.cx.toFixed(3),cz:+r.cz.toFixed(3),w:+r.w.toFixed(3),d:+r.d.toFixed(3)});S.crowds.push(c);const n=genCrowd(c);
  setCrowdTool(null);crowdSel=c.id;S.sel=null;changed('obj');if(tab!=='ppl')setTab('ppl');else render();
  toast(n?`${c.name}: ${n} ${kind==='seated'?'seated':'standing'} people`:'That area is too small for anyone at this density.');}
window.addEventListener('keydown',e=>{if(!crowdTool||typing(e)||e.key!=='Escape')return;if(crowdDrag){crowdDrag=null;controls.enabled=camMode==='orbit'||camMode==='top';}else setCrowdTool(null);e.preventDefault();});
/* outlines: the one being drawn, and every area while the People tab is open (the selected one brighter) */
function crowdOutline(seg,r,col){const pts=[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]].map(([u,v])=>[r.cx+u*r.w/2,r.cz+v*r.d/2]),n=12;
  for(let i=0;i<4;i++)for(let k=0;k<n;k++){const P=(t)=>{const x=pts[i][0]+(pts[i+1][0]-pts[i][0])*t,z=pts[i][1]+(pts[i+1][1]-pts[i][1])*t;return V(x,groundY(x,z)+.03,z);};seg(P(k/n),P((k+1)/n),col);}}
function crowdSegs(seg){if(camMode==='pov')return;if(crowdDrag)crowdOutline(seg,crowdRect(crowdDrag),TC['--accent']);
  if(tab==='ppl')(S.crowds||[]).forEach(c=>crowdOutline(seg,c,c.id===crowdSel?TC['--accent']:TC['--edge']));}
function crowdLabels(items){if(camMode==='pov')return;
  if(crowdDrag){const r=crowdRect(crowdDrag),c={kind:crowdTool,density:'code',w:r.w,d:r.d};
    items.push({id:'c:draw',dist:true,pos:V(r.cx,groundY(r.cx,r.cz)+.05,r.cz),h:`<span class="mv">${fmtLen(r.w,1)} × ${fmtLen(r.d,1)}</span><i class="d">${crowdCount(c)} ${crowdTool} · ${crowdDens(c)[2]} sq ft each</i>`});}
  if(tab==='ppl')(S.crowds||[]).forEach(c=>items.push({id:'c:'+c.id,dist:true,cls:'ctag',sel:c.id===crowdSel,pos:V(c.cx,groundY(c.cx,c.cz)+.05,c.cz),h:`<i class="d">${esc(c.name)}</i>${S.people.filter(h=>h.aud==='c:'+c.id).length} people`}));}
labelsEl.addEventListener('pointerdown',e=>{const t=e.target.closest('.ctag');if(!t)return;e.stopPropagation();e.preventDefault();crowdSel=t.dataset.id.slice(2);S.sel=null;render();});
/* warnings: people in an area are reported together, one line per area */
function shadowGroups(st){const out=[],by={};if(!st||!st.shadowBy)return out;
  S.people.forEach((h,i)=>{const n=st.shadowBy[i];if(!n)return;const c=crowdOf(h);if(!c){out.push({t:personLabel(h,i),n,k:0});return;}const g=by[c.id]||(by[c.id]={t:c.name,n:0,k:0});g.n+=n;g.k++;});
  return out.concat(Object.values(by));}
function shadowText(g,x,N){return g.k?`${g.k} ${g.k===1?'person':'people'} in ${g.t} cast shadows on ${x.name} (up to ${pct(Math.min(1,g.n/N))} of it).`:`${g.t} casts a shadow on ${x.name} (${pct(g.n/N)} of its area).`;}
function renderCrowds(){
  const s=sec('Crowd areas',[btn('+ Standing area',()=>setCrowdTool('standing')),btn('+ Seated area',()=>setCrowdTool('seated'))]);
  s.append(el('p','note','Click a button, then drag a rectangle on the floor. It fills with people at the occupant load allowed by the building code (IBC Table 1004.5, net floor area): 5 sq ft each standing, 7 sq ft each on chairs, 15 sq ft at tables and chairs. Heights vary across adult sizes. Everyone faces the nearest screen unless you pick a compass direction (north is the top of the Top view) or Random, where each person faces their own way, as in an installation. Check your local code and fire marshal for the real limit.'));
  const list=el('div','list');
  (S.crowds||[]).forEach(c=>{const it=el('button','item');it.type='button';it.setAttribute('aria-current',c.id===crowdSel?'true':'false');const d=el('span','dot');d.style.background='var(--person)';
    const n=S.people.filter(h=>h.aud==='c:'+c.id).length,mid=el('div');mid.style.minWidth='0';
    mid.append(el('div','nm',esc(c.name)),el('div','sub',`${n} ${c.kind} · ${fmtLen(c.w,1)} × ${fmtLen(c.d,1)} · ${crowdDens(c)[2]} sq ft each · ${{screen:'facing screen',N:'facing N',S:'facing S',E:'facing E',W:'facing W',random:'random facing'}[c.face||'screen']}`));
    it.append(d,mid,el('div','ro'));it.addEventListener('click',()=>{crowdSel=c.id===crowdSel?null:c.id;render();});list.append(it);});
  if(!(S.crowds||[]).length)list.append(el('p','note','No crowd areas yet.'));
  s.append(list);panel.append(s);
  const c=(S.crowds||[]).find(x=>x.id===crowdSel);if(!c)return;
  const e=sec(c.name,[btn('Reshuffle',()=>{c.seed=Math.floor(Math.random()*1e9);regenCrowd(c);}),btn('Delete',()=>deleteCrowd(c),'btn sm danger')]);
  const g=el('div','grid2');const nm=el('input');nm.type='text';nm.id='f-'+c.id+'-name';nm.value=c.name;nm.addEventListener('input',()=>{c.name=nm.value;save();});
  g.append(fld('Name',nm,{wide:true}),
    fld('People',sel(c,'kind',[['standing','Standing'],['seated','Seated']],{after:()=>{c.density='code';regenCrowd(c);}})),
    fld('Density',sel(c,'density',CROWD_DENS[c.kind].map(x=>[x[0],x[1]]),{after:()=>regenCrowd(c)})),
    fld('Facing',sel(c,'face',faceOptions(),{id:'f-'+c.id+'-face',after:()=>regenCrowd(c)}),{wide:true}),
    fld('Width (across)',num(c,'w',{min:.6,max:500,after:()=>genCrowd(c)})),fld('Depth (front to back)',num(c,'d',{min:.6,max:500,after:()=>genCrowd(c)})),
    fld('Centre X',num(c,'cx',{min:-500,max:1500,after:()=>genCrowd(c)})),fld('Centre Z',num(c,'cz',{min:-500,max:1500,after:()=>genCrowd(c)})));
  const area=c.w*c.d*FT*FT;
  e.append(g,el('p','note',`${area.toFixed(0)} sq ft ÷ ${crowdDens(c)[2]} sq ft per person = <b>${crowdCount(c)}</b> people. Moving or editing a single person in this area is kept until the area is changed or reshuffled.`));
  if(S.people.length>1000)e.append(el('p','note warn',`${S.people.length} people in the plan: brightness and shadow checks get slower with very large crowds.`));
  panel.append(e);}

function renderPpl(){
  const s=sec('People & performers');
  const g=el('div','row');const ty=el('select');ty.id='f-ppl-newtype';
  typeOptions().forEach(o=>{const og=el('optgroup');og.label=o.group;o.items.forEach(it=>{const op=el('option');op.value=it[0];op.textContent=it[1];og.append(op);});ty.append(og);});
  try{ty.value=localStorage.getItem('throwline:ptype')||'standing';}catch(e){}if(!ty.value)ty.value='standing';
  ty.addEventListener('change',()=>{try{localStorage.setItem('throwline:ptype',ty.value);}catch(e){}});
  const add=(n)=>{const {W,L}=siteDims();const ref=S.sel&&S.sel.kind==='ppl'&&S.people.find(h=>h.id===S.sel.id);const z=ref?ref.z:L*.5;const x0=ref?ref.x:W/2;const A=stageAnchor();let last;
    const yaw=PT[ty.value].g==='Musicians'?A.yaw:(ref?ref.yaw||0:0);
    for(let i=0;i<n;i++){const off=n===1?(ref?.8:0):(i-(n-1)/2)*.75;last=newPerson({type:ty.value,yaw,x:clamp(x0+off,0,W),z:clamp(n===1&&ref?z+.4:z,0,L)});S.people.push(last);}S.sel={kind:'ppl',id:last.id};changed('obj');render();};
  g.append(ty,btn('+ Add one',()=>add(1)),btn('+ Add row of 8',()=>add(8)),btn('Clear people',()=>{S.people=[];if(S.sel&&S.sel.kind==='ppl')S.sel=null;changed('obj');render();},'btn sm danger'));
  s.append(g);
  s.append(el('p','note','Bodies are capsules sized by posture; instruments (kit, guitar neck, mic stand, keyboard, cello, DJ booth) are added as extra shapes. Anything they block from a projector shows as a shadow on the surface. Performers face the direction set by “Facing”, and anyone standing on a riser is lifted to its top.'));
  const sum=el('ul','msgs');sum.dataset.ro='pplsum';s.append(sum);
  const list=el('div','list');
  S.people.forEach((h,i)=>{if(crowdOf(h))return;const it=el('button','item');it.type='button';it.setAttribute('aria-current',S.sel&&S.sel.id===h.id?'true':'false');const d=el('span','dot');d.style.background=PT[h.type]&&PT[h.type].g==='Musicians'?'var(--prop)':'var(--person)';
    const up=personBase(h)-groundY(h.x,h.z);
    const mid=el('div');mid.style.minWidth='0';mid.append(el('div','nm',esc(personLabel(h,i))),el('div','sub',`X ${fmtLen(h.x,1)} · Z ${fmtLen(h.z,1)} · ${fmtLen(personH(h),2)} tall${up>.01?` · on riser +${fmtLen(up,2)}`:''}`));const ro=el('div','ro');ro.dataset.ro='hlist-'+h.id;it.append(d,mid,ro);it.addEventListener('click',()=>select('ppl',h.id));list.append(it);});
  const inCrowds=S.people.filter(crowdOf).length;if(inCrowds)list.append(el('p','note',`Plus ${inCrowds} people in crowd areas (below).`));
  s.append(list);panel.append(s);
  renderCrowds();
  const h=S.sel&&S.sel.kind==='ppl'&&S.people.find(a=>a.id===S.sel.id);
  if(h){
    const e=sec(personLabel(h,S.people.indexOf(h)),[btn('View from here',()=>personView(h)),btn('Duplicate',()=>{const c={...h,id:uid('h'),x:h.x+.8};S.people.push(c);S.sel={kind:'ppl',id:c.id};changed('obj');render();}),btn('Delete',()=>{S.people=S.people.filter(a=>a!==h);S.sel=null;changed('obj');render();},'btn sm danger')]);
    const g2=el('div','grid2');g2.append(fld('Posture / role',sel(h,'type',typeOptions(),{after:()=>{h.hh=null;render();}})),fld('Height (top of head)',(()=>{const o={hh:personH(h),id:h.id};return num(o,'hh',{min:.3,max:3,after:()=>{h.hh=o.hh;}});})()));
    g2.append(fld('X',num(h,'x',{min:-500,max:1500})),fld('Z',num(h,'z',{min:-500,max:1500})),fld('Facing (yaw °)',num(h,'yaw',{kind:'n',step:5,min:-360,max:360})));
    if(S.mode==='theatre'&&S.th.bal)g2.append(fld('Level',sel(h,'lvl',[['floor','House floor / stage'],['balcony','Balcony']],{after:()=>render()})));
    e.append(g2);e.append(el('p','note','Facing 0° looks toward +Z (out from the front wall toward the audience). Use 180° for someone looking at the front-wall screen.'));panel.append(e);
  }
  const rs=sec('Stage risers',[btn('+ Add riser',()=>{const A=stageAnchor();const r=newRiser({yaw:A.yaw,...stagePt(A,0,2.5)});S.risers.push(r);S.sel={kind:'rsr',id:r.id};changed('surf');render();}),btn('+ Add band',addBand)]);
  rs.append(el('p','note','Risers block light, lift anyone standing on them, and receive projection on every face (their gain defaults to black stage carpet). “Add band” places a drum riser, a keys riser and a drummer, keyboardist, guitarist, bassist and vocalist in front of the first screen.'));
  const rl=el('div','list');
  (S.risers||[]).forEach(r=>{const it=el('button','item');it.type='button';it.setAttribute('aria-current',S.sel&&S.sel.id===r.id?'true':'false');const d=el('span','dot');d.style.background='var(--riser-base)';d.style.border='1px solid var(--edge)';
    const mid=el('div');mid.style.minWidth='0';mid.append(el('div','nm',esc(r.name)),el('div','sub',`${fmtLen(r.w,2)} × ${fmtLen(r.d,2)} · ${fmtLen(r.h,2)} high`));it.append(d,mid,el('div','ro',''));it.addEventListener('click',()=>select('rsr',r.id));rl.append(it);});
  if(!(S.risers||[]).length)rl.append(el('p','note','No risers in this plan.'));
  rs.append(rl);panel.append(rs);
  const r=S.sel&&S.sel.kind==='rsr'&&(S.risers||[]).find(a=>a.id===S.sel.id);
  if(r){
    const e=sec(r.name,[btn('Duplicate',()=>{const c={...r,id:uid('r'),name:r.name+' copy',x:r.x+r.w};S.risers.push(c);S.sel={kind:'rsr',id:c.id};changed('surf');render();}),btn('Delete',()=>{S.risers=S.risers.filter(a=>a!==r);S.sel=null;changed('surf');render();},'btn sm danger')]);
    const g3=el('div','grid2');const nm=el('input');nm.type='text';nm.id='f-'+r.id+'-name';nm.value=r.name;nm.addEventListener('input',()=>{r.name=nm.value;changed();});
    const sizeKey=RISER_SIZES.find(z=>z[0]!=='custom'&&z[0].split('x').map(Number).every((v,i)=>Math.abs(v-(i?r.d:r.w))<.005));const so={v:sizeKey?sizeKey[0]:'custom',id:r.id};
    const hk=RISER_H.find(z=>z[0]!=='custom'&&Math.abs(+z[0]-r.h)<.005);const ho={v:hk?hk[0]:'custom',id:r.id};
    g3.append(fld('Name',nm,{wide:true}),fld('Deck size',sel(so,'v',RISER_SIZES,{id:'f-'+r.id+'-size',on:'surf',after:()=>{if(so.v!=='custom'){const [w,d]=so.v.split('x').map(Number);r.w=w;r.d=d;render();}}})),fld('Height',sel(ho,'v',RISER_H,{id:'f-'+r.id+'-hset',on:'surf',after:()=>{if(ho.v!=='custom'){r.h=+ho.v;render();}}})));
    g3.append(fld('Width',num(r,'w',{min:.2,max:40,on:'surf'})),fld('Depth',num(r,'d',{min:.2,max:40,on:'surf'})),fld('Height',num(r,'h',{min:.05,max:5,on:'surf'})),fld('Surface gain',num(r,'gain',{kind:'n',step:.02,min:0,max:2,on:'surf'})));
    g3.append(fld('X (centre)',num(r,'x',{min:-500,max:1500,on:'surf'})),fld('Z (centre)',num(r,'z',{min:-500,max:1500,on:'surf'})),fld('Rotation °',num(r,'yaw',{kind:'n',step:5,min:-360,max:360,on:'surf'})));
    e.append(g3);
    const on=S.people.filter(h=>personBase(h)-groundY(h.x,h.z)>.01&&Math.abs(personBase(h)-(groundY(r.x,r.z)+r.h))<.005);
    e.append(el('p','note',on.length?`Standing on it: ${on.map(h=>esc(personLabel(h,S.people.indexOf(h)))).join(', ')}.`:'Nobody is standing on this riser.'));
    panel.append(e);
  }
}

/* ---------- Report ---------- */
function renderReport(){
  renderOptions();renderProposal();
  const s=sec('Screens',[btn('Copy report',copyReport)]);const w=el('div','tblwrap');w.dataset.ro='rscr';s.append(w);panel.append(s);
  const s2=sec('Projectors');const w2=el('div','tblwrap');w2.dataset.ro='rproj';s2.append(w2);panel.append(s2);
  if(S.guides.length){const sg=sec('Guides');const wg=el('div','tblwrap');
    wg.innerHTML=`<table><thead><tr><th>Guide</th><th>Runs</th><th>Position</th></tr></thead><tbody>${S.guides.map(g=>`<tr><td><span class="dot" style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${esc(g.color)};margin-right:6px"></span>${esc(g.name)}</td><td>${RUN_NAME[g.run]}</td><td>${esc(guideText(g))}</td></tr>`).join('')}</tbody></table>`;
    sg.append(wg);panel.append(sg);}
  if(S.measures.length){const sm=sec('Measurements',[btn('Clear all',()=>{S.measures=[];save();render();},'btn sm danger')]);const wm=el('div','tblwrap');
    wm.innerHTML=`<table><thead><tr><th>From</th><th>To</th><th>Distance</th><th>Along floor</th><th>Height</th></tr></thead><tbody>${S.measures.map(m=>{const a=endPos(m.a),b=endPos(m.b);if(!a||!b)return '';const q=measInfo(a,b);
      return `<tr><td>${esc(endName(m.a))}</td><td>${esc(endName(m.b))}</td><td class="n">${fmtLen(q.tot)}</td><td class="n">${fmtLen(q.plan)}</td><td class="n">${fmtLen(q.rise)}</td></tr>`;}).join('')}</tbody></table>`;
    sm.append(wm);panel.append(sm);}
  const s3=sec('Warnings');const w3=el('ul','msgs');w3.dataset.ro='rwarn';s3.append(w3);panel.append(s3);
  const s4=sec('How the numbers are made');s4.append(el('p','note',`Each surface point receives E = (lumens ÷ image area at 1 m) × cos(incidence) ÷ (axial distance² × cos(off-axis angle)), summed over every projector that reaches it without being blocked by a screen or a person. Luminance = E × gain ÷ π (nits); 1 fL = 3.426 nits. Lumens are spec values × lens factor × output % × derate. Contrast is (projected + ambient) ÷ ambient luminance. These are planning estimates: confirm lens choice and shift range with the Christie and Barco lens calculators before ordering.`));panel.append(s4);
}
function buildReportTables(){
  const rs=document.querySelector('[data-ro="rscr"]');if(rs){
    let h=`<table><thead><tr><th>Screen</th><th>Coverage</th><th>Average</th><th>Min–max</th><th>Uniformity</th><th>Blend overlap</th><th>Shadowed</th><th>Contrast</th><th>vs target</th></tr></thead><tbody>`;
    S.screens.forEach(x=>{const st=stats.scr[x.id];if(!st)return;const u=st.mx>0?st.mn/st.mx:0;const rating=st.avg>=S.target?'<span class="pill ok">Meets</span>':st.avg>=S.target*.7?'<span class="pill warn">Close</span>':'<span class="pill bad">Low</span>';
      h+=`<tr><td>${esc(x.name)}</td><td class="n">${pct(st.cov)}</td><td class="n">${fmtL(st.avg,x.gain)}</td><td class="n">${fmtL(st.mn,x.gain)} – ${fmtL(st.mx,x.gain)}</td><td class="n">${pct(u)}</td><td class="n">${pct(st.ov)}</td><td class="n">${st.shd>0?`<span class="bad">${pct(st.shd)}</span>`:'0%'}</td><td class="n">${isFinite(st.contrast)?st.contrast.toFixed(0)+':1':'∞'}</td><td>${st.cov?rating:'<span class="pill bad">Unlit</span>'}</td></tr>`;});
    if(!S.screens.length)h+=`<tr><td colspan="9">No screens in this plan.</td></tr>`;rs.innerHTML=h+'</tbody></table>';}
  const rp=document.querySelector('[data-ro="rproj"]');if(rp){
    let h=`<table><thead><tr><th>Projector</th><th>Model</th><th>Lens · TR</th><th>Lumens used</th><th>Throw</th><th>Image W × H</th><th>Lands on</th><th>Avg on target</th><th>Off-axis</th><th>Keystone</th></tr></thead><tbody>`;
    S.projectors.forEach(p=>{const st=stats.proj[p.id];if(!st)return;const q=st.q;const d=st.dist;
      h+=`<tr><td><span class="dot" style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${p.color};margin-right:6px"></span>${esc(p.name)}</td><td>${esc(q.m.name)}</td><td>${esc(q.lens.name.split(' (')[0])} · <span class="mono">${q.tr.toFixed(2)}:1</span></td><td class="n">${Math.round(q.lmContent).toLocaleString()}</td><td class="n">${fmtLen(d)}</td><td class="n">${d?fmtLen(q.Wc*d,1)+' × '+fmtLen(q.Hc*d,1):'—'}</td><td>${st.tgt?esc(st.tgt.label):'nothing'}</td><td class="n">${st.tgt?fmtL(st.avg,st.tgt.gain):'—'}</td><td class="n">${st.keystone!=null?st.keystone.toFixed(0)+'°':'—'}</td><td>${(k=>!k||!k.on?(k&&k.spec?'off':'off · not on file'):k.state==='ok'?`on · ${pct(k.use)} of chip`:k.state==='capped'?'partial':'not applied')(q.ks)}</td></tr>`;});
    if(!S.projectors.length)h+=`<tr><td colspan="10">No projectors in this plan.</td></tr>`;rp.innerHTML=h+'</tbody></table>';}
  const rc=document.querySelector('[data-ro="rcmp"]');if(rc){const cols=compareCols();rc.hidden=!S.options.length;if(S.options.length)rc.innerHTML=compareHTML(cols);}
  const rw=document.querySelector('[data-ro="rwarn"]');if(rw){const ws=allWarnings();rw.innerHTML=ws.length?ws.map(w=>`<li class="${w.lvl}">${esc(w.t)}</li>`).join(''):'<li class="ok">No shadows, out-of-range lenses or people in beams.</li>';}
}
function projWarnings(p){
  const st=stats.proj[p.id];const out=[];if(!st)return out;const q=st.q;
  if(!q.on){out.push({lvl:'warn',t:`${p.name} is switched off.`});return out;}
  if(!st.hit)out.push({lvl:'bad',t:`${p.name}: the beam centre hits nothing. Aim it at a surface.`});
  const kq=q.ks;
  if(kq&&kq.on){const sp=kq.spec;
    if(kq.state==='none')out.push({lvl:'bad',t:`${p.name}: the ${q.m.name} has ${ksSpecText(sp)}, so the picture stays a trapezoid.`});
    else if(kq.state==='capped')out.push({lvl:'warn',t:`${p.name} needs ${kq.need.v.toFixed(0)}° vertical and ${kq.need.h.toFixed(0)}° horizontal keystone; the ${q.m.name} allows ${ksSpecText(sp)}. The picture stays partly keystoned.`});
    else if(kq.state==='curved')out.push({lvl:'warn',t:`${p.name}: keystone can't square a picture on a curved screen. Use warp mapping.`});
    else if(kq.state==='ok'&&kq.use<.8)out.push({lvl:'warn',t:`${p.name}: keystone correction uses only ${pct(kq.use)} of the chip. Squaring the projector or using lens shift keeps more resolution.`});}
  else if(st.keystone!=null&&st.keystone>20)out.push({lvl:'warn',t:`${p.name} meets its surface ${st.keystone.toFixed(0)}° off-axis. Expect keystone/warp correction and uneven brightness${kq&&kq.spec?` (the ${q.m.name} has ${ksSpecText(kq.spec)})`:''}.`});
  const ss=shiftSpec(q.m,q.lens);
  if(ss){if(shiftUse(ss,p.shiftV,p.shiftH).f>1.005)out.push({lvl:ss.fixed?'bad':'warn',t:ss.fixed?`${p.name}: the ${q.m.name} has a fixed lens offset and no lens shift. Set shift V to ${ss.base}% and H to 0%, or pick the model again.`:`${p.name}: lens shift V ${p.shiftV}% / H ${p.shiftH}% is outside this lens's range of V ${ss.v[0]}% to ${ss.v[1]}%, H ${hRange(ss)}${ss.env==='diamond'||ss.circ?' (V and H share one range)':''}.`});}
  else if(Math.abs(p.shiftV)>60||Math.abs(p.shiftH)>30)out.push({lvl:'warn',t:`${p.name}: lens shift V ${p.shiftV}% / H ${p.shiftH}% is beyond what many zoom lenses allow. Check the lens spec.`});
  const o=orientOf(q.m),mk=mountOf(p);
  if(o){if(mk==='ceiling'&&o.ceil===false)out.push({lvl:'bad',t:`${p.name}: the ${q.m.name} can't be mounted upside down. Set Mounting to Table / floor or pick another projector.`});
    if(isPortrait(mk)&&o.port===false)out.push({lvl:'bad',t:`${p.name}: the ${q.m.name} isn't rated for portrait (on its side). Set Mounting to landscape or pick another projector.`});
    const trim=wrap180((+p.roll||0)-MOUNTS.find(x=>x[0]===mk)[2]);
    if(o.roll!=null&&Math.abs(trim)>o.roll+.25)out.push({lvl:'bad',t:`${p.name} is rolled ${Math.abs(trim).toFixed(1)}° off ${isPortrait(mk)?'its side':'level'}; the ${q.m.name} allows ±${o.roll}° side to side.`});
    if(!o.free&&o.tilt!=null&&Math.abs(p.pitch)>o.tilt+.25)out.push({lvl:'bad',t:`${p.name} is tilted ${Math.abs(p.pitch).toFixed(1)}° ${p.pitch<0?'down':'up'}; the ${q.m.name} is only rated for ±${o.tilt}°.${o.note?' '+o.note:''}`});}
  if(q.m.dis)out.push({lvl:'warn',t:`${p.name}: the ${q.m.name} is discontinued (${q.m.dis}). Check availability with your rental house.`});
  if(q.m.unc)out.push({lvl:'warn',t:`${p.name}: specs for the ${q.m.name} come from a partial or dealer listing. Confirm them with the maker.`});
  if(q.lens.no&&q.lens.no.some(k=>bodyKeys(q.m).includes(k)))out.push({lvl:'bad',t:`${p.name}: this lens is not listed for the ${q.m.name}.`});
  if(q.lens.est)out.push({lvl:'warn',t:`${p.name}: the ${q.lens.name} ratio on this chip is estimated from neighbouring lenses.`});
  return out;
}
function allWarnings(){
  const w=[];S.projectors.forEach(p=>w.push(...projWarnings(p)));
  S.screens.forEach(x=>{const st=stats.scr[x.id];if(!st)return;
    shadowGroups(st).forEach(g=>w.push({lvl:'bad',t:shadowText(g,x,st.sf.N)}));
    if(st.cov>0&&st.cov<.98)w.push({lvl:'warn',t:`${x.name} is only ${pct(st.cov)} covered by projection.`});
    if(st.cov===0)w.push({lvl:'warn',t:`${x.name} receives no projection.`});
    if(st.cov>0&&st.avg<S.target*.7)w.push({lvl:'warn',t:`${x.name} averages ${fmtL(st.avg,x.gain)}, below the ${fmtL(S.target,x.gain)} target.`});
  });
  w.push(...stats.warn);return w;
}
function copyReport(){
  const lines=[`BEAMERBUDDY PLAN: ${S.name}`,`Venue: ${venueText()}`,`Ambient ${S.ambient} lx · derate ${S.derate}% · target ${S.target} nits`,'','SCREENS'];
  S.screens.forEach(x=>{const st=stats.scr[x.id];if(st)lines.push(`- ${x.name}: ${fmtLen(x.w,2)} × ${fmtLen(x.h,2)}${x.type==='curved'?` ${x.convex?'convex':'curved'}${{h:'',v:' top–bottom',both:' dish'}[bendOf(x)]} R ${fmtLen(x.R)}`:''}, gain ${x.gain}; coverage ${pct(st.cov)}, avg ${fmtL(st.avg,x.gain)}, min ${fmtL(st.mn,x.gain)}, max ${fmtL(st.mx,x.gain)}, overlap ${pct(st.ov)}, shadowed ${pct(st.shd)}`);});
  lines.push('','PROJECTORS');
  S.projectors.forEach(p=>{const st=stats.proj[p.id];if(!st)return;const q=st.q;lines.push(`- ${p.name}: ${q.m.mfr} ${q.m.name}, ${q.lens.name} at ${q.tr.toFixed(2)}:1; position X ${fmtLen(p.x)} Z ${fmtLen(p.z)} H ${fmtLen(p.h)} yaw ${p.yaw}° pitch ${p.pitch}°; throw ${fmtLen(st.dist)}; lands on ${st.tgt?st.tgt.label:'nothing'}`);});
  if(S.guides.length){lines.push('','GUIDES');S.guides.forEach(g=>lines.push(`- ${g.name}: ${RUN_NAME[g.run]}, ${guideText(g)}`));}
  if(S.measures.length){lines.push('','MEASUREMENTS');S.measures.forEach(m=>{const a=endPos(m.a),b=endPos(m.b);if(a&&b){const q=measInfo(a,b);lines.push(`- ${endName(m.a)} to ${endName(m.b)}: ${fmtLen(q.tot)} (along floor ${fmtLen(q.plan)}, height ${fmtLen(q.rise)})`);}});}
  lines.push('','WARNINGS');allWarnings().forEach(w=>lines.push('- '+w.t));
  copyText(lines.join('\n'));
}

/* ---------- Options: named snapshots of the plan (layout, kit, settings) compared side by side ---------- */
/* display settings and the shared title stay with whatever is on screen, so loading an option doesn't flip units or view */
const OPT_SHARED=['look','options','lib','sel','activeOpt','name','view','units','lumUnit','beams','dist','currency','proposal','wizard'];
const money=v=>v==null?'—':`${S.currency||'$'}${Math.round(v).toLocaleString()}`;
function costIn(o){const i=el('input');i.type='number';i.min=0;i.step=50;i.id='f-'+o.id+'-cost';i.placeholder='—';i.value=o.cost!=null?o.cost:'';
  i.addEventListener('input',()=>{const v=parseFloat(i.value);o.cost=isFinite(v)&&v>=0?v:null;changed();});return i;}
function stableJSON(v){return JSON.stringify(v,(k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.keys(x).sort().reduce((o,k2)=>(o[k2]=x[k2],o),{}):x);}
function planSnap(){const o=JSON.parse(JSON.stringify(S));OPT_SHARED.forEach(k=>delete o[k]);return o;}
function savedAs(){const j=stableJSON(planSnap());return S.options.find(o=>stableJSON(o.plan)===j)||null;}
function venueText(){return S.mode==='model'?`Imported model ${S.model.name}${MODELGEO?` (${fmtLen(MODELGEO.size[0])} × ${fmtLen(MODELGEO.size[1])} × ${fmtLen(MODELGEO.size[2])})`:''}`:S.mode==='theatre'?`Theatre: proscenium ${fmtLen(S.th.proW)} × ${fmtLen(S.th.proH)}, stage ${fmtLen(S.th.stageW)} × ${fmtLen(S.th.stageD)} at ${fmtLen(S.th.stageH)}, house ${fmtLen(S.th.houseW)} × ${fmtLen(S.th.houseL)}, ${S.th.bal?`balcony at ${fmtLen(S.th.balH)}`:'no balcony'}`:S.mode==='indoor'?`Indoor ${fmtLen(S.room.L)} L × ${fmtLen(S.room.W)} W × ${fmtLen(S.room.H)} H`:`Outdoor ${fmtLen(S.site.L)} × ${fmtLen(S.site.W)}, slope ${S.site.rise}/${S.site.run} (${(slope()*100).toFixed(1)}%)`;}
function kitName(q){return q.m.custom?q.m.name:`${q.m.mfr} ${q.m.name}`;}
/* width in pixels of the content area on the chip */
function contentPx(q){const ca=q.Wc/q.Hc;return ca>=q.asp-1e-6?q.m.rw:Math.round(q.m.rh*ca);}
function fmtPix(m){return m==null?'—':S.units==='ft'?`${(m*39.3701).toFixed(2)} in`:`${(m*1000).toFixed(1)} mm`;}
/* the numbers a curator or producer compares; stored raw (metres, nits) so they reformat with the current units */
function planSummary(){
  if(dirty.compute){dirty.compute=false;compute();}
  const kit={};let lm=0,pix=null,cost=0,costN=0;
  S.projectors.forEach(p=>{if(p.cost!=null){cost+=+p.cost;costN++;}const st=stats.proj[p.id];if(!st||!st.q.on)return;const q=st.q;
    kit[kitName(q)]=(kit[kitName(q)]||0)+1;lm+=q.lm;if(st.dist&&st.tgt){const sz=q.Wc*st.dist/contentPx(q);pix=Math.max(pix||0,sz);}});
  S.screens.forEach(x=>{if(x.cost!=null){cost+=+x.cost;costN++;}});
  const scr=S.screens.map(x=>({x,st:stats.scr[x.id]})).filter(o=>o.st),lit=scr.filter(o=>o.st.cov>0);
  const dim=lit.length?lit.reduce((a,b)=>b.st.avg<a.st.avg?b:a):null,ws=allWarnings();
  return {kit:Object.entries(kit).map(([k,n])=>`${n} × ${k}`),lm,pix,target:S.target,
    dim:dim?{avg:dim.st.avg,gain:dim.x.gain,name:dim.x.name}:null,
    cov:scr.length?Math.min(...scr.map(o=>o.st.cov)):null,
    uni:lit.length?Math.min(...lit.map(o=>o.st.mx>0?o.st.mn/o.st.mx:0)):null,
    con:lit.length?Math.min(1e6,...lit.map(o=>o.st.contrast)):null,
    shd:scr.length?Math.max(...scr.map(o=>o.st.shd)):null,
    bad:ws.filter(w=>w.lvl==='bad').length,warn:ws.filter(w=>w.lvl==='warn').length,cost:costN?cost:null};}
function nextOptName(){for(let i=0;;i++){const n='Option '+(i<26?String.fromCharCode(65+i):i+1);if(!S.options.some(o=>o.name===n))return n;}}
function saveOption(){const o={id:uid('o'),name:nextOptName()};fillOption(o);S.options.push(o);S.activeOpt=o.id;save();render();toast(`Saved as ${o.name}`);}
function fillOption(o){o.sum=planSummary();o.plan=planSnap();o.thumb=shot(480,300);o.at=new Date().toISOString();}
function updateOption(o){fillOption(o);S.activeOpt=o.id;save();render();toast(`${o.name} updated`);}
function loadOption(o,force){
  if(!force&&!savedAs()){openModal('Load '+o.name,b=>{b.append(el('p','note','What’s on screen now hasn’t been saved as an option. Loading replaces it.'));
    const r=el('div','row');r.append(btn('Save it as a new option, then load',()=>{saveOption();$('#modal').hidden=true;loadOption(o,true);},'btn sm pri'),btn('Load without saving',()=>{$('#modal').hidden=true;loadOption(o,true);},'btn sm danger'),btn('Cancel',()=>{$('#modal').hidden=true;}));b.append(r);});return;}
  const keep={};OPT_SHARED.forEach(k=>{if(k in S)keep[k]=S[k];});
  const cam={p:camera.position.clone(),t:controls.target.clone(),m:camMode};
  S=Object.assign(baseState(),JSON.parse(JSON.stringify(o.plan)),keep);S.sel=null;S.activeOpt=o.id;afterLoad();
  if(cam.m==='orbit'){camera.position.copy(cam.p);controls.target.copy(cam.t);controls.update();}else if(cam.m==='top')setCam('top');
  o.plan=planSnap();/* store the loaded (normalised) form so it reads as saved */save();render();toast(`${o.name} loaded`);}
function deleteOption(o){openModal('Delete '+o.name,b=>{b.append(el('p','note','The plan on screen is not affected.'));
  const r=el('div','row');r.append(btn('Delete option',()=>{S.options=S.options.filter(x=>x!==o);if(S.activeOpt===o.id)S.activeOpt=null;(o.plan.projectors||[]).forEach(p=>dropImg(p.img));$('#modal').hidden=true;save();render();},'btn sm danger'),btn('Cancel',()=>{$('#modal').hidden=true;}));b.append(r);});}
/* columns: [{name, sum, thumb, live}] → comparison table, best value per row marked */
function compareHTML(cols){
  const best=(f,hi)=>{const v=cols.map(c=>f(c.sum)),ok=v.filter(x=>x!=null);if(cols.length<2||ok.length<2||Math.min(...ok)===Math.max(...ok))return v.map(()=>false);const b=hi?Math.max(...ok):Math.min(...ok);return v.map(x=>x===b);};
  const row=(label,f,fmt,hi)=>{const b=hi==null?cols.map(()=>false):best(f,hi);return `<tr><th scope="row">${label}</th>${cols.map((c,i)=>`<td class="${b[i]?'best':''}">${fmt(c.sum)}</td>`).join('')}</tr>`;};
  const vs=s=>!s.dim?'<span class="pill bad">Unlit</span>':s.dim.avg>=s.target?'<span class="pill ok">Meets target</span>':s.dim.avg>=s.target*.7?'<span class="pill warn">Close</span>':'<span class="pill bad">Too dim</span>';
  return `<table class="cmp"><thead><tr><th></th>${cols.map(c=>`<th>${esc(c.name)}${c.live?' <span class="muted">(on screen)</span>':''}</th>`).join('')}</tr></thead><tbody>`+
    `<tr><th scope="row"></th>${cols.map(c=>`<td>${c.thumb?`<img class="cthumb" src="${c.thumb}" alt="${esc(c.name)}">`:''}</td>`).join('')}</tr>`+
    row('Projectors',s=>null,s=>s.kit.length?s.kit.map(esc).join('<br>'):'none')+
    row('Total lumens',s=>s.lm,s=>Math.round(s.lm).toLocaleString())+
    row('Dimmest screen',s=>s.dim&&s.dim.avg,s=>s.dim?`${fmtL(s.dim.avg,s.dim.gain)} <span class="muted">${esc(s.dim.name)}</span><br>${vs(s)}`:vs(s),true)+
    row('Least covered screen',s=>s.cov,s=>s.cov==null?'—':pct(s.cov),true)+
    row('Lowest uniformity',s=>s.uni,s=>s.uni==null?'—':pct(s.uni),true)+
    row('Lowest contrast',s=>s.con,s=>s.con==null?'—':s.con>=1e5?'∞':s.con.toFixed(0)+':1',true)+
    row('Most shadowed',s=>s.shd,s=>s.shd==null?'—':pct(s.shd),false)+
    row('Largest pixel',s=>s.pix,s=>fmtPix(s.pix),false)+
    row('Problems',s=>s.bad*1000+s.warn,s=>`${s.bad?`<span class="bad">${s.bad} to fix</span>`:'0 to fix'} · ${s.warn} to check`,false)+
    row('Cost',s=>s.cost,s=>money(s.cost),false)+'</tbody></table>';}
function compareCols(){const cur=savedAs();const cols=S.options.map(o=>({name:o.name,sum:o.sum,thumb:o.thumb,live:cur===o}));
  if(!cur)cols.push({name:'Unsaved changes',sum:planSummary(),thumb:null,live:true});return cols;}
function renderOptions(){
  const s=sec('Options',[btn('Save as new option',saveOption,'btn sm pri')]);
  s.append(el('p','note','Try a version of the plan, save it as an option, change the projectors, screens or positions, and save again. The table compares them. Loading an option replaces what’s on screen.'));
  const cur=savedAs();
  if(S.options.length){const list=el('div','list');
    S.options.forEach(o=>{const it=el('div','item optrow');it.setAttribute('aria-current',cur===o?'true':'false');
      const t=el('img','othumb');t.src=o.thumb||'';t.alt='';
      const mid=el('div');mid.style.minWidth='0';const nm=el('input');nm.type='text';nm.id='f-'+o.id+'-name';nm.value=o.name;nm.setAttribute('aria-label','Option name');nm.addEventListener('input',()=>{o.name=nm.value;save();});nm.addEventListener('change',()=>render());
      mid.append(nm,el('div','sub',`${cur===o?'On screen · ':''}saved ${new Date(o.at).toLocaleString([], {month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})}`));
      const acts=el('div','row');acts.style.flexWrap='nowrap';
      if(cur!==o)acts.append(btn('Load',()=>loadOption(o)));
      if(S.activeOpt===o.id&&cur!==o)acts.append(btn('Save changes',()=>updateOption(o)));
      acts.append(btn('×',()=>deleteOption(o),'btn sm danger'));acts.lastChild.setAttribute('aria-label','Delete '+o.name);
      it.append(t,mid,acts);list.append(it);});
    s.append(list);}
  const w=el('div','tblwrap');w.dataset.ro='rcmp';s.append(w);
  const g=el('div','grid2');const cu=el('input');cu.type='text';cu.id='f-g-currency';cu.value=S.currency||'$';cu.maxLength=4;cu.addEventListener('input',()=>{S.currency=cu.value;save();buildReportTables();});
  g.append(fld('Currency symbol',cu));s.append(g);
  s.append(el('p','note','Add costs (rental or purchase) on each projector and screen to see a total here.'));
  panel.append(s);}
function renderProposal(){
  const P=S.proposal;const s=sec('Proposal sheet',[btn('Open proposal sheet',openSheet,'btn sm pri')]);
  s.append(el('p','note','A printable page for a curator, venue or funder: renders of the space with the artwork, the equipment list, how it performs and what still needs checking. Print it or save it as a PDF. Set up the 3D view first; the sheet uses the current camera.'));
  const g=el('div','grid2');const tx=(k,label,ph)=>{const i=el('input');i.type='text';i.id='f-prop-'+k;i.value=P[k]||'';i.placeholder=ph;i.addEventListener('input',()=>{P[k]=i.value;save();});return fld(label,i);};
  g.append(tx('by','Prepared by','Your name'),tx('for','Prepared for','Venue, curator or funder'));s.append(g);
  const ta=el('textarea','notes');ta.id='f-prop-notes';ta.value=P.notes||'';ta.placeholder='Concept, schedule, open questions…';ta.addEventListener('input',()=>{P.notes=ta.value;save();});
  const nf=el('label','fld wide');nf.append(el('span','','Notes'),ta);s.append(nf);
  if(S.options.length)s.append(chk(P,'compare','Include the options comparison',{after:save}));
  panel.append(s);}

/* ---------- snapshots of the 3D view for options and the proposal sheet ---------- */
/* rendered at a fixed size and shape (w × h) so the result doesn't depend on the window */
function shot(w,h,{view:v,top}={}){
  const keepV=S.view,keepCam=camera,keepObj=controls.object;if(top){camera=OCAM;controls.object=OCAM;}
  const cam={p:camera.position.clone(),u:camera.up.clone(),q:camera.quaternion.clone(),t:controls.target.clone(),fov:camera.fov,zoom:camera.zoom,vh:camera.userData.vh};
  if(camMoving)setLite(false);
  if(v&&v!==S.view){S.view=v;compute();}else if(dirty.compute){dirty.compute=false;compute();}
  if(top)frameScene(true,w/h);
  renderer.setPixelRatio(1);renderer.setSize(w,h,false);fitCam(camera,w/h);
  renderer.render(scene,camera);
  const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(renderer.domElement,0,0,w,h);
  if(top){camera.position.copy(cam.p);camera.up.copy(cam.u);camera.quaternion.copy(cam.q);controls.target.copy(cam.t);camera.zoom=cam.zoom;camera.userData.vh=cam.vh;}
  camera.fov=cam.fov;camera=keepCam;controls.object=keepObj;renderer.setPixelRatio(camMoving?Math.min(1,FULL_PR):FULL_PR);resize();
  if(S.view!==keepV){S.view=keepV;compute();}
  return c.toDataURL('image/jpeg',.85);}

/* ---------- proposal sheet: a printable page over the app ---------- */
const VIEW_CAP={content:'The artwork in the space. Brightness follows the light that actually lands.',lum:'Brightness on every surface',edges:'Where each projector’s image lands',real:'Realistic glow, including room light',overlap:'Blend overlap',source:'Which projector lights each area'};
function lumBar(){const [a,b]=scaleRange(),vals=[];for(let v=a;v<=b;v*=10)vals.push(v);
  const stops=RAMP.map(([t,c])=>`rgb(${c.join(',')}) ${t*100}%`).join(',');
  return `<div class="sh-legend"><span>${S.lumUnit==='lux'?'Light falling on surfaces (lux)':`Brightness (${lumUnitLabel()})`}</span><div class="sh-ramp" style="background:linear-gradient(90deg,${stops})"></div><div class="sh-ticks">${vals.map(v=>`<span style="left:${tFor(v)*100}%">${S.lumUnit==='fl'?(v/NITS_PER_FL).toFixed(v<10?1:0):v}</span>`).join('')}</div></div>`;}
function sheetHTML(){
  const P=S.proposal,hasArt=S.projectors.some(p=>p.on!==false&&p.img&&IMGS[p.img.key]);
  const v1=hasArt?'content':S.view,v2=v1==='lum'?'edges':'lum';
  const hero=shot(1800,1013,{view:v1}),img2=shot(1000,750,{view:v2}),img3=shot(1000,750,{view:'lum',top:true});
  const sum=planSummary(),date=new Date().toLocaleDateString([], {year:'numeric',month:'long',day:'numeric'});
  const meta=[P.for&&`For ${esc(P.for)}`,P.by&&`Prepared by ${esc(P.by)}`,date].filter(Boolean).join(' · ');
  /* artwork */
  const art=S.projectors.map(p=>{const st=stats.proj[p.id],ci=p.img&&IMGS[p.img.key];const q=st&&st.q,d=st&&st.dist;
    const pic=ci?`<img src="${fitCanvas(ci.tex.image,700).toDataURL('image/jpeg',.85)}" alt="${esc(p.img.name)}">`:`<div class="sh-noart">${p.img?'Image not in this browser':'No artwork yet'}</div>`;
    return `<figure class="sh-card">${pic}<figcaption><b><span class="dot" style="background:${esc(p.color)}"></span>${esc(p.name)}</b>${p.on===false?' (off)':''}<br>${p.img?esc(p.img.name)+'<br>':''}${st&&st.tgt?`On ${esc(st.tgt.label)}`:'Not aimed at a surface'}${q&&d?` · ${fmtLen(q.Wc*d,1)} × ${fmtLen(q.Hc*d,1)} image, ${contentPx(q)} px wide`:''}</figcaption></figure>`;}).join('');
  /* equipment */
  const groups={};S.projectors.forEach(p=>{const st=stats.proj[p.id];if(!st)return;const q=st.q;const k=kitName(q)+'|'+q.lens.name;const g=groups[k]||(groups[k]={n:0,q,cost:0,costN:0,names:[]});g.n++;g.names.push(p.name);if(p.cost!=null){g.cost+=+p.cost;g.costN++;}});
  let eq=Object.values(groups).map(g=>`<tr><td class="n">${g.n}</td><td>${esc(kitName(g.q))}<div class="muted">${esc(g.names.join(', '))}</div></td><td>${esc(g.q.lens.name.split(' (')[0])} · ${Math.round(g.q.m.lm).toLocaleString()} lm rated · ${g.q.m.rw} × ${g.q.m.rh}</td><td class="n">${g.costN?money(g.cost):'—'}</td></tr>`).join('');
  eq+=S.screens.map(x=>`<tr><td class="n">1</td><td>${esc(x.name)}</td><td>${fmtLen(x.w,1)} × ${fmtLen(x.h,1)} ${x.type==='curved'?(x.convex?'convex':'curved')+' screen, R '+fmtLen(x.R,1):'flat screen'} · gain ${x.gain}</td><td class="n">${money(x.cost)}</td></tr>`).join('');
  if(sum.cost!=null)eq+=`<tr class="tot"><td></td><td>Total of the costs entered</td><td></td><td class="n">${money(sum.cost)}</td></tr>`;
  /* performance */
  const perf=S.screens.map(x=>{const st=stats.scr[x.id];if(!st)return '';const v=!st.cov?'<span class="pill bad">Unlit</span>':st.avg>=S.target?'<span class="pill ok">Meets target</span>':st.avg>=S.target*.7?'<span class="pill warn">Close to target</span>':'<span class="pill bad">Too dim</span>';
    return `<tr><td>${esc(x.name)}</td><td class="n">${fmtL(st.avg,x.gain)}</td><td>${v}</td><td class="n">${pct(st.cov)}</td><td class="n">${st.mx>0?pct(st.mn/st.mx):'—'}</td><td class="n">${isFinite(st.contrast)?st.contrast.toFixed(0)+':1':'∞'}</td></tr>`;}).join('');
  const ws=allWarnings().sort((a,b)=>(a.lvl==='bad'?0:1)-(b.lvl==='bad'?0:1));
  const cmp=S.options.length&&P.compare?`<section><h2>Options compared</h2><div class="sh-tbl">${compareHTML(compareCols())}</div><p class="sh-small">Best value in each row is highlighted.</p></section>`:'';
  return `<div class="sh-bar"><b>Proposal sheet</b><span>Print it, or choose “Save as PDF” in the print dialog.</span><span class="sp"></span><button class="btn pri" type="button" data-sh="print">Print / save PDF</button><button class="btn" type="button" data-sh="close">Close</button></div>
<article class="sh-page">
<header class="sh-head"><div><div class="sh-kicker">Projection proposal</div><h1>${esc(S.name||'Untitled plan')}</h1><div class="sh-meta">${meta}</div></div></header>
<figure class="sh-hero"><img src="${hero}" alt="3D view of the plan"><figcaption>${VIEW_CAP[v1]||''}</figcaption></figure>
<div class="sh-two"><figure><img src="${img2}" alt=""><figcaption>${VIEW_CAP[v2]}</figcaption></figure><figure><img src="${img3}" alt=""><figcaption>Plan view from above, brightness</figcaption></figure></div>
${lumBar()}
<section><h2>The space</h2><p>${esc(venueText())}. Room light about ${S.ambient} lux; brightness target ${fmtL(S.target,1)}.</p></section>
${S.projectors.length?`<section><h2>Artwork</h2><div class="sh-art">${art}</div></section>`:''}
<section><h2>Equipment</h2><div class="sh-tbl"><table><thead><tr><th>Qty</th><th>Item</th><th>Detail</th><th>Cost</th></tr></thead><tbody>${eq||'<tr><td colspan="4">No equipment in this plan.</td></tr>'}</tbody></table></div></section>
${S.screens.length?`<section><h2>How it performs</h2><div class="sh-tbl"><table><thead><tr><th>Screen</th><th>Average</th><th>Against target</th><th>Covered</th><th>Uniformity</th><th>Contrast</th></tr></thead><tbody>${perf}</tbody></table></div>${sum.pix?`<p class="sh-small">Largest projected pixel about ${fmtPix(sum.pix)} across (measured on the lens axis).</p>`:''}</section>`:''}
${cmp}
<section><h2>To resolve before ordering</h2>${ws.length?`<ul class="sh-warn">${ws.slice(0,14).map(w=>`<li class="${w.lvl}">${esc(w.t)}</li>`).join('')}${ws.length>14?`<li>and ${ws.length-14} more in the Report tab</li>`:''}</ul>`:'<p>Nothing flagged: no shadows, out-of-range lenses or people in beams.</p>'}</section>
${P.notes&&P.notes.trim()?`<section><h2>Notes</h2><p class="sh-notes">${esc(P.notes.trim())}</p></section>`:''}
<footer class="sh-foot">Planning estimates made with BeamerBuddy. Lumens are rated values derated ${S.derate}% for calibration and ageing. Confirm lens choice and shift range with the manufacturers’ lens calculators before ordering.</footer>
</article>`;}
function openSheet(){const sh=$('#sheet');sh.innerHTML=sheetHTML();sh.hidden=false;sh.scrollTop=0;document.body.classList.add('printing');$('#modal').hidden=true;sh.querySelector('[data-sh="close"]').focus();}
function closeSheet(){const sh=$('#sheet');sh.hidden=true;sh.innerHTML='';document.body.classList.remove('printing');}
$('#sheet').addEventListener('click',e=>{const b=e.target.closest('[data-sh]');if(!b)return;if(b.dataset.sh==='print')window.print();else closeSheet();});
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#sheet').hidden)closeSheet();});
$('#sheetBtn').addEventListener('click',openSheet);

/* ---------- Catalog ---------- */
const NP={mfr:'',name:'',lm:10000,rw:1920,rh:1200,tech:'',fam:''},NL={name:'',min:1.2,max:1.8,lm:100,note:''};
function txt(obj,key,id,ph){const i=el('input');i.type='text';i.id=id;i.value=obj[key]||'';if(ph)i.placeholder=ph;i.addEventListener('input',()=>{obj[key]=i.value;});return i;}
function curProj(){return S.sel&&S.sel.kind==='proj'&&S.projectors.find(x=>x.id===S.sel.id);}
function renderEquipment(){
  const s=sec('My equipment',[btn('Import / export',equipModal)]);
  s.append(el('p','note','Projectors and lenses you add here are kept in this browser, travel inside saved plans, and appear in every projector’s model and lens lists. Your own lenses are offered for every projector.'));
  const cp=curProj();
  const lp=el('div','list');
  LIB.projectors.forEach(u=>{const it=el('div','item');it.style.cursor='default';const d=el('span','dot');d.style.background='var(--accent)';const mid=el('div');mid.style.minWidth='0';
    mid.append(el('div','nm',esc((u.mfr?u.mfr+' ':'')+u.name)),el('div','sub',`${(+u.lm).toLocaleString()} lm · ${u.rw}×${u.rh}${u.fam&&FAM[u.fam]?' · '+esc(FAM[u.fam].name):''}`));
    const r=el('div','row');if(cp)r.append(btn('Use on '+cp.name,()=>{cp.model=u.id;cp.lens=defaultLens(modelOf(cp));changed('obj');setTab('proj');}));
    r.append(btn('Remove',()=>{LIB.projectors=LIB.projectors.filter(x=>x!==u);saveLib();changed('obj');render();},'btn sm danger'));it.append(d,mid,r);lp.append(it);});
  LIB.lenses.forEach(l=>{const it=el('div','item');it.style.cursor='default';const d=el('span','dot');d.style.background='var(--edge)';const mid=el('div');mid.style.minWidth='0';
    mid.append(el('div','nm','Lens: '+esc(l.name)),el('div','sub',`${(+l.min).toFixed(2)}–${(+l.max).toFixed(2)}:1 · ${l.lm||100}% brightness${l.note?' · '+esc(l.note):''}`));
    const r=el('div','row');if(cp)r.append(btn('Use on '+cp.name,()=>{cp.lens=l.id;changed('obj');setTab('proj');}));
    r.append(btn('Remove',()=>{LIB.lenses=LIB.lenses.filter(x=>x!==l);saveLib();changed('obj');render();},'btn sm danger'));it.append(d,mid,r);lp.append(it);});
  if(!LIB.projectors.length&&!LIB.lenses.length)lp.append(el('p','note','Nothing saved yet. Add a projector or lens below, or import a list.'));
  s.append(lp);panel.append(s);
  const a=sec('Add a projector');const g=el('div','grid2');
  g.append(fld('Maker',txt(NP,'mfr','f-np-mfr','e.g. Panasonic')),fld('Model',txt(NP,'name','f-np-name','e.g. PT-RQ35K')));
  g.append(fld('Lumens',num(NP,'lm',{kind:'n',step:500,min:100,max:200000,id:'f-np-lm',on:'none'})),fld('Technology',txt(NP,'tech','f-np-tech','e.g. 3DLP laser')));
  g.append(fld('Native width px',num(NP,'rw',{kind:'n',min:100,max:20000,id:'f-np-rw',on:'none'})),fld('Native height px',num(NP,'rh',{kind:'n',min:100,max:20000,id:'f-np-rh',on:'none'})));
  g.append(fld('Lens family',sel(NP,'fam',[['','Only my own lenses'],...Object.entries(FAM).map(([k,f])=>[k,f.name])],{id:'f-np-fam',on:'none'}),{wide:true}));
  a.append(g);a.append(btn('Add projector',()=>{if(!NP.name.trim()){toast('Give the projector a model name first.');return;}LIB.projectors.push({id:'u-'+Math.random().toString(36).slice(2,9),...NP,name:NP.name.trim()});saveLib();NP.name='';render();toast('Projector added to My equipment.');},'btn sm pri'));
  panel.append(a);
  const b=sec('Add a lens');const g2=el('div','grid2');
  g2.append(fld('Lens name',txt(NL,'name','f-nl-name','e.g. ET-D3LEW300'),{wide:true}));
  g2.append(fld('Throw ratio min',num(NL,'min',{kind:'n',step:.01,min:.1,max:30,id:'f-nl-min',on:'none'})),fld('Throw ratio max',num(NL,'max',{kind:'n',step:.01,min:.1,max:30,id:'f-nl-max',on:'none'})));
  g2.append(fld('Brightness %',num(NL,'lm',{kind:'n',step:1,min:10,max:100,id:'f-nl-lm',on:'none'})),fld('Note',txt(NL,'note','f-nl-note','optional')));
  b.append(g2);b.append(el('p','note','Use the same min and max for a fixed lens. Brightness % covers lenses that lose light (many ultra-short-throw lenses run 70–85%).'));
  b.append(btn('Add lens',()=>{if(!NL.name.trim()){toast('Give the lens a name first.');return;}LIB.lenses.push({id:'ul-'+Math.random().toString(36).slice(2,9),...NL,name:NL.name.trim()});saveLib();NL.name='';NL.note='';changed('obj');render();toast('Lens added to My equipment.');},'btn sm pri'));
  panel.append(b);
}
function equipModal(){openModal('Import or export equipment',b=>{
  b.append(el('p','note','Copy this list to move your equipment to another browser, or paste a list (or open a .json file) to add it. Format: {"projectors":[{"mfr":"Panasonic","name":"PT-RQ35K","lm":30500,"rw":3840,"rh":2160,"fam":""}],"lenses":[{"name":"ET-D75LE6","min":1.4,"max":2.0,"lm":100}]}'));
  const ta=el('textarea');ta.id='f-lib-json';ta.value=JSON.stringify(LIB,null,1);b.append(ta);
  const r=el('div','row');r.append(btn('Copy list',()=>copyText(ta.value)),btn('Add from text above',()=>{try{const n=mergeLib(JSON.parse(ta.value));$('#modal').hidden=true;changed('obj');render();toast(n?`Added ${n} item${n>1?'s':''} to My equipment.`:'Nothing new to add. Those items are already saved.');}catch(e){toast('That text isn’t a valid equipment list. Paste the full list, starting with {');}},'btn sm pri'));
  const fi=el('input');fi.type='file';fi.accept='.json,application/json';fi.id='f-lib-file';fi.addEventListener('change',()=>{const f=fi.files[0];if(!f)return;const rd=new FileReader();rd.onload=()=>{ta.value=rd.result;};rd.readAsText(f);});
  const fl=el('label','fld');fl.append(el('span','','Open an equipment file'),fi);b.append(r,fl);
});}
function renderCatalog(){
  renderEquipment();
  const s=sec('Projector catalog');
  const q=el('input');q.type='text';q.id='f-cat-q';q.placeholder='Filter: e.g. Griffyn, UDX, BenQ, short throw, 4K';s.append(q);
  const w=el('div','tblwrap');w.style.maxHeight='46vh';s.append(w);
  const draw=()=>{const f=q.value.toLowerCase();let h='<table><thead><tr><th>Maker</th><th>Model</th><th>Lumens</th><th>Native</th><th>Type</th><th>Lenses</th></tr></thead><tbody>';
    MODELS.filter(m=>!m.custom&&(m.mfr+' '+m.series+' '+m.name+' '+m.lm+' '+m.tech+' '+m.rw).toLowerCase().includes(f)).forEach(m=>{h+=`<tr><td>${m.mfr}</td><td>${esc(m.name)}${m.spec?' ✓':''}</td><td class="n">${m.lm.toLocaleString()}</td><td class="n">${m.rw}×${m.rh}</td><td>${esc(m.tech)}</td><td>${esc(FAM[m.fam].name)}${m.off?` · offset ${m.off}%`:''}</td></tr>`;});
    w.innerHTML=h+'</tbody></table>';};
  q.addEventListener('input',draw);draw();
  s.append(el('p','note','Lumen figures are the published class ratings as best known (✓ = checked against the current spec sheet). Christie and Barco quote ISO, ANSI and centre lumens differently; BenQ figures are ANSI lumens from BenQ’s spec pages. Most BenQ models have a built-in lens with a fixed projection offset, shown in the Lenses column. Model lists change. Choose “Custom projector…” for anything missing, such as cinema, legacy or rental-specific models.'));
  panel.append(s);
  Object.values(FAM).filter(fm=>!fm.fixed).forEach(fm=>{const s2=sec(fm.name);s2.append(el('p','note','Source: '+esc(fm.src)));const t=el('div','tblwrap');let h='<table><thead><tr><th>Lens</th><th>Throw ratio</th><th>Notes</th></tr></thead><tbody>';
    const CLS_NAME={LAMP:'xenon D4K / Mirage 4K / Roadie',BOX:'Boxer / Mirage 304K',RGB40:'D4K40 / Mirage 4K40-RGB',HS13WU:'D13WU-HS',HS13HD:'D13HD-HS',GSO:'DWU1075 / DWU850-GS',GSOHD:'DHD1075 / DHD850-GS',GS599:'DWU599-GS',GS599HD:'DHD599-GS',CRHD:'Crimson HD',CRWU:'Crimson WU'};
    const TRK={WU:'WUXGA',WQ:'WQXGA',N4K:'native 4K',F4K:'F70/F90 4K',FW:'F70/F90 WUXGA',F80:'F80',HS4K:'4K-HS'};
    const sht=l=>{const sv=l.sv!=null?l.sv:fm.sv,sh=l.sh!=null?l.sh:fm.sh;if(!sv)return '—';const H=Array.isArray(sh)?`${sh[0]} to +${sh[1]}`:`±${sh||0}`;
      return `V ${sv[0]} to ${sv[1]>0?'+':''}${sv[1]} · H ${H}`+(l.by||fm.by?' *':'');};
    h=h.replace('<th>Notes</th>','<th>Shift % (default)</th><th>Notes</th>');
    fm.lenses.forEach(l=>{const r=l.tr?Object.entries(l.tr).map(([k,v])=>`${TRK[k]||k} ${v[0]===v[1]?v[0]:v[0]+'–'+v[1]}`).join(' · '):(l.min===l.max?l.min:l.min+'–'+l.max)+':1';h+=`<tr><td>${esc(l.name)}</td><td class="mono">${r}</td><td class="mono">${sht(l)}</td><td>${esc([l.note,l.no?'Not for the '+l.no.map(k=>CLS_NAME[k]||k).join(', '):'',l.est?'estimated':''].filter(Boolean).join('; '))}</td></tr>`;});
    if(fm.lenses.some(l=>l.by)||fm.by)h+=`<tr><td colspan="4" class="note">* differs on some bodies; the projector panel shows the range for the body you pick.</td></tr>`;
    t.innerHTML=h+'</tbody></table>';s2.append(t);panel.append(s2);});
}

/* ---------- live readouts ---------- */
function setRO(k,html){document.querySelectorAll(`[data-ro="${k}"]`).forEach(e=>e.innerHTML=html);}
/* ---------- lens shift limit: a banner over the 3D view while any projector is at (or past) the edge of its shift range ---------- */
function shiftState(p){const ss=shiftSpec(modelOf(p),lensOf(p));if(!ss||ss.fixed)return null;const u=shiftUse(ss,p.shiftV,p.shiftH);return {ss,...u,max:u.f>=.995,over:u.f>1.005};}
const pctS=v=>(v>0?'+':'')+(+(+v).toFixed(1))+'%';
function shiftMsg(p,st){const {ss}=st,ax=[];
  if(ss.env==='diamond'&&st.fv>0&&st.fh>0)return `${esc(p.name)}: V ${pctS(p.shiftV)} with H ${pctS(p.shiftH)} ${st.over?'is past':'uses all of'} this lens’s combined shift range`;
  if(st.fv>=.995)ax.push(`V ${pctS(p.shiftV)} (range ${pctS(ss.v[0])} to ${pctS(ss.v[1])})`);if(st.fh>=.995)ax.push(`H ${pctS(p.shiftH)} (range ${hRange(ss)})`);
  if(!ax.length)return `${esc(p.name)}: V ${pctS(p.shiftV)} with H ${pctS(p.shiftH)} ${st.over?'pushes':'puts'} the image corners ${st.over?'outside':'at the edge of'} the lens’s image circle`;
  return `${esc(p.name)}: ${st.over?'past the limit':'at the limit'}, ${ax.join(' and ')}`;}
let shiftFlash=false;
function flashShift(){shiftFlash=true;}
function updateShiftAlert(){const box=$('#shiftAlert');const hits=[];
  S.projectors.forEach(p=>{const st=shiftState(p),hit=a=>!!st&&st.max&&(st.ss.env==='diamond'?a>0:a>=.995||st.fc>=.995&&a>0);if(st&&st.max)hits.push({p,st});
    const fv=$('#f-'+p.id+'-shiftV'),fh=$('#f-'+p.id+'-shiftH');if(fv)fv.classList.toggle('atmax',hit(st&&st.fv));if(fh)fh.classList.toggle('atmax',hit(st&&st.fh));});
  box.hidden=!hits.length;box.classList.toggle('over',hits.some(x=>x.st.over));
  if(hits.length)box.innerHTML=`<div><b>${hits.some(x=>x.st.over)?'Beyond lens shift range':'Max lens shift'}</b></div>`+hits.slice(0,3).map(x=>`<div>${shiftMsg(x.p,x.st)}</div>`).join('')+(hits.length>3?`<div>+ ${hits.length-3} more projectors</div>`:'');
  if(shiftFlash){shiftFlash=false;if(hits.length){box.classList.remove('flash');void box.offsetWidth;box.classList.add('flash');}}}
function shiftMeter(p){const st=shiftState(p);if(!st)return '';const row=(t,f,val)=>{const w=Math.min(1,isFinite(f)?f:1),c=f>1.005?'bad':f>=.995?'warn':'';
    return `<span>${t}</span><i><b class="${c}" style="width:${(w*100).toFixed(0)}%"></b></i><em>${isFinite(f)?Math.round(f*100):'—'}%${f>=.995?' · max':''}</em>`;};
  return st.ss.env==='diamond'&&st.ss.h?row('Shift used (V + H)',st.f):row('V shift used',st.fv)+(st.ss.h?row('H shift used',st.fh):'')+(st.ss.circ&&st.ss.h?row('Image circle used',st.fc):'');}
function updateReadouts(){
  updateShiftAlert();
  S.projectors.forEach(p=>{const st=stats.proj[p.id];if(!st)return;setRO('plist-'+p.id,st.tgt?`${fmtL(st.avg,st.tgt.gain)}<br>${st.q.tr.toFixed(2)}:1`:`${st.q.tr.toFixed(2)}:1`);});
  S.screens.forEach(x=>{const st=stats.scr[x.id];if(!st)return;setRO('slist-'+x.id,`${fmtL(st.avg,x.gain)}<br>${pct(st.cov)} lit`);});
  S.people.forEach((h,i)=>{if(crowdOf(h))return;let n=0;S.screens.forEach(x=>{const st=stats.scr[x.id];if(st&&st.shadowBy&&st.shadowBy[i]>0)n++;});const inBeam=stats.warn.some(w=>w.t.startsWith(personLabel(h,i)+' '));setRO('hlist-'+h.id,(n?`<span class="bad">shadow ×${n}</span>`:'<span class="ok">clear</span>')+(inBeam?'<br><span class="bad">in beam</span>':''));});
  if(S.mode==='theatre'){const g=thG();setRO('rake',`${(g.rake*100).toFixed(1)}% · rises ${fmtLen(g.rake*S.th.houseL,2)}`);}
  if(S.mode==='model'){const M=S.model;setRO('modelinfo',MODELGEO?`<dt>File</dt><dd>${esc(M.name)}</dd><dt>Size (W × H × D)</dt><dd>${fmtLen(MODELGEO.size[0],2)} × ${fmtLen(MODELGEO.size[1],2)} × ${fmtLen(MODELGEO.size[2],2)}</dd><dt>Faces</dt><dd>${MODELGEO.count.toLocaleString()}</dd><dt>Named surfaces</dt><dd>${MODELGEO.names.length}</dd><dt>Sample spacing</dt><dd>${MODELGEO.target?fmtLen(MODELGEO.target,2):'—'}</dd>`:`<dt>Status</dt><dd>${esc(MODELMSG||'No model imported yet')}</dd>`);
    setRO('cutro',(+M.cut)>=.999?'off':MODELGEO?'above '+fmtLen(MODELGEO.size[1]*M.cut,2):'');}
  setRO('grade',`${(slope()*100).toFixed(1)}% · ${(Math.atan(slope())/D2R).toFixed(1)}°`);
  setRO('targetfl',`${(S.target/NITS_PER_FL).toFixed(1)} fL`);
  const p=S.sel&&S.sel.kind==='proj'&&S.projectors.find(x=>x.id===S.sel.id);
  if(p&&stats.proj[p.id])setRO('ksro',ksReadout(stats.proj[p.id].q));
  if(p)setRO('pdim',dimsFor({id:p.id,pos:projCenter(p)},true).map(d=>`<dt>${esc(d.row[0])}</dt><dd>${d.row[1]}</dd>`).join(''));
  if(p&&stats.proj[p.id]){const st=stats.proj[p.id],q=st.q;const d=st.dist;
    setRO('tr',`${q.tr.toFixed(2)}:1 (${q.a}–${q.b})`);
    const s=targetScreen(p);let fitTxt='';
    if(s){const kw=q.Wc/q.W1,kh=q.Hc/q.W1;const qf=Math.max(chordOf(s)/kw,chordHOf(s)/kh);fitTxt=`<dt>To fill ${esc(s.name)}</dt><dd>${fmtLen(q.a*qf)} – ${fmtLen(q.b*qf)} throw</dd>`;}
    setRO('pread',`<dt>Throw distance</dt><dd>${fmtLen(d)}</dd><dt>Image at throw</dt><dd>${d?fmtLen(q.Wc*d)+' × '+fmtLen(q.Hc*d):'—'}</dd><dt>Image diagonal</dt><dd>${d?fmtLen(Math.hypot(q.Wc,q.Hc)*d):'—'}</dd><dt>Effective lumens</dt><dd>${Math.round(q.lm).toLocaleString()} lm</dd><dt>Lumens on content</dt><dd>${Math.round(q.lmContent).toLocaleString()} lm</dd><dt>Lands on</dt><dd>${st.tgt?esc(st.tgt.label):'nothing'}</dd><dt>Average on it</dt><dd>${st.tgt?fmtL(st.avg,st.tgt.gain):'—'}</dd><dt>Off-axis angle</dt><dd>${st.keystone!=null?st.keystone.toFixed(1)+'°':'—'}</dd>${fitTxt}`);
    {const lf=q.lens.lm||1;const parts=[`× ${S.derate}% lumen derate (Venue → Light & planning) for ageing and real-world output`];if(lf!==1)parts.push(`× ${Math.round(lf*100)}% for this lens`);if(+p.out!==100)parts.push(`× ${p.out}% light output`);
      setRO('plm',`Brightness is calculated from ${Math.round(q.lm).toLocaleString()} lm, not the ${(+q.m.lm).toLocaleString()} lm spec: ${parts.join(', ')}.`);}
    setRO('pshift',shiftMeter(p));setRO('pverdict',projVerdict(p));
    const ws=projWarnings(p).concat(stats.warn.filter(w=>w.t.includes(' '+p.name+' ')));setRO('pwarn',ws.map(w=>`<li class="${w.lvl}">${esc(w.t)}</li>`).join(''));
    if(s)setRO('psug',lensSuggest(p,s));else setRO('psug','');
  }
  const x=S.sel&&S.sel.kind==='scr'&&S.screens.find(a=>a.id===S.sel.id);
  if(x&&stats.scr[x.id]){const st=stats.scr[x.id];const u=st.mx>0?st.mn/st.mx:0;
    setRO('arc',{h:`${(arcOf(x)/D2R).toFixed(0)}° arc`,v:`${(arcVOf(x)/D2R).toFixed(0)}° arc, top to bottom`,both:`${(arcOf(x)/D2R).toFixed(0)}° across × ${(arcVOf(x)/D2R).toFixed(0)}° up`}[bendOf(x)]||'');
    const hitters=S.projectors.filter(p=>{const sp=stats.proj[p.id];return sp&&sp.tgt&&sp.tgt.key==='scr:'+x.id;}).map(p=>p.name);
    setRO('sread',`<dt>Area</dt><dd>${S.units==='ft'?(x.w*x.h*FT*FT).toFixed(1)+' ft²':(x.w*x.h).toFixed(1)+' m²'}</dd><dt>Chord width</dt><dd>${fmtLen(chordOf(x))}</dd>${arcVOf(x)?`<dt>Chord height</dt><dd>${fmtLen(chordHOf(x))}</dd>`:''}<dt>Covered</dt><dd>${pct(st.cov)}</dd><dt>Average</dt><dd>${fmtL(st.avg,x.gain)}</dd><dt>Min – max</dt><dd>${fmtL(st.mn,x.gain)} – ${fmtL(st.mx,x.gain)}</dd><dt>Uniformity</dt><dd>${pct(u)}</dd><dt>Blend overlap</dt><dd>${pct(st.ov)}</dd><dt>Shadowed by people</dt><dd>${pct(st.shd)}</dd><dt>Contrast at ${S.ambient} lx</dt><dd>${isFinite(st.contrast)?st.contrast.toFixed(0)+':1':'∞'}</dd><dt>Aimed here</dt><dd>${hitters.length?esc(hitters.join(', ')):'—'}</dd>`);
    const ws=shadowGroups(st).map(g=>({lvl:'bad',t:shadowText(g,x,st.sf.N)}));
    if(st.cov>0&&st.avg<S.target*.7)ws.push({lvl:'warn',t:`Below the ${fmtL(S.target,x.gain)} target.`});else if(st.cov>0)ws.push({lvl:'ok',t:`Average is ${(st.avg/S.target*100).toFixed(0)}% of the target.`});
    setRO('sverdict',screenVerdict(x));setRO('swarn',ws.map(w=>`<li class="${w.lvl}">${esc(w.t)}</li>`).join(''));}
  if(tab==='ppl'){const ws=[];S.screens.forEach(x=>{const st=stats.scr[x.id];if(st)shadowGroups(st).forEach(g=>ws.push({lvl:'bad',t:shadowText(g,x,st.sf.N)}));});
    stats.warn.forEach(w=>ws.push(w));setRO('pplsum',ws.length?ws.map(w=>`<li class="${w.lvl}">${esc(w.t)}</li>`).join(''):(S.people.length?'<li class="ok">Nobody blocks a beam or stands in one.</li>':''));}
  if(tab==='rep')buildReportTables();
  $('#perf').textContent=`${surfaces.reduce((a,s)=>a+s.N,0).toLocaleString()} sample points · ${stats.ms?stats.ms.toFixed(0):0} ms`;
}

/* ============================== CAMERA, PICKING, DRAG ============================== */
let camMode='orbit';
function frameScene(top,aspect=viewAspect()){const {W,L}=siteDims();const H=S.mode==='indoor'?S.room.H:S.mode==='theatre'?S.th.houseH:S.mode==='model'&&MODELGEO?MODELGEO.size[1]:10;const c=V(W/2,H*.35,L/2);controls.target.copy(c);const D=Math.max(W,L);
  if(top){/* straight down, front wall (z = 0) at the top; fit the whole site with a margin */
    c.y=0;controls.target.copy(c);camera.position.set(W/2,H+D+20,L/2+.001);camera.up.set(0,1,0);camera.userData.vh=Math.max(L,W/aspect)*1.3;camera.zoom=1;fitCam(camera,aspect);}
  else{camera.position.set(W*1.05,H*1.6+D*.35,L*1.35);camera.up.set(0,1,0);camera.fov=50;camera.updateProjectionMatrix();}
  if(controls.object===camera)controls.update();}
function setCam(m){camMode=m;document.querySelectorAll('#camSeg button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===m?'true':'false'));controls.enabled=m!=='pov'&&m!=='person';
  /* Top: plan camera, left-drag pans instead of orbiting so the plan stays square */
  const want=m==='top'?OCAM:PCAM;if(camera!==want){camera=want;controls.object=want;}
  controls.enableRotate=m!=='top';controls.mouseButtons.LEFT=m==='top'?THREE.MOUSE.PAN:THREE.MOUSE.ROTATE;controls.touches.ONE=m==='top'?THREE.TOUCH.PAN:THREE.TOUCH.ROTATE;
  if(m==='orbit')frameScene(false);if(m==='top')frameScene(true);
  if(m==='pov'){const p=(S.sel&&S.sel.kind==='proj'&&S.projectors.find(x=>x.id===S.sel.id))||S.projectors[0];if(!p){toast('Add a projector first');setCam('orbit');return;}povId=p.id;$('#hint').textContent=`Looking through ${p.name}’s lens · choose Orbit to leave`;}
  else if(m!=='person')$('#hint').textContent='Drag objects to move them · drag space to orbit · WASD to walk, Q/E down/up, Shift for faster';}
let povId=null,personCam=null;
document.querySelectorAll('#camSeg button').forEach(b=>b.addEventListener('click',()=>setCam(b.dataset.v)));
function personView(h){const H=personH(h);const eye=V(h.x,personBase(h)+H-.11,h.z);const s=S.screens[0];const look=s?screenWorld(s,.5,.5).p:V(h.x,eye.y,0);personCam={eye,look};setCam('person');$('#hint').textContent=`Eye-level view from ${personLabel(h,S.people.indexOf(h))} · choose Orbit to leave`;}
function updatePOV(){
  if(camMode==='pov'){const q=PJ.find(x=>x.p.id===povId);if(!q){setCam('orbit');return;}camera.position.copy(q.L);camera.up.copy(q.u);camera.lookAt(q.L.clone().add(q.f));
    const ha=Math.max(Math.abs(q.cy+q.Hc/2),Math.abs(q.cy-q.Hc/2)),wa=Math.max(Math.abs(q.cx+q.Wc/2),Math.abs(q.cx-q.Wc/2));const need=Math.max(ha,wa/camera.aspect);camera.fov=clamp(2*Math.atan(need*1.12)/D2R,5,150);camera.updateProjectionMatrix();}
  if(camMode==='person'&&personCam){camera.position.copy(personCam.eye);camera.up.set(0,1,0);camera.lookAt(personCam.look);camera.fov=62;camera.updateProjectionMatrix();}
}
const ray=new THREE.Raycaster(),mouse=new THREE.Vector2();
function setMouse(e){const r=renderer.domElement.getBoundingClientRect();mouse.x=((e.clientX-r.left)/r.width)*2-1;mouse.y=-((e.clientY-r.top)/r.height)*2+1;ray.setFromCamera(mouse,camera);}
function groundPlane(){const s=slope(),d=S.site.dir*D2R;const {W,L}=siteDims();const n=V(-s*Math.sin(d),1,-s*Math.cos(d)).normalize();return new THREE.Plane().setFromNormalAndCoplanarPoint(n,V(W/2,0,L/2));}
let drag=null;
renderer.domElement.addEventListener('pointerdown',e=>{
  if(camMode==='pov'||camMode==='person')return;if(guideTool){guideDown(e);return;}if(measTool){measDown(e);return;}if(crowdTool){crowdDown(e);return;}setMouse(e);const hit=ray.intersectObjects(pickables,false)[0];if(!hit)return;
  const pk=hit.object.userData.pick;const arr=pk.kind==='proj'?S.projectors:pk.kind==='scr'?S.screens:pk.kind==='rsr'?S.risers:S.people;const obj=arr.find(o=>o.id===pk.id);if(!obj)return;
  const by=pk.kind==='proj'?baseAt(obj.x,obj.z,obj.lvl):pk.kind==='ppl'?personBase(obj):groundY(obj.x,obj.z);
  const plane=S.mode==='outdoor'?groundPlane():new THREE.Plane(V(0,1,0),-by);
  const gp=V();if(!ray.ray.intersectPlane(plane,gp))return;
  drag={plane,pk,obj,ox:obj.x-gp.x,oz:obj.z-gp.z,moved:false,id:e.pointerId};controls.enabled=false;renderer.domElement.setPointerCapture(e.pointerId);
  if(!S.sel||S.sel.id!==obj.id)select(pk.kind,obj.id);
});
renderer.domElement.addEventListener('pointermove',guideMove);renderer.domElement.addEventListener('pointermove',measMove);
renderer.domElement.addEventListener('pointerup',measUp);renderer.domElement.addEventListener('pointermove',crowdMove);renderer.domElement.addEventListener('pointerup',crowdUp);
renderer.domElement.addEventListener('pointermove',e=>{if(!drag)return;setMouse(e);const gp=V();if(!ray.ray.intersectPlane(drag.plane,gp))return;const {W,L}=siteDims();const pad=S.mode==='outdoor'?50:S.mode==='model'?20:0;
  drag.obj.x=+clamp(gp.x+drag.ox,-pad,W+pad).toFixed(3);drag.obj.z=+clamp(gp.z+drag.oz,-pad,L+pad).toFixed(3);snapToGuides(drag.pk.kind,drag.obj,e.altKey);drag.moved=true;draft=true;
  if(drag.pk.kind==='scr'||drag.pk.kind==='rsr'){dirty.surf=true;}dirty.objs=true;dirty.compute=true;});
const endDrag=()=>{guideUp();if(!drag)return;const was=drag;drag=null;guideSnap=null;controls.enabled=camMode==='orbit'||camMode==='top';draft=false;if(was.moved){if(was.pk.kind==='proj'&&was.obj.autoMount)applyAutoMount(was.obj);changed(was.pk.kind==='scr'||was.pk.kind==='rsr'?'surf':'obj');render();}};
renderer.domElement.addEventListener('pointerup',endDrag);renderer.domElement.addEventListener('pointercancel',endDrag);
$('#guideBtn').addEventListener('click',()=>setGuideTool(!guideTool));
let fastCam=true;try{fastCam=localStorage.getItem('throwline:fastcam')!=='0';}catch(e){}
$('#fastBtn').setAttribute('aria-pressed',fastCam);
$('#fastBtn').addEventListener('click',()=>{fastCam=!fastCam;$('#fastBtn').setAttribute('aria-pressed',fastCam);try{localStorage.setItem('throwline:fastcam',fastCam?'1':'0');}catch(e){}});
$('#beamBtn').addEventListener('click',()=>{S.beams=!S.beams;$('#beamBtn').setAttribute('aria-pressed',S.beams);dirty.compute=true;save();});

/* ---------- dimensions: floor-plan distances (square to screen faces, to walls) and height above the floor ---------- */
/* reference points: projector = centre of the body, screen = centre of its bottom edge, riser = top centre, person = feet */
function projBody(p){return modelOf(p).lm>=20000?[.75,.42,1.0]:[.5,.22,.55];}
/* ---------- mounting: roll 0 upright, 180 ceiling, ±90 portrait (+90 turns the top to the left, seen from behind) ---------- */
const MOUNTS=[['table','Table / floor (upright)',0],['ceiling','Ceiling (upside down)',180],['portL','Portrait, top to the left',90],['portR','Portrait, top to the right',-90]];
const wrap180=a=>{a=((a+180)%360+360)%360-180;return a===-180?180:a;};
function mountOf(p){const r=wrap180(+p.roll||0);return Math.abs(r)<=45?'table':Math.abs(r)>=135?'ceiling':r>0?'portL':'portR';}
const isPortrait=k=>k==='portL'||k==='portR';
function mountOK(o,k){return !o||(k==='ceiling'?o.ceil!==false:isPortrait(k)?o.port!==false:true);}
/* switch mount but keep any small roll trim the user dialled in */
function setMount(p,k){const cur=MOUNTS.find(x=>x[0]===mountOf(p))[2],to=MOUNTS.find(x=>x[0]===k)[2];p.roll=+wrap180(to+wrap180((+p.roll||0)-cur)).toFixed(2);}
/* auto: portrait for a tall target, otherwise ceiling when the lens sits above the image centre; only mounts this body allows */
function pickMount(p){const m=modelOf(p),o=orientOf(m),s=targetScreen(p);if(!s)return {k:mountOf(p)};
  const c=screenWorld(s,.5,.5).p,L=lensPos(p),d=c.clone().sub(L);let note='';
  if(chordHOf(s)>chordOf(s)*1.05&&m.rw>=m.rh){
    /* turn the top toward the side the image sits on, so upward lens shift moves the image toward the screen */
    const n=screenWorld(s,.5,.5).n,f=V(-n.x,0,-n.z);if(f.dot(d)<0)f.negate();const k=d.dot(V(-f.z,0,f.x))>.05?'portR':'portL';
    if(mountOK(o,k))return {k};note=`The ${m.name} isn't rated for portrait, so ${p.name} stays landscape.`;}
  const up=L.y>c.y+.05,k=up?'ceiling':'table';
  if(mountOK(o,k))return {k,note};return {k:'table',note:note||`The ${m.name} can't hang upside down, so ${p.name} stays upright.`};}
function applyAutoMount(p,quiet){const {k,note}=pickMount(p);if(k!==mountOf(p))setMount(p,k);if(note&&!quiet)toast(note);}
function projCenter(p){return lensPos(p).addScaledVector(projBasis(p).f,-projBody(p)[2]/2);}
/* the venue floor under a point: stage decks and risers are ignored */
function floorY(x,z){if(S.mode==='theatre'){const g=thG();return Math.max(0,z-g.zA)*g.rake;}return S.mode==='indoor'?0:groundY(x,z);}
function refOf(kind,o){return kind==='proj'?projCenter(o):kind==='scr'?screenWorld(o,.5,0).p:kind==='rsr'?V(o.x,groundY(o.x,o.z)+o.h,o.z):V(o.x,personBase(o),o.z);}
function objById(id){for(const [kind,a] of [['proj',S.projectors],['scr',S.screens],['rsr',S.risers||[]],['ppl',S.people]]){const o=a.find(x=>x.id===id);if(o)return {kind,o};}return null;}
function dimPoints(){const out=[];
  S.projectors.forEach(p=>out.push({id:p.id,t:p.name,kind:'proj',obj:p,pos:refOf('proj',p)}));
  S.screens.forEach(s=>out.push({id:s.id,t:s.name,kind:'scr',obj:s,pos:refOf('scr',s),scr:s}));
  (S.risers||[]).forEach(r=>out.push({id:r.id,t:r.name,kind:'rsr',obj:r,pos:refOf('rsr',r)}));
  S.people.forEach((h,i)=>out.push({id:h.id,t:personLabel(h,i),kind:'ppl',obj:h,pos:refOf('ppl',h),ppl:true}));return out;}
/* plan view of a screen (its mid-height line, tilt ignored): d = distance square to the face (+ in front), lat = offset from its centre line (+ right when facing it) */
function toScreenPlan(s,x,z){const c=Math.cos(s.yaw*D2R),sn=Math.sin(s.yaw*D2R),dx=x-s.x,dz=z-s.z;const lx=dx*c-dz*sn,lz=dx*sn+dz*c;
  let ux=lx,uz=0,nx=0,nz=1,edge=false;
  if(arcOf(s)){const R=Math.max(s.R,.1),A=arcOf(s),cv=s.convex?-1:1;let th=Math.atan2(lx,cv*(cv*R-lz));
    if(Math.abs(th)>A/2){th=clamp(th,-A/2,A/2);edge=true;}const l=screenLocal(s,th/A+.5,.5);ux=l.p[0];uz=l.p[2];nx=l.n[0];nz=l.n[2];}
  const ex=lx-ux,ez=lz-uz,dn=ex*nx+ez*nz;const d=edge?Math.hypot(ex,ez)*(dn<0?-1:1):dn;
  return {d,lat:lx,edge,foot:[s.x+ux*c+uz*sn,s.z-ux*sn+uz*c]};}
/* walls around a plan point as [name, axis, coordinate]; outdoor sites have none */
function wallsAt(x,z,y){
  if(S.mode==='indoor'){const {W,L}=S.room;return [['Left wall','x',0],['Right wall','x',W],['Front wall','z',0],['Back wall','z',L]];}
  if(S.mode==='theatre'){const g=thG(),t=g.t;
    if(z<g.zP)return [['Stage left wall','x',g.cx-t.stageW/2],['Stage right wall','x',g.cx+t.stageW/2],['Upstage wall','z',0],['Proscenium','z',g.zP]];
    return [['House left wall','x',g.cx-t.houseW/2],['House right wall','x',g.cx+t.houseW/2],['Proscenium','z',g.zP],['House back wall','z',g.L]];}
  if(S.mode==='model'&&BVH){const out=[];
    [['−X wall','x',-1,0],['+X wall','x',1,0],['−Z wall','z',0,-1],['+Z wall','z',0,1]].forEach(([t,ax,dx,dz])=>{const d=V(dx,0,dz);
      const h=bvhRay(V(x,y,z),d,500)||bvhRay(V(x,floorY(x,z)+1.2,z),d,500);if(h)out.push([t,ax,ax==='x'?h.point.x:h.point.z]);});return out;}
  return [];}
/* every dimension for one object: lines (a→b, optional leg), a tag for the 3D view, a row for the side panel, and e: what typing
   a new value changes. Numbers in .ed spans can be clicked and typed over */
const edSpan=(p,t)=>`<span class="ed" data-p="${p}" title="Click, type a distance, press Enter">${t}</span>`;
function dimsFor(A,walls){const out=[],{x,z}=A.pos,f=floorY(x,z),at=(px,pz)=>V(px,floorY(px,pz),pz),yEd=A.kind==='proj'||A.kind==='scr',hy=A.pos.y-f;
  out.push({k:'y',m:hy,e:yEd?{t:'y'}:null,a:V(x,f,z),b:A.pos.clone(),tag:`<i class="y">${A.scr?'Bottom edge':'Height'} ${yEd?edSpan('v',fmtLen(hy)):fmtLen(hy)}</i>`,row:[A.scr?'Bottom edge above floor':'Height above floor',fmtLen(hy)]});
  if(walls)wallsAt(x,z,A.pos.y).forEach(([t,ax,v])=>{const b=ax==='x'?at(v,z):at(x,v);const m=Math.abs(ax==='x'?v-x:v-z);
    out.push({k:ax,m,e:{t:'wall',ax,v},a:at(x,z),b,tag:`<i class="d">${esc(t)}</i>${edSpan('v',fmtLen(m))}`,row:['To '+t,fmtLen(m)]});});
  S.screens.forEach(s=>{if(A.scr===s)return;const r=toScreenPlan(s,x,z),side=Math.abs(r.lat)<.0005?'on':r.lat<0?'left of':'right of';
    const pd=fmtLen(Math.abs(r.d)),perp=`${pd}${r.d<0?' behind':''}${r.edge?' to its end':''}`;
    out.push({k:'s',e:{t:'scr',s,d:r.d,lat:r.lat},a:at(x,z),b:at(...r.foot),leg:arcOf(s)?null:[at(...r.foot),at(s.x,s.z)],
      tag:`<i class="d">${esc(s.name)}</i><i class="z">⟂ ${edSpan('perp',pd)}${r.d<0?' behind':''}${r.edge?' to its end':''}</i><i class="x">${side==='on'?edSpan('lat','on centre'):edSpan('lat',fmtLen(Math.abs(r.lat)))+' '+(side==='left of'?'L':'R')}</i>`,
      row:[`To ${s.name} (square to face)`,`${perp} · ${side==='on'?'on centre line':fmtLen(Math.abs(r.lat))+' '+side+' centre'}`]});});
  return out;}
/* what the 3D view shows for the selected object: height, the nearest wall each way, and its screen (a projector's target, else the nearest) */
function liveDims(A){const all=dimsFor(A,true),out=all.filter(d=>d.k==='y');
  ['x','z'].forEach(ax=>{const ws=all.filter(d=>d.e&&d.e.t==='wall'&&d.k===ax);if(ws.length)out.push(ws.reduce((a,b)=>a.m<=b.m?a:b));});
  const sc=all.filter(d=>d.k==='s');if(sc.length){const t=A.kind==='proj'?targetScreen(A.obj):null;out.push(sc.find(d=>d.e.s===t)||sc.reduce((a,b)=>Math.abs(a.e.d)<=Math.abs(b.e.d)?a:b));}
  return out;}
/* typed lengths: 12 · 12.5 · 12' 6" · 12 6 (feet and inches) · 150" · 3.8 m · 380 cm; a bare number is in the current units */
function parseLen(t){t=String(t).trim().toLowerCase().replace(/[′’]/g,"'").replace(/[″”]/g,'"');if(!t)return null;const n='(\\d*\\.?\\d+)';let m;
  if((m=t.match(new RegExp(`^${n}\\s*(?:'|ft|feet|foot)\\s*(?:${n}\\s*(?:"|in|inch|inches)?)?$`))))return (+m[1]+(m[2]?+m[2]/12:0))/FT;
  if((m=t.match(new RegExp(`^${n}\\s*(?:"|in|inch|inches)$`))))return +m[1]*.0254;
  if((m=t.match(new RegExp(`^${n}\\s*(mm|cm|m)$`))))return +m[1]*{m:1,cm:.01,mm:.001}[m[2]];
  if(S.units==='ft'&&(m=t.match(new RegExp(`^${n}\\s+${n}$`))))return (+m[1]+ +m[2]/12)/FT;
  if((m=t.match(new RegExp(`^${n}$`))))return fromD(+m[1]);return null;}
/* move the object so the clicked dimension reads v metres */
function applyDim(dim,part,v){const hit=objById(dim.id);if(!hit)return;const {kind,o}=hit,ref=()=>refOf(kind,o);
  if(dim.e.t==='y'){const p=ref(),cur=p.y-floorY(p.x,p.z);if(kind==='proj')o.h=+(o.h+v-cur).toFixed(4);else o.elev=+(o.elev+v-cur).toFixed(4);}
  else if(dim.e.t==='wall'){const {ax,v:w}=dim.e,c=ref()[ax];o[ax]=+(o[ax]+w+(c>=w?1:-1)*v-c).toFixed(4);}
  else{const s=dim.e.s,c=Math.cos(s.yaw*D2R),sn=Math.sin(s.yaw*D2R);
    /* lateral runs along the screen's own x axis; square distance along the face normal at the foot (curved screens settle in a few steps) */
    for(let it=0;it<6;it++){const p=ref(),r=toScreenPlan(s,p.x,p.z);let dx,dz,err;
      if(part==='lat'){err=(r.lat<0?-1:1)*v-r.lat;dx=c;dz=-sn;}
      else{err=(r.d<0?-1:1)*v-r.d;const fx=p.x-r.foot[0],fz=p.z-r.foot[1],fl=Math.hypot(fx,fz),k=r.d<0?-1:1;if(fl>1e-6){dx=fx/fl*k;dz=fz/fl*k;}else{dx=sn;dz=c;}}
      if(Math.abs(err)<1e-4)break;o.x+=dx*err;o.z+=dz*err;}
    o.x=+o.x.toFixed(4);o.z=+o.z.toFixed(4);}
  if(kind==='proj'&&o.autoMount)applyAutoMount(o,true);changed(kind==='scr'||kind==='rsr'?'surf':'obj');render();}
function editDim(tag,b,dim,part){if(tag._edit)return;tag._edit=true;
  const cur=part==='lat'?Math.abs(dim.e.lat):part==='perp'?Math.abs(dim.e.d):dim.m;
  const inp=el('input','edin');inp.type='text';inp.value=String(+toD(cur).toFixed(2));inp.size=Math.max(4,inp.value.length+1);inp.setAttribute('aria-label','Distance in '+S.units);
  b.replaceWith(inp);tag._bw=0;inp.focus();inp.select();
  const done=ok=>{if(!tag._edit)return;tag._edit=false;tag._h='';if(!ok)return;const v=parseLen(inp.value);
    if(v==null||v<0){toast(`Type a distance, like 12, 12.5, 12' 6" or 3.8 m`);return;}applyDim(dim,part,v);};
  inp.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'){e.preventDefault();done(true);}else if(e.key==='Escape'){e.preventDefault();done(false);}});
  inp.addEventListener('blur',()=>done(false));}
labelsEl.addEventListener('pointerdown',e=>{const b=e.target.closest('.ed');if(!b)return;e.stopPropagation();e.preventDefault();
  const tag=b.closest('.tag'),dim=distLast[+tag.dataset.id.split(':').pop()];if(dim&&dim.e)editDim(tag,b,dim,b.dataset.p);});
function distPairs(){if(S.dist==='off'||camMode==='pov'||!S.sel)return [];const a=dimPoints().find(o=>o.id===S.sel.id);return a?liveDims(a).map(d=>({...d,id:a.id})):[];}
const distLines=new THREE.LineSegments(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({vertexColors:true,depthTest:false,transparent:true,opacity:.9}));
distLines.renderOrder=10;distLines.frustumCulled=false;scene.add(distLines);
let distLast=[];
function updateDistances(){const dims=distPairs();distLast=dims;const P=[],C=[];
  const col={x:TC['--ax-x'],y:TC['--ax-y'],z:TC['--ax-z'],s:TC['--accent']};
  const seg=(a,b,c)=>{P.push(a.x,a.y,a.z,b.x,b.y,b.z);C.push(c.r,c.g,c.b,c.r,c.g,c.b);};
  dims.forEach(d=>{seg(d.a,d.b,col[d.k]);if(d.leg)seg(d.leg[0],d.leg[1],TC['--edge']);});
  measSegs(seg);crowdSegs(seg);
  distLines.geometry.dispose();const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));distLines.geometry=g;distLines.visible=P.length>0;
  $('#dimnote').hidden=!dims.some(d=>d.e);}
function setDist(v){S.dist=v;$('#dimBtn').setAttribute('aria-pressed',v!=='off'?'true':'false');save();}
$('#dimBtn').addEventListener('click',()=>setDist(S.dist==='off'?'sel':'off'));

/* ============================== GUIDES ============================== */
/* dotted reference lines that run along one axis: run 'x' = across the room (pinned by depth z and height y), 'z' = front to back
   (pinned by x and y), 'y' = vertical (pinned by x and z). Stored in world metres; refX / refZ pick the wall the panel measures from */
const GUIDE_COLORS=['#3E8FD8','#E8873A','#3FB27F','#C55BC4','#D9C14A','#E05A5A'];
const RUN_NAME={x:'across',z:'front to back',y:'vertical'};
let guideSel=null,guideSnap=null,guideTool=false,gDrag=null;
function wallNames(){return S.mode==='indoor'?{left:'left wall',right:'right wall',front:'front wall',back:'back wall'}
  :S.mode==='theatre'?{left:'left side',right:'right side',front:'upstage wall',back:'house back wall'}:{left:'left edge',right:'right edge',front:'front edge',back:'back edge'};}
function siteH(){return S.mode==='indoor'?S.room.H:S.mode==='theatre'?thG().H:S.mode==='model'&&MODELGEO?MODELGEO.size[1]:10;}
function newGuide(run,over={}){const {W,L}=siteDims();
  return Object.assign({id:uid('g'),name:'Guide '+(S.guides.length+1),run,x:+(W/2).toFixed(3),z:+(L/2).toFixed(3),y:2.4,floor:true,refX:'left',refZ:'front',color:GUIDE_COLORS[S.guides.length%GUIDE_COLORS.length]},over);}
/* the panel's value on one axis: distance from the chosen wall (x, z) or height (y) */
function gFrom(g,ax){const {W,L}=siteDims();return ax==='x'?(g.refX==='right'?W-g.x:g.x):ax==='z'?(g.refZ==='back'?L-g.z:g.z):g.y;}
function gSetFrom(g,ax,v){const {W,L}=siteDims();if(ax==='x')g.x=+(g.refX==='right'?W-v:v).toFixed(4);else if(ax==='z')g.z=+(g.refZ==='back'?L-v:v).toFixed(4);else g.y=+v.toFixed(4);}
function guideText(g){const w=wallNames(),p=[];if(g.run!=='x')p.push(`${fmtLen(gFrom(g,'x'))} from ${w[g.refX]}`);
  if(g.run!=='z')p.push(`${fmtLen(gFrom(g,'z'))} from ${w[g.refZ]}`);if(g.run!=='y')p.push(g.floor?'on the floor':`${fmtLen(g.y)} high`);return p.join(', ');}
/* a guide's points: floor guides follow the ground (rake, slope, stage deck), raised and vertical ones are straight */
function guideEnds(g){const {W,L}=siteDims(),pad=S.mode==='outdoor'||S.mode==='model'?2:0;
  if(g.run==='x')return [V(-pad,g.y,g.z),V(W+pad,g.y,g.z)];if(g.run==='z')return [V(g.x,g.y,-pad),V(g.x,g.y,L+pad)];
  return [V(g.x,groundY(g.x,g.z),g.z),V(g.x,Math.max(siteH(),groundY(g.x,g.z)+1),g.z)];}
function guideAt(g,k){const [a,b]=guideEnds(g),p=a.lerp(b,k);if(g.floor&&g.run!=='y')p.y=groundY(p.x,p.z)+.01;return p;}
function guidePoints(g){if(!g.floor||g.run==='y')return guideEnds(g);const n=64,out=[];for(let i=0;i<=n;i++)out.push(guideAt(g,i/n));return out;}
function guideLine(pts,color,opacity,solid){const m=solid?new THREE.LineBasicMaterial({color,transparent:true,opacity,depthTest:false})
    :new THREE.LineDashedMaterial({color,dashSize:.3,gapSize:.18,transparent:true,opacity,depthTest:false});
  const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),m);if(!solid)l.computeLineDistances();l.renderOrder=9;l.frustumCulled=false;return l;}
/* the tool's tape: from the wall to the guide, drawn on the floor for floor guides */
function tapeEnds(d){const A=d.P.clone(),B=d.P.clone().addScaledVector(d.a,d.t);if(d.g&&d.g.floor&&d.g.run!=='y'){A.y=groundY(A.x,A.z)+.01;B.y=groundY(B.x,B.z)+.01;}return [A,B];}
function buildGuides(){disposeGroup(G.guides);
  (S.guides||[]).forEach(g=>{const hi=g.id===guideSel||g.id===guideSnap;G.guides.add(guideLine(guidePoints(g),new THREE.Color(g.color),hi?1:.7));});
  if(gDrag&&gDrag.g){G.guides.add(guideLine(guidePoints(gDrag.g),TC['--accent'],1));G.guides.add(guideLine(tapeEnds(gDrag),TC['--accent'],1,true));}}
/* a label on each guide, at the point nearest the orbit target, plus the live tape-measure readout while dragging one out */
function guideLabels(items){
  if(S.guideText!==false)(S.guides||[]).forEach(g=>{const [a,b]=guideEnds(g),d=b.clone().sub(a),k=clamp(controls.target.clone().sub(a).dot(d)/Math.max(1e-9,d.lengthSq()),.04,.96);
    items.push({id:'g:'+g.id,dist:true,cls:'gtag',sel:g.id===guideSel,pos:guideAt(g,k),h:`<i class="d gname" title="Double-click to rename">${esc(g.name)}</i>${esc(guideText(g))}${guideTool||g.id===guideSel?`<button type="button" class="gx" data-gdel="${g.id}" title="Delete this guide" aria-label="Delete ${esc(g.name)}">×</button>`:''}`});});
  if(gDrag&&gDrag.g)items.push({id:'g:drag',dist:true,pos:(([A,B])=>A.lerp(B,.5))(tapeEnds(gDrag)),h:`<i class="d">${esc(gDrag.from)}</i>${gDrag.typed?esc(gDrag.typed)+' '+S.units+' ↵':fmtLen(gDrag.t)}`});}
function selectGuide(id){guideSel=id;buildGuides();if(tab==='venue')render();}
function deleteGuide(id){const g=S.guides.find(x=>x.id===id);if(!g)return;S.guides=S.guides.filter(x=>x!==g);if(guideSel===id)guideSel=null;changed('obj');render();toast(`Deleted ${g.name}`);}
labelsEl.addEventListener('pointerdown',e=>{const t=e.target.closest('.gtag');if(!t||e.target.closest('.edin'))return;e.stopPropagation();e.preventDefault();
  const del=e.target.closest('[data-gdel]');if(del){deleteGuide(del.dataset.gdel);return;}selectGuide(t.dataset.id.slice(2));});
/* double-click a guide's name in the 3D view to rename it in place: Enter or clicking away keeps it, Esc cancels */
function renameGuide(tag,g){const nm=tag.querySelector('.gname');if(!nm||tag._edit)return;tag._edit=true;
  const inp=el('input','edin');inp.type='text';inp.value=g.name;inp.size=Math.max(8,g.name.length+2);inp.setAttribute('aria-label','Guide name');
  nm.replaceWith(inp);tag._bw=0;inp.focus();inp.select();
  const done=ok=>{if(!tag._edit)return;tag._edit=false;tag._h='';const v=inp.value.trim();if(ok&&v&&v!==g.name){g.name=v;save();if(tab==='venue')render();}};
  inp.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'){e.preventDefault();done(true);}else if(e.key==='Escape'){e.preventDefault();done(false);}});
  inp.addEventListener('blur',()=>done(true));}
labelsEl.addEventListener('dblclick',e=>{const t=e.target.closest('.gtag');if(!t||e.target.closest('.edin,[data-gdel]'))return;const g=S.guides.find(x=>x.id===t.dataset.id.slice(2));if(g)renameGuide(t,g);});
function sameGuide(a,b){return a.run===b.run&&(a.run==='x'||Math.abs(a.x-b.x)<.005)&&(a.run==='z'||Math.abs(a.z-b.z)<.005)&&(a.run==='y'||(!!a.floor===!!b.floor&&(a.floor||Math.abs(a.y-b.y)<.005)));}
function addGuide(run,over){const g=newGuide(run,over);const dup=S.guides.find(x=>sameGuide(x,g));
  if(dup){guideSel=dup.id;buildGuides();toast(`${dup.name} is already there`);if(tab!=='venue')setTab('venue');else render();return dup;}S.guides.push(g);guideSel=g.id;changed('obj');if(tab!=='venue')setTab('venue');else render();return g;}

/* ---------- tape-measure tool: click a wall / screen / floor, drag away from it, release (or click again) to drop a guide ---------- */
const GUIDE_HINT='Guide tool: drag out guides from a wall, screen or the floor (keys below)';
function setGuideTool(on){guideTool=on;if(on&&crowdTool)setCrowdTool(null);if(on&&measTool)setMeasTool(false);$('#guideBtn').setAttribute('aria-pressed',on?'true':'false');$('#guideHelp').hidden=!on;renderer.domElement.style.cursor=on?'crosshair':'';
  if(!on)cancelGuide();$('#hint').textContent=on?GUIDE_HINT:'Drag objects to move them · drag space to orbit · WASD to walk, Q/E down/up, Shift for faster';}
/* what a click hit: the wall the guide is measured from (axis + unit vector into the room) and the run along that wall.
   A floor or ceiling click measures from the nearest wall, starting under the cursor */
const roundT=t=>{const st=S.units==='ft'?1/12/FT:.01;return Math.max(0,Math.round(t/st)*st);};
function guideStart(hit,viewDir){const {W,L}=siteDims(),w=wallNames(),n=hit.n.clone();if(n.dot(viewDir)>0)n.negate();
  let ax=Math.abs(n.y)>=Math.max(Math.abs(n.x),Math.abs(n.z))?'y':Math.abs(n.x)>=Math.abs(n.z)?'x':'z';
  const P=hit.point.clone(),scr=String(hit.key||'').startsWith('scr:'),onFloor=ax==='y';let t=0;
  if(onFloor){const c=[['x',P.x,1],['x',W-P.x,-1],['z',P.z,1],['z',L-P.z,-1]].sort((u,v)=>u[1]-v[1])[0];
    ax=c[0];t=c[1];P[ax]=c[2]>0?0:ax==='x'?W:L;n.set(ax==='x'?c[2]:0,0,ax==='z'?c[2]:0);}
  const a=V(ax==='x'?Math.sign(n.x)||1:0,0,ax==='z'?Math.sign(n.z)||1:0);P[ax]=+P[ax].toFixed(4);
  const from=ax==='x'?w[P.x<W/2?'left':'right']:scr?'screen':w[P.z<L/2?'front':'back'];
  return {P,a,ax,run:ax==='x'?'z':'x',t:roundT(t),typed:'',from,onFloor,y0:hit.point.y,refX:P.x<W/2?'left':'right',refZ:P.z<L/2?'front':'back',moved:false,sx:0,sy:0};}
/* the guide the tool would drop now: on the floor, t from the wall (or a vertical line there) */
function guideFromDrag(d){const Q=d.P.clone().addScaledVector(d.a,d.t);
  return {id:'drag',name:'',run:d.run,x:+Q.x.toFixed(4),z:+Q.z.toFixed(4),y:0,floor:true,refX:d.refX,refZ:d.refZ,color:'#000'};}
/* pick only faces you can see (walls are one-sided, so a ceiling seen from above is skipped) */
function guideDown(e){setMouse(e);const hit=castRay(ray.ray.origin,ray.ray.direction,surfaces.filter(s=>!s.isModel).map(s=>s.mesh));
  if(gDrag){commitGuide();return;}/* second click of click-move-click */
  if(!hit){toast('Click a wall, screen or the floor to measure from it.');return;}
  gDrag=guideStart(hit,ray.ray.direction);gDrag.sx=e.clientX;gDrag.sy=e.clientY;gDrag.g=guideFromDrag(gDrag);
  controls.enabled=false;renderer.domElement.setPointerCapture(e.pointerId);buildGuides();}
function guideMove(e){if(!gDrag)return;setMouse(e);if(Math.hypot(e.clientX-gDrag.sx,e.clientY-gDrag.sy)>4)gDrag.moved=true;if(gDrag.typed)return;
  /* from the floor: follow the cursor across the floor. From a wall: intersect the mouse ray with the plane through the offset
     axis that faces the camera. Either way, read the distance along the axis */
  const a=gDrag.a,cd=ray.ray.direction,Q=V();let pl;
  if(gDrag.onFloor)pl=new THREE.Plane(V(0,1,0),-gDrag.y0);
  else{const m=cd.clone().sub(a.clone().multiplyScalar(cd.dot(a)));if(m.lengthSq()<1e-6)return;pl=new THREE.Plane().setFromNormalAndCoplanarPoint(m.normalize(),gDrag.P);}
  if(!ray.ray.intersectPlane(pl,Q))return;gDrag.t=roundT(Q.clone().sub(gDrag.P).dot(a));gDrag.g=guideFromDrag(gDrag);buildGuides();}
function guideUp(){if(!gDrag)return;if(gDrag.moved&&!gDrag.typed)commitGuide();/* a plain click leaves it following the mouse until the next click */}
function commitGuide(){const d=gDrag;if(!d)return;gDrag=null;controls.enabled=camMode==='orbit'||camMode==='top';
  if(d.t<=0&&!d.typed){buildGuides();return;}const g=d.g;
  addGuide(g.run,{x:g.x,z:g.z,floor:true,refX:g.refX,refZ:g.refZ,name:`Guide ${S.guides.length+1}`});}
function cancelGuide(){if(!gDrag)return;gDrag=null;controls.enabled=camMode==='orbit'||camMode==='top';buildGuides();}
window.addEventListener('keydown',e=>{if(!guideTool||typing(e))return;
  if(e.key==='Escape'){if(gDrag)cancelGuide();else setGuideTool(false);e.preventDefault();return;}
  if(!gDrag){if((e.key==='Delete'||e.key==='Backspace')&&guideSel){deleteGuide(guideSel);e.preventDefault();}return;}const k=e.key.toLowerCase();
  if(k==='v'){gDrag.run=gDrag.run==='y'?(gDrag.ax==='x'?'z':'x'):'y';}
  else if(/^[0-9.]$/.test(e.key)){gDrag.typed+=e.key;}
  else if(e.key==='Backspace'){gDrag.typed=gDrag.typed.slice(0,-1);}
  else if(e.key==='Enter'){const v=parseFloat(gDrag.typed);if(isFinite(v)&&v>=0){gDrag.t=fromD(v);gDrag.g=guideFromDrag(gDrag);gDrag.typed='';commitGuide();}e.preventDefault();return;}
  else return;
  e.preventDefault();e.stopImmediatePropagation();gDrag.g=guideFromDrag(gDrag);buildGuides();},true);

/* ============================== MEASURE ============================== */
/* point-to-point tape: click a start and an end. Ends snap to named points on objects (stored by object id, so a measurement follows
   the object when it moves) or land on a wall, screen or the floor (stored as a fixed point). S.measures = [{id, a, b}] */
const SCR_PTS=[[.5,.5,'centre'],[0,0,'bottom-left corner'],[1,0,'bottom-right corner'],[0,1,'top-left corner'],[1,1,'top-right corner'],[.5,0,'bottom edge'],[.5,1,'top edge'],[0,.5,'left edge'],[1,.5,'right edge']];
const RSR_PTS=[[0,0,'top centre'],[-1,-1,'top corner'],[1,-1,'top corner'],[-1,1,'top corner'],[1,1,'top corner']];
let measTool=false,measA=null,measHover=null,mDown=null;
function endPos(e){const f=a=>(a||[]).find(o=>o.id===e.id);
  if(e.k==='proj'){const p=f(S.projectors);return p?(e.pt==='lens'?lensPos(p):projCenter(p)):null;}
  if(e.k==='scr'){const s=f(S.screens);return s?screenWorld(s,e.u,e.v).p:null;}
  if(e.k==='rsr'){const r=f(S.risers);if(!r)return null;const [cx,cz]=RSR_PTS[e.c]||RSR_PTS[0];return V(cx*r.w/2,r.h,cz*r.d/2).applyMatrix4(riserMatrix(r));}
  if(e.k==='ppl'){const h=f(S.people);return h?V(h.x,personBase(h)+(e.pt==='eyes'?personH(h)-.11:0),h.z):null;}
  return V(e.x,e.y,e.z);}
function endName(e){const f=a=>(a||[]).find(o=>o.id===e.id);
  if(e.k==='proj'){const p=f(S.projectors);return p?`${p.name} ${e.pt==='lens'?'lens':'body centre'}`:'';}
  if(e.k==='scr'){const s=f(S.screens),n=SCR_PTS.find(q=>q[0]===e.u&&q[1]===e.v);return s?`${s.name} ${n?n[2]:'point'}`:'';}
  if(e.k==='rsr'){const r=f(S.risers);return r?`${r.name} ${(RSR_PTS[e.c]||RSR_PTS[0])[2]}`:'';}
  if(e.k==='ppl'){const i=S.people.findIndex(o=>o.id===e.id);return i<0?'':`${personLabel(S.people[i],i)} ${e.pt==='eyes'?'eyes':'feet'}`;}
  return e.t||'point';}
function measAnchors(){const out=[];
  S.projectors.forEach(p=>{out.push({k:'proj',id:p.id,pt:'lens'},{k:'proj',id:p.id,pt:'body'});});
  S.screens.forEach(s=>SCR_PTS.forEach(([u,v])=>out.push({k:'scr',id:s.id,u,v})));
  (S.risers||[]).forEach(r=>RSR_PTS.forEach((q,c)=>out.push({k:'rsr',id:r.id,c})));
  S.people.forEach(h=>{out.push({k:'ppl',id:h.id,pt:'feet'},{k:'ppl',id:h.id,pt:'eyes'});});
  return out;}
/* what the cursor would pick: the nearest named point within 14 px, otherwise whatever surface is under it */
function measSnap(e){setMouse(e);const r=renderer.domElement.getBoundingClientRect(),mx=e.clientX-r.left,my=e.clientY-r.top;let best=null,bd=14;
  for(const a of measAnchors()){const p=endPos(a);if(!p)continue;const v=p.clone().project(camera);if(v.z>1||v.z<-1)continue;
    const d=Math.hypot((v.x+1)/2*r.width-mx,(1-v.y)/2*r.height-my);if(d<bd){bd=d;best={e:a,pos:p};}}
  if(best)return best;
  const hit=castRay(ray.ray.origin,ray.ray.direction,surfaces.filter(s=>!s.isModel).map(s=>s.mesh));
  if(!hit)return null;const sf=surfaces.find(s=>s.key===hit.key),p=hit.point;
  return {e:{k:'pt',x:+p.x.toFixed(4),y:+p.y.toFixed(4),z:+p.z.toFixed(4),t:sf?sf.label:'model surface'},pos:p.clone()};}
function measInfo(a,b){return {tot:a.distanceTo(b),plan:Math.hypot(b.x-a.x,b.z-a.z),rise:Math.abs(b.y-a.y)};}
/* lines for updateDistances: the tape, its floor/height legs when it slopes, and a small cross at each end */
function measSegs(seg){if(camMode==='pov')return;const ac=TC['--accent'],ed=TC['--edge'];
  const draw=(a,b)=>{seg(a,b,ac);const m=measInfo(a,b);if(m.plan>.02&&m.rise>.02){const lo=a.y<b.y?a:b,hi=lo===a?b:a,c=V(hi.x,lo.y,hi.z);seg(lo,c,ed);seg(c,hi,ed);}
    [a,b].forEach(p=>{const k=.08;seg(p.clone().add(V(-k,0,0)),p.clone().add(V(k,0,0)),ac);seg(p.clone().add(V(0,0,-k)),p.clone().add(V(0,0,k)),ac);seg(p.clone().add(V(0,-k,0)),p.clone().add(V(0,k,0)),ac);});};
  const keep=S.measures.filter(m=>endPos(m.a)&&endPos(m.b));if(keep.length!==S.measures.length){S.measures=keep;save();}
  S.measures.forEach(m=>draw(endPos(m.a),endPos(m.b)));
  if(measTool&&measA&&measHover)draw(measA.pos,measHover.pos);
  else if(measTool&&measHover){const p=measHover.pos,k=.12;seg(p.clone().add(V(-k,0,0)),p.clone().add(V(k,0,0)),ac);seg(p.clone().add(V(0,0,-k)),p.clone().add(V(0,0,k)),ac);seg(p.clone().add(V(0,-k,0)),p.clone().add(V(0,k,0)),ac);}}
function measText(a,b,ea,eb,id){const m=measInfo(a,b);
  return `<span class="mv" title="${esc(endName(ea)+' to '+endName(eb))}">${fmtLen(m.tot)}</span>${m.plan>.02&&m.rise>.02?`<i class="d"> floor ${fmtLen(m.plan)} · height ${fmtLen(m.rise)}</i>`:''}${id?`<button type="button" class="gx" data-mdel="${id}" title="Delete this measurement" aria-label="Delete measurement">×</button>`:''}`;}
function measLabels(items){if(camMode==='pov')return;
  S.measures.forEach(m=>{const a=endPos(m.a),b=endPos(m.b);if(a&&b)items.push({id:'m:'+m.id,dist:true,cls:'mtag',pos:a.clone().lerp(b,.5),h:measText(a,b,m.a,m.b,m.id)});});
  if(!measTool||!measHover)return;
  if(measA)items.push({id:'m:live',dist:true,pos:measA.pos.clone().lerp(measHover.pos,.5),h:measText(measA.pos,measHover.pos,measA.e,measHover.e)});
  items.push({id:'m:snap',dist:true,dh:true,pos:measHover.pos,h:`<i class="d">${esc(endName(measHover.e))}</i>`});}
const MEAS_HINT='Measure: click a start point, then an end point · snaps to lenses, screen corners and edges, people, risers · Esc to stop';
function setMeasTool(on){measTool=on;if(on&&crowdTool)setCrowdTool(null);measA=null;measHover=null;$('#measBtn').setAttribute('aria-pressed',on?'true':'false');
  if(on&&guideTool)setGuideTool(false);renderer.domElement.style.cursor=on?'crosshair':'';
  $('#hint').textContent=on?MEAS_HINT:'Drag objects to move them · drag space to orbit · WASD to walk, Q/E down/up, Shift for faster';}
/* a click (not a drag, which still orbits) sets the start, then the end */
function measDown(e){mDown={x:e.clientX,y:e.clientY};}
function measUp(e){if(!measTool||!mDown)return;const moved=Math.hypot(e.clientX-mDown.x,e.clientY-mDown.y)>5;mDown=null;if(moved)return;
  const s=measSnap(e);if(!s){toast('Click a projector, screen, person, wall or the floor.');return;}
  if(!measA){measA=s;return;}
  if(s.pos.distanceTo(measA.pos)<.005)return;
  S.measures.push({id:uid('m'),a:measA.e,b:s.e});measA=null;save();if(tab==='rep')render();}
function measMove(e){if(!measTool||e.buttons)return;measHover=measSnap(e);}
function deleteMeasure(id){S.measures=S.measures.filter(m=>m.id!==id);save();if(tab==='rep')render();}
labelsEl.addEventListener('pointerdown',e=>{const b=e.target.closest('[data-mdel]');if(!b)return;e.stopPropagation();e.preventDefault();deleteMeasure(b.dataset.mdel);});
window.addEventListener('keydown',e=>{if(!measTool||typing(e)||e.key!=='Escape')return;if(measA)measA=null;else setMeasTool(false);e.preventDefault();});
$('#measBtn').addEventListener('click',()=>setMeasTool(!measTool));

/* ---------- snapping: a dragged object's floor position locks onto guides near it. Floor and vertical guides work like a
   floor plan (any height); a raised guide only grabs objects near its height ---------- */
function objSpan(kind,o){if(kind==='proj'){const y=lensPos(o).y;return [y-.6,y+.6];}
  if(kind==='scr'){const b=groundY(o.x,o.z)+o.elev;return [b,b+o.h];}if(kind==='rsr'){const b=groundY(o.x,o.z);return [b,b+o.h];}
  const b=personBase(o);return [b,b+personH(o)];}
function snapToGuides(kind,o,alt){guideSnap=null;if(!S.snap||alt||!S.guides.length)return;const {W,L}=siteDims(),tol=clamp(Math.max(W,L)*.015,.1,.5),[lo,hi]=objSpan(kind,o);
  let bx=null,bz=null;
  for(const g of S.guides){if(g.run!=='y'&&!g.floor&&(g.y<lo-1||g.y>hi+1))continue;
    if(g.run!=='x'){const d=Math.abs(o.x-g.x);if(d<tol&&(!bx||d<bx.d))bx={d,v:g.x,id:g.id};}
    if(g.run!=='z'){const d=Math.abs(o.z-g.z);if(d<tol&&(!bz||d<bz.d))bz={d,v:g.z,id:g.id};}}
  if(bx){o.x=bx.v;guideSnap=bx.id;}if(bz){o.z=bz.v;guideSnap=bz.id;}}

/* ---------- panel: Venue → Guides ---------- */
function renderGuides(){const w=wallNames();
  const s=sec('Guides',[btn('+ Across',()=>addGuide('x')),btn('+ Front–back',()=>addGuide('z')),btn('+ Vertical',()=>addGuide('y'))]);
  s.append(el('p','note','Dotted lines on the floor at set distances from the walls, like a floor plan or tape on the deck. Add one here, or turn on Guide in the 3D view and drag one out from a wall, screen or the floor. Dragged projectors, screens, risers and people snap over nearby guides at any height (hold Alt to drag without snapping). To rename a guide, double-click its name in the 3D view, or select it here and change Name.'));
  const list=el('div','list');
  S.guides.forEach(g=>{const it=el('button','item');it.type='button';it.setAttribute('aria-current',g.id===guideSel?'true':'false');const d=el('span','dot');d.style.background=g.color;
    const mid=el('div');mid.style.minWidth='0';mid.append(el('div','nm',esc(g.name)),el('div','sub',esc(RUN_NAME[g.run]+' · '+guideText(g))));
    it.append(d,mid,el('div','ro'));it.addEventListener('click',()=>{guideSel=g.id===guideSel?null:g.id;buildGuides();render();});
    const row=el('div','grow'),x=btn('×',()=>deleteGuide(g.id),'btn sm danger');x.title='Delete '+g.name;x.setAttribute('aria-label','Delete '+g.name);row.append(it,x);list.append(row);});
  if(!S.guides.length)list.append(el('p','note','No guides yet.'));
  s.append(list,chk(S,'guideText','Show guide measurements in the 3D view',{on:'none'}),chk(S,'snap','Snap dragged objects to guides',{on:'none'}));panel.append(s);
  const g=S.guides.find(x=>x.id===guideSel);if(!g)return;
  const e=sec(g.name,[btn('Duplicate',()=>{const c={...g,id:uid('g'),name:g.name+' copy'};if(g.run==='x')c.z=+(g.z+.5).toFixed(4);else c.x=+(g.x+.5).toFixed(4);S.guides.push(c);guideSel=c.id;changed('obj');render();}),
    btn('Delete',()=>{S.guides=S.guides.filter(x=>x!==g);guideSel=null;changed('obj');render();},'btn sm danger')]);
  const gr=el('div','grid2');
  const nm=el('input');nm.type='text';nm.id='f-'+g.id+'-name';nm.value=g.name;nm.addEventListener('input',()=>{g.name=nm.value;changed();});
  const cl=el('input');cl.type='color';cl.id='f-'+g.id+'-color';cl.value=g.color;cl.style.height='28px';cl.addEventListener('input',()=>{g.color=cl.value;changed('obj');});
  gr.append(fld('Name',nm),fld('Colour',cl),fld('Runs',sel(g,'run',[['x','Across the room'],['z','Front to back'],['y','Vertical (floor to ceiling)']],{on:'obj',after:render}),{wide:true}));
  /* each pinned value is edited as a distance from the chosen wall */
  const proxy=ax=>({get v(){return gFrom(g,ax);},set v(val){gSetFrom(g,ax,val);}});
  if(g.run!=='x')gr.append(fld('Across',num(proxy('x'),'v',{id:'f-'+g.id+'-x',min:-500,max:1500})),fld('Measured from',sel(g,'refX',[['left',w.left],['right',w.right]],{on:'obj',after:render})));
  if(g.run!=='z')gr.append(fld('Depth',num(proxy('z'),'v',{id:'f-'+g.id+'-z',min:-500,max:1500})),fld('Measured from',sel(g,'refZ',[['front',w.front],['back',w.back]],{on:'obj',after:render})));
  if(g.run!=='y'){const f=el('div','fld wide');f.append(chk(g,'floor','On the floor (follows rakes and slopes)',{on:'obj',after:render}));gr.append(f);
    if(!g.floor)gr.append(fld('Height',num(g,'y',{min:-50,max:300})));}
  e.append(gr,el('p','note','Guides sit on the floor like a floor plan. Untick “On the floor” to raise one to a fixed height (above the floor datum: the room floor, or the house floor at the front of the stage in a theatre). Changing “Measured from” keeps the guide where it is and just measures it from the other wall.'));
  panel.append(e);}

/* ---------- labels ---------- */
function updateLabels(){
  const items=[];S.projectors.forEach(p=>items.push({id:p.id,t:p.name,c:p.color,pos:lensPos(p).add(V(0,.45,0))}));
  S.screens.forEach(s=>items.push({id:s.id,t:s.name,c:null,pos:screenWorld(s,.5,1).p.add(V(0,.25,0))}));
  guideLabels(items);measLabels(items);crowdLabels(items);
  distLast.forEach((d,i)=>items.push({id:'d:'+d.id+':'+i,dist:true,dh:d.k==='y',pos:d.k==='y'?d.b:d.a.clone().lerp(d.b,d.k==='s'?.62:.38),h:d.tag}));
  const r=renderer.domElement.getBoundingClientRect();const seen=new Set(),placed=[];
  /* guide labels go last and step aside from labels already placed, so crossing guides never print on top of each other */
  items.sort((a,b)=>(a.cls==='gtag'||a.cls==='mtag')-(b.cls==='gtag'||b.cls==='mtag'));
  items.forEach(it=>{let d=labelsEl.querySelector(`[data-id="${it.id}"]`);if(!d){d=el('div',(it.dist?'tag dtag':'tag')+(it.cls?' '+it.cls:''));d.dataset.id=it.id;labelsEl.append(d);}seen.add(it.id);if(it.dist)d.classList.toggle('dh',!!it.dh);/* !! matters: toggle(x, undefined) flips the class every frame */if(it.cls)d.classList.toggle('sel',!!it.sel);
    const html=it.h||(it.c?`<b style="background:${it.c}"></b>`:'')+esc(it.t);if(d._h!==html&&!d._edit){d.innerHTML=html;d._h=html;d._bw=0;}
    const v=it.pos.clone().project(camera);const vis=v.z<1&&v.z>-1&&Math.abs(v.x)<1.1&&Math.abs(v.y)<1.1&&camMode!=='pov';if(d.hidden!==!vis)d.hidden=!vis;if(!vis)return;
    /* whole pixels only: sub-pixel creep while the camera settles makes text shimmer */
    let x=Math.round((v.x+1)/2*r.width),y=Math.round((1-v.y)/2*r.height);
    if(!d._bw){d._bw=d.offsetWidth;d._bh=d.offsetHeight;}const w=d._bw,h=d._bh;
    const box=yy=>it.dist?(it.dh?[x+12,yy-h/2,w,h]:[x-w/2,yy-h/2,w,h]):[x-w/2,yy-1.3*h,w,h];
    const hits=b=>placed.some(q=>b[0]<q[0]+q[2]&&q[0]<b[0]+b[2]&&b[1]<q[1]+q[3]&&q[1]<b[1]+b[3]);
    if((it.cls==='gtag'||it.cls==='mtag')&&hits(box(y)))for(const k of [1,-1,2,-2,3,-3,4,-4]){const yy=y+k*(h+3);if(!hits(box(yy))){y=yy;break;}}
    placed.push(box(y));
    if(d._x!==x){d.style.left=x+'px';d._x=x;}if(d._y!==y){d.style.top=y+'px';d._y=y;}});
  labelsEl.querySelectorAll('.tag').forEach(d=>{if(!seen.has(d.dataset.id))d.remove();});
}

/* ============================== LOOP ============================== */
const dirty={surf:true,objs:true,compute:true,color:false};let draft=false,lastQ=null;
/* ---------- WASD walk: moves the camera (and its orbit point) across the floor plane ---------- */
const KEYS=new Set();let lastT=performance.now();
const typing=e=>{const t=e.target;return t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));};
window.addEventListener('keydown',e=>{if(typing(e)||e.metaKey||e.ctrlKey||e.altKey)return;const k=e.key.toLowerCase();if('wasdqe'.includes(k)&&k.length===1){KEYS.add(k);e.preventDefault();}if(e.key==='Shift')KEYS.add('shift');});
window.addEventListener('keyup',e=>{const k=e.key.toLowerCase();KEYS.delete(k);if(e.key==='Shift')KEYS.delete('shift');});
window.addEventListener('blur',()=>KEYS.clear());
function walk(dt){
  if(!KEYS.size||camMode==='pov'||!$('#modal').hidden)return;
  const fw=(KEYS.has('w')?1:0)-(KEYS.has('s')?1:0),rt=(KEYS.has('d')?1:0)-(KEYS.has('a')?1:0),up=(KEYS.has('e')?1:0)-(KEYS.has('q')?1:0);if(!fw&&!rt&&!up)return;
  const dir=new THREE.Vector3();camera.getWorldDirection(dir);let f=V(dir.x,0,dir.z);
  if(f.lengthSq()<.01){const e=camera.matrixWorld.elements;f=V(e[4],0,e[6]);}f.normalize();
  const r=V(-f.z,0,f.x);const {W,L}=siteDims();const sp=clamp(Math.max(W,L)*.22,1.5,25)*(KEYS.has('shift')?3:1)*(camMode==='person'?.35:1);
  const mv=f.multiplyScalar(fw).add(r.multiplyScalar(rt));if(mv.lengthSq()>0)mv.normalize();mv.y=up;mv.multiplyScalar(sp*dt);
  if(camMode==='person'&&personCam){personCam.eye.add(mv);personCam.look.add(mv);}
  else{camera.position.add(mv);controls.target.add(mv);}
}
/* ---------- fast orbit: drop the costly layers while the camera moves, restore once it has been still for a moment ---------- */
const FULL_PR=Math.min(2,window.devicePixelRatio||1),lastCam=new THREE.Matrix4();let camMoving=false,camStill=0;
function setLite(on){camMoving=on;renderer.setPixelRatio(on?Math.min(1,FULL_PR):FULL_PR);
  G.beams.visible=G.outl.visible=!on;G.aux.children.forEach(o=>{if(o.userData.model)o.visible=!on;});if(on)distLines.visible=false;/* updateDistances restores it */labelsEl.hidden=on;}
/* damping keeps nudging the camera by ever smaller amounts after you let go; ignore moves too small to see, or the view
   flips between fast and full detail and flickers */
function trackCamera(now){camera.updateMatrixWorld();const a=camera.matrixWorld.elements,b=lastCam.elements,tol=1e-4*Math.max(1,camera.position.distanceTo(controls.target));
  let moved=false;for(let i=0;i<16;i++)if(Math.abs(a[i]-b[i])>(i>=12?tol:1e-5)){moved=true;break;}lastCam.copy(camera.matrixWorld);
  if(moved)camStill=now;
  if(fastCam&&moved&&!camMoving&&!drag)setLite(true);
  else if(camMoving&&(!fastCam||now-camStill>180))setLite(false);}
function loop(){
  requestAnimationFrame(loop);
  const now=performance.now();walk(Math.min(.1,(now-lastT)/1000));lastT=now;
  const q=draft?'draft':S.quality;if(q!==lastQ){lastQ=q;dirty.surf=true;}
  if(dirty.surf){const keep=S.quality;S.quality=q;buildSurfaces();S.quality=keep;dirty.surf=false;dirty.compute=true;}
  if(dirty.objs){buildObjects();dirty.objs=false;dirty.compute=true;}
  if(dirty.compute){dirty.compute=false;dirty.color=false;compute();if(!drag)updateReadouts();else $('#perf').textContent=`dragging · ${stats.ms.toFixed(0)} ms`;}
  else if(dirty.color){dirty.color=false;paint();}
  updatePOV();if(controls.enabled)controls.update();trackCamera(now);
  if(camMoving)renderer.render(scene,camera);else{updateDistances();renderer.render(scene,camera);updateLabels();}
}

/* ============================== SKETCHUP EXPORT (COLLADA .dae, Z up, metres) ============================== */
/* app space -> the imported model's own frame (so the export lines up in the original .skp), then Y up -> Z up */
function exportMatrix(){const E=new THREE.Matrix4();
  if(S.mode==='model'&&MODELGEO){const m=MODELGEO.mn;E.makeScale(1/(+S.model.scale||1),1/(+S.model.scale||1),1/(+S.model.scale||1))
    .multiply(new THREE.Matrix4().makeRotationY(-(+S.model.rot||0)*D2R)).multiply(new THREE.Matrix4().makeTranslation(m[0],m[1],m[2]));}
  return new THREE.Matrix4().set(1,0,0,0, 0,0,-1,0, 0,1,0,0, 0,0,0,1).multiply(E);}
/* planar grid surfaces collapse to one quad; curved screens keep a facet every ~3° in each curved direction */
function gridQuads(sf){const {nu,nv,P,N3}=sf;const ref=sf.kind==='screen'?sf.ref:null;
  const fac=(a,n)=>ref&&a?clamp(Math.ceil(a/(3*D2R)),8,n-1):1;const K=fac(ref&&arcOf(ref),nu),J=fac(ref&&arcVOf(ref),nv);
  const cols=[];for(let k=0;k<=K;k++)cols.push(Math.round(k/K*(nu-1)));const rows=[];for(let j=0;j<=J;j++)rows.push(Math.round(j/J*(nv-1)));
  const pt=(i,j)=>{const k=j*nu+i;return [P[k*3],P[k*3+1],P[k*3+2]];};
  const a0=V(...pt(0,0)),a1=V(...pt(1,0)),a2=V(...pt(0,1));const flip=a1.clone().sub(a0).cross(a2.clone().sub(a0)).dot(V(N3[0],N3[1],N3[2]))<0;
  const pos=[],uv=[];const push=(i,j)=>{pos.push(...pt(i,j));uv.push(i/(nu-1),j/(nv-1));};
  for(let c=0;c<cols.length-1;c++)for(let r=0;r<rows.length-1;r++){const i0=cols[c],i1=cols[c+1],j0=rows[r],j1=rows[r+1];
    const q=flip?[[i0,j0],[i1,j1],[i1,j0],[i0,j0],[i0,j1],[i1,j1]]:[[i0,j0],[i1,j0],[i1,j1],[i0,j0],[i1,j1],[i0,j1]];q.forEach(([i,j])=>push(i,j));}
  return {pos,uv};}
/* heatmap as currently shown, one pixel per sample, upscaled so SketchUp filters it smoothly */
function surfaceTexture(sf){const {nu,nv,col}=sf;const c=document.createElement('canvas');c.width=nu;c.height=nv;const x=c.getContext('2d');const im=x.createImageData(nu,nv);
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const k=j*nu+i,o=((nv-1-j)*nu+i)*4;im.data[o]=clamp(col[k*3]*255,0,255);im.data[o+1]=clamp(col[k*3+1]*255,0,255);im.data[o+2]=clamp(col[k*3+2]*255,0,255);im.data[o+3]=255;}
  x.putImageData(im,0,0);const f=Math.max(1,Math.min(8,Math.floor(1024/Math.max(nu,nv))));if(f===1)return c;
  const b=document.createElement('canvas');b.width=nu*f;b.height=nv*f;const y=b.getContext('2d');y.imageSmoothingEnabled=true;y.imageSmoothingQuality='high';y.drawImage(c,0,0,b.width,b.height);return b;}
function meshTris(o){const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry;const a=g.attributes.position,v=V(),out=[];
  for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);out.push(v.x,v.y,v.z);}if(g!==o.geometry)g.dispose();return out;}
function collectExport(opt){
  const nodes=[],mats={},tex=[];
  const mat=(key,name,c,alpha=1,img=null)=>{if(!mats[key])mats[key]={name,c:c.slice?c:[c.r,c.g,c.b],alpha,img};return key;};
  const plain={screen:[.93,.93,.93],room:[.78,.78,.78],stage:[.32,.32,.34],riser:[.28,.29,.32],model:[.8,.8,.8]};
  const surfMat=(sf)=>{if(opt.bake){const id='t'+tex.length;tex.push({id,file:`textures/${id}-${sf.label.replace(/[^\w-]+/g,'_').slice(0,40)}.png`,canvas:surfaceTexture(sf)});return mat(id,'Brightness '+sf.label,[1,1,1],1,tex[tex.length-1].file);}
    return mat('k-'+sf.kind,{screen:'Screen',room:'Venue surface',stage:'Stage',riser:'Riser'}[sf.kind]||'Surface',plain[sf.kind]||plain.room);};
  const want=sf=>sf.kind==='screen'?opt.screens:sf.kind==='riser'?opt.risers:opt.venue;
  const byOwner=new Map();
  surfaces.filter(sf=>!sf.isModel&&sf.nu>0&&want(sf)).forEach(sf=>{const {pos,uv}=gridQuads(sf);const part={pos,uv:opt.bake?uv:null,mat:surfMat(sf)};
    const cat=sf.kind==='screen'?'Screens':sf.kind==='riser'?'Risers':'Venue';
    const own=sf.kind==='riser'&&sf.ref?'rs:'+sf.ref.id:sf.key;let n=byOwner.get(own);
    if(!n){n={cat,name:sf.kind==='riser'&&sf.ref?sf.ref.name:sf.label,parts:[]};byOwner.set(own,n);nodes.push(n);}n.parts.push(part);});
  if(opt.model&&MODELGEO){const T=MODELGEO.tris;MODELGEO.names.forEach((nm,gi)=>{const pos=[];for(let i=0;i<MODELGEO.count;i++)if(MODELGEO.tg[i]===gi)for(let c=0;c<9;c++)pos.push(T[i*9+c]);
    if(pos.length)nodes.push({cat:'Imported model',name:nm,parts:[{pos,mat:mat('k-model','Model surface',plain.model)}]});});}
  if(opt.proj||opt.ppl){const keep=S.sel;S.sel=null;buildObjects();S.sel=keep;dirty.objs=true;G.objs.updateMatrixWorld(true);
    G.objs.children.forEach(g=>{if(!g.isGroup)return;let pk=null;g.traverse(o=>{if(!pk&&o.userData.pick)pk=o.userData.pick;});if(!pk)return;
      if(pk.kind==='proj'&&!opt.proj||pk.kind==='ppl'&&!opt.ppl)return;
      let name,cat;if(pk.kind==='proj'){const p=S.projectors.find(x=>x.id===pk.id);if(!p)return;name=`${p.name} (${modelOf(p).name})`;cat='Projectors';}
      else{const i=S.people.findIndex(x=>x.id===pk.id);if(i<0)return;name=personLabel(S.people[i],i);cat='People';}
      const parts=[];g.traverse(o=>{if(!o.isMesh)return;const c=o.material.color,a=o.material.transparent?o.material.opacity:1;parts.push({pos:meshTris(o),mat:mat('c-'+c.getHexString()+'-'+a,(pk.kind==='proj'?'Projector ':'Figure ')+'#'+c.getHexString(),c,a)});});
      nodes.push({cat,name,parts});});}
  if(opt.beams){const ms=rayBegin();PJ.forEach(q=>{if(!q.on)return;
      const cs=[0,1,2,3].map(i=>{const [X,Y]=picEdge(q,i,i,0);const d=q.f.clone().add(q.r.clone().multiplyScalar(q.cx+X)).add(q.u.clone().multiplyScalar(q.cy+Y)).normalize();const h=castRay(q.L,d,ms);return h?h.point:q.L.clone().add(d.multiplyScalar(30));});
      const pos=[];cs.forEach((c,i)=>{const n=cs[(i+1)%4];pos.push(q.L.x,q.L.y,q.L.z,c.x,c.y,c.z,n.x,n.y,n.z);});
      const col=new THREE.Color(q.p.color);nodes.push({cat:'Beams',name:q.p.name+' beam',parts:[{pos,mat:mat('b-'+col.getHexString(),'Beam '+q.p.name,col,.22)}]});});rayEnd(ms);}
  return {nodes,mats,tex};}
const xesc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
function writeDAE(X){
  const F=exportMatrix(),v=V(),f=n=>+n.toFixed(5);const geo=[],vis=[];let gid=0;
  const mk=Object.keys(X.mats);const mid=k=>'m'+mk.indexOf(k);
  const cats=[...new Set(X.nodes.map(n=>n.cat))];
  cats.forEach((cat,ci)=>{const kids=[];
    X.nodes.filter(n=>n.cat===cat).forEach((n,ni)=>{const inst=[];
      n.parts.forEach(pt=>{const id='g'+(gid++);const uvOn=!!pt.uv;const map=new Map(),P=[],U=[],idx=[];
        for(let i=0;i<pt.pos.length/3;i++){v.set(pt.pos[i*3],pt.pos[i*3+1],pt.pos[i*3+2]).applyMatrix4(F);const p=[f(v.x),f(v.y),f(v.z)];const u=uvOn?[f(pt.uv[i*2]),f(pt.uv[i*2+1])]:[];
          const key=p.concat(u).join(',');let k=map.get(key);if(k===undefined){k=P.length/3;map.set(key,k);P.push(...p);U.push(...u);}idx.push(k);}
        const tri=[];for(let i=0;i+2<idx.length;i+=3)if(idx[i]!==idx[i+1]&&idx[i+1]!==idx[i+2]&&idx[i]!==idx[i+2])tri.push(idx[i],idx[i+1],idx[i+2]);if(!tri.length)return;
        geo.push(`<geometry id="${id}" name="${xesc(n.name)}"><mesh>
<source id="${id}-p"><float_array id="${id}-pa" count="${P.length}">${P.join(' ')}</float_array><technique_common><accessor source="#${id}-pa" count="${P.length/3}" stride="3"><param name="X" type="float"/><param name="Y" type="float"/><param name="Z" type="float"/></accessor></technique_common></source>
${uvOn?`<source id="${id}-t"><float_array id="${id}-ta" count="${U.length}">${U.join(' ')}</float_array><technique_common><accessor source="#${id}-ta" count="${U.length/2}" stride="2"><param name="S" type="float"/><param name="T" type="float"/></accessor></technique_common></source>\n`:''}<vertices id="${id}-v"><input semantic="POSITION" source="#${id}-p"/></vertices>
<triangles material="mat" count="${tri.length/3}"><input semantic="VERTEX" source="#${id}-v" offset="0"/>${uvOn?`<input semantic="TEXCOORD" source="#${id}-t" offset="0" set="0"/>`:''}<p>${tri.join(' ')}</p></triangles></mesh></geometry>`);
        inst.push(`<instance_geometry url="#${id}"><bind_material><technique_common><instance_material symbol="mat" target="#${mid(pt.mat)}">${uvOn?'<bind_vertex_input semantic="UVSET0" input_semantic="TEXCOORD" input_set="0"/>':''}</instance_material></technique_common></bind_material></instance_geometry>`);});
      if(inst.length)kids.push(`<node id="n${ci}_${ni}" name="${xesc(n.name)}" type="NODE">${inst.join('')}</node>`);});
    if(kids.length)vis.push(`<node id="c${ci}" name="${xesc(cat)}" type="NODE">\n${kids.join('\n')}\n</node>`);});
  const imgs=[],fx=[],mt=[];
  mk.forEach((k,i)=>{const m=X.mats[k];const c=m.c.map(x=>f(x)).join(' ');
    if(m.img)imgs.push(`<image id="i${i}"><init_from>${xesc(m.img)}</init_from></image>`);
    const diff=m.img?`<texture texture="s${i}-samp" texcoord="UVSET0"/>`:`<color>${c} 1</color>`;
    const tr=m.alpha<1?`<transparent opaque="A_ONE"><color>1 1 1 ${f(m.alpha)}</color></transparent><transparency><float>1</float></transparency>`:'';
    fx.push(`<effect id="fx${i}"><profile_COMMON>${m.img?`<newparam sid="s${i}-surf"><surface type="2D"><init_from>i${i}</init_from></surface></newparam><newparam sid="s${i}-samp"><sampler2D><source>s${i}-surf</source></sampler2D></newparam>`:''}<technique sid="common"><lambert><diffuse>${diff}</diffuse>${tr}</lambert></technique></profile_COMMON><extra><technique profile="GOOGLEEARTH"><double_sided>1</double_sided></technique></extra></effect>`);
    mt.push(`<material id="m${i}" name="${xesc(m.name)}"><instance_effect url="#fx${i}"/></material>`);});
  return `<?xml version="1.0" encoding="utf-8"?>
<COLLADA xmlns="http://www.collada.org/2005/11/COLLADASchema" version="1.4.1">
<asset><contributor><authoring_tool>BeamerBuddy</authoring_tool></contributor><created>${new Date().toISOString()}</created><modified>${new Date().toISOString()}</modified><unit name="meter" meter="1"/><up_axis>Z_UP</up_axis></asset>
<library_images>${imgs.join('\n')}</library_images>
<library_effects>${fx.join('\n')}</library_effects>
<library_materials>${mt.join('\n')}</library_materials>
<library_geometries>
${geo.join('\n')}
</library_geometries>
<library_visual_scenes><visual_scene id="scene" name="${xesc(S.name)}"><node id="root" name="${xesc(S.name)}" type="NODE">
${vis.join('\n')}
</node></visual_scene></library_visual_scenes>
<scene><instance_visual_scene url="#scene"/></scene>
</COLLADA>
`;}
/* minimal uncompressed .zip so the .dae travels with its texture folder */
const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0;}return t;})();
function crc32(b){let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=CRC[(c^b[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0;}
function makeZip(files){const enc=new TextEncoder(),parts=[],cd=[];let off=0;const d=new Date();
  const dt=((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate(),tm=(d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1);
  files.forEach(({name,data})=>{const nm=enc.encode(name),crc=crc32(data),h=new DataView(new ArrayBuffer(30));
    [[0,0x04034b50,4],[4,20,2],[6,0x0800,2],[8,0,2],[10,tm,2],[12,dt,2],[14,crc,4],[18,data.length,4],[22,data.length,4],[26,nm.length,2],[28,0,2]].forEach(([o,val,n])=>n===4?h.setUint32(o,val,true):h.setUint16(o,val,true));
    parts.push(new Uint8Array(h.buffer),nm,data);
    const c=new DataView(new ArrayBuffer(46));[[0,0x02014b50,4],[4,20,2],[6,20,2],[8,0x0800,2],[10,0,2],[12,tm,2],[14,dt,2],[16,crc,4],[20,data.length,4],[24,data.length,4],[28,nm.length,2],[30,0,2],[32,0,2],[34,0,2],[36,0,2],[38,0,4],[42,off,4]].forEach(([o,val,n])=>n===4?c.setUint32(o,val,true):c.setUint16(o,val,true));
    cd.push(new Uint8Array(c.buffer),nm);off+=30+nm.length+data.length;});
  const cdLen=cd.reduce((a,b)=>a+b.length,0),e=new DataView(new ArrayBuffer(22));
  [[0,0x06054b50,4],[4,0,2],[6,0,2],[8,files.length,2],[10,files.length,2],[12,cdLen,4],[16,off,4],[20,0,2]].forEach(([o,val,n])=>n===4?e.setUint32(o,val,true):e.setUint16(o,val,true));
  return new Blob([...parts,...cd,new Uint8Array(e.buffer)],{type:'application/zip'});}
function downloadBlob(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},1500);}
async function exportSketchUp(opt){
  const X=collectExport(opt);if(!X.nodes.length){toast('Nothing to export. Tick at least one item.');return;}
  const base=(S.name||'plan').replace(/[^\w -]+/g,'').trim().replace(/\s+/g,'-')||'plan';const dae=writeDAE(X);
  if(!X.tex.length){downloadBlob(new Blob([dae],{type:'model/vnd.collada+xml'}),base+'.dae');toast('Exported '+base+'.dae');return;}
  const files=[{name:base+'.dae',data:new TextEncoder().encode(dae)}];
  for(const t of X.tex){const b=await new Promise(r=>t.canvas.toBlob(r,'image/png'));files.push({name:t.file,data:new Uint8Array(await b.arrayBuffer())});}
  downloadBlob(makeZip(files),base+'-sketchup.zip');toast('Exported '+base+'-sketchup.zip. Unzip it before importing.');}
$('#skpBtn').addEventListener('click',()=>openModal('Export to SketchUp',b=>{
  const isM=S.mode==='model';const o={venue:!isM||!!S.model.ground,model:false,screens:true,risers:true,proj:true,beams:true,ppl:true,bake:false};
  b.append(el('p','note','Downloads a COLLADA (.dae) file of the layout. In SketchUp Pro / Studio on desktop: File → Import…, set the file type to COLLADA (*.dae), then pick the file. Each item comes in as a named group, sorted into Venue, Screens, Risers, Projectors, Beams and People.'));
  if(isM)b.append(el('p','note','Your plan uses an imported model, so the export uses that model’s own coordinates. Import it into the original SketchUp file with <b>Options → Preserve drawing origin</b> ticked and everything lands in place on top of your existing geometry.'));
  const g=el('div','grid2');const ck=(k,t,dis)=>{const l=el('label','check');const i=el('input');i.type='checkbox';i.id='f-skp-'+k;i.checked=o[k];i.disabled=!!dis;i.addEventListener('change',()=>{o[k]=i.checked;});l.append(i,document.createTextNode(t));return l;};
  g.append(ck('venue',isM?'Ground plane':S.mode==='theatre'?'Theatre shell':S.mode==='outdoor'?'Ground / site':'Room (walls, floor, ceiling)',isM&&!S.model.ground),ck('screens','Screens'),ck('risers','Risers'),ck('proj','Projectors'),ck('beams','Projector beams (translucent)'),ck('ppl','People & instruments'));
  if(isM)g.append(ck('model','Imported model geometry (leave off when importing back into the original file)'));
  b.append(g);
  const bk=el('div','sec');bk.append(ck('bake','Paint surfaces with the current “Show” view (heatmap, overlap, edges…) as textures'),el('p','note','With textures on, you get a .zip: unzip it and import the .dae, keeping the textures folder beside it. Imported-model surfaces stay plain; SketchUp can’t show per-vertex colour.'));b.append(bk);
  const r=el('div','row');r.append(btn('Download',async()=>{try{await exportSketchUp(o);$('#modal').hidden=true;}catch(e){toast('Export failed: '+(e.message||e));}},'btn sm pri'));b.append(r);
}));

/* ============================== PRESETS ============================== */
function aimAt(p,pt){const L=lensPos(p);const d=pt.clone().sub(L);p.yaw=+(Math.atan2(-d.x,-d.z)/D2R).toFixed(2);p.pitch=+(Math.atan2(d.y,Math.hypot(d.x,d.z))/D2R).toFixed(2);}
function zoomForWidth(p,width,dist){const m=modelOf(p);const [a,b]=lensRange(p);const tr=dist/width;p.zoom=b>a?clamp((tr-a)/(b-a),0,1):0;}
function preset(name){
  const ns=freshState();S=ns;
  if(name==='basic'){
    S.name='Basic gallery';S.room={...S.room,L:12,W:9,H:4};S.ambient=1;S.target=100;
    const sc=newScreen({name:'Wall screen',w:6,h:3.375,aspect:'16:9',x:4.5,z:.04,elev:.4,gain:1});S.screens.push(sc);
    const p=newProjector({name:'P1',model:'barco-g62-w14',x:4.5,z:10,h:3.6,color:COLORS[0]});p.lens='g-152';S.projectors.push(p);
    fitTemp(p,sc);
    S.people.push(newPerson({type:'standing',x:3.6,z:6}),newPerson({type:'standing',x:5.6,z:7.5}));
    S.sel={kind:'proj',id:p.id};
  }else if(name==='theatre'){
    S.name='Proscenium theatre';S.mode='theatre';S.th=thDefaults();S.ambient=.5;S.target=80;
    const g=thG();
    const sc=newScreen({name:'Cyc',w:16,h:8,aspect:'2:1',x:g.cx,z:.4,elev:.3,gain:.8});S.screens.push(sc);
    const p=newProjector({name:'Booth',model:'christie-griffyn-4k50-rgb',x:g.cx,z:+(g.L-.7).toFixed(2),h:2.6,lvl:'balcony',color:COLORS[0]});p.lens='ch4k-195326';S.projectors.push(p);fitTemp(p,sc);
    S.people.push(newPerson({type:'standing',x:g.cx-2,z:8.5,yaw:0}),newPerson({type:'arms',x:g.cx+1.5,z:9.6,yaw:0}),newPerson({type:'standing',x:g.cx,z:12,yaw:0}));
    fillSeats('house');fillSeats('bal');
    S.sel={kind:'proj',id:p.id};
  }else if(name==='concert'){
    S.name='Band in front of a projection wall';S.room={...S.room,L:20,W:14,H:7};S.ambient=5;S.target=120;
    const sc=newScreen({name:'Upstage wall',w:12,h:6.75,aspect:'16:9',x:7,z:.04,elev:.2,gain:1});S.screens.push(sc);
    const p1=newProjector({name:'FOH projector',model:'barco-udx-4k40-flex',x:7,z:18.5,h:3.2,color:COLORS[0]});p1.lens='tld-150';S.projectors.push(p1);fitTemp(p1,sc);
    placeBand();
    for(let r=0;r<3;r++)for(let i=0;i<8;i++)S.people.push(newPerson({type:'standing',x:3.6+i*1,z:9+r*1.1,hh:1.6+((i*7+r*3)%5)*.07}));
    S.sel={kind:'scr',id:sc.id};
  }else if(name==='gallery'){
    S.name='Gallery: blended wall + floor';S.room={...S.room,L:16,W:11,H:5};S.ambient=1;S.target=100;
    const sc=newScreen({name:'Feature wall',w:9.6,h:4.2,aspect:'custom',x:5.5,z:.04,elev:.4,gain:.85});S.screens.push(sc);
    const p1=newProjector({name:'P1 left',model:'barco-udx-4k32',x:3.9,z:13,h:4.4,color:COLORS[0]});p1.lens='tld-150';
    const p2=newProjector({name:'P2 right',model:'barco-udx-4k32',x:7.1,z:13,h:4.4,color:COLORS[1]});p2.lens='tld-150';
    S.projectors.push(p1,p2);
    [p1,p2].forEach((p,i)=>{const tx=i?7.1:3.9;const t=V(tx,sc.elev+sc.h/2,0.04);aimAt(p,t);zoomForWidth(p,6.9,lensPos(p).distanceTo(t));});
    const p3=newProjector({name:'P3 floor',model:'christie-dwu1100-gs',x:5.5,z:8.5,h:4.85,pitch:-90,yaw:0,color:COLORS[2]});p3.lens='gs-095';p3.zoom=.35;S.projectors.push(p3);
    S.people.push(newPerson({type:'standing',x:4.2,z:6.2}),newPerson({type:'standing',x:6.8,z:10.4,hh:1.9}),newPerson({type:'child',x:5.8,z:8.2}),newPerson({type:'floor',x:5.2,z:9.1}),newPerson({type:'chair',x:2.2,z:7.5}),newPerson({type:'wheel',x:8.6,z:6.5}));
    S.sel={kind:'proj',id:p1.id};
  }else if(name==='field'){
    S.name='Outdoor sloped field';S.mode='outdoor';S.site={L:70,W:60,rise:1,run:12,dir:0,gain:.18};S.ambient=1;S.target=75;S.room.H=10;
    const sc=newScreen({name:'Field screen',w:24,h:13.5,aspect:'16:9',x:30,z:6,elev:1.5,gain:1.0});S.screens.push(sc);
    const p1=newProjector({name:'P1 stack A',model:'christie-griffyn-4k50-rgb',x:29,z:48,h:2.2,color:COLORS[0]});p1.lens='ch4k-145217';
    const p2=newProjector({name:'P2 stack B',model:'christie-griffyn-4k50-rgb',x:31,z:48,h:2.2,color:COLORS[1]});p2.lens='ch4k-145217';
    S.projectors.push(p1,p2);
    [p1,p2].forEach(p=>{const t=screenWorld(sc,.5,.5).p;aimAt(p,t);const q=prep().find(x=>x.p===p);const dist=lensPos(p).distanceTo(t);const [a,b]=lensRange(p);const tr=dist/Math.max(sc.w/(q.Wc/q.W1),sc.h/(q.Hc/q.W1));p.zoom=clamp((tr-a)/(b-a),0,1);});
    for(let i=0;i<10;i++)S.people.push(newPerson({type:'floor',x:22+i*1.8,z:22}));
    for(let i=0;i<8;i++)S.people.push(newPerson({type:'chair',x:23+i*2,z:30}));
    S.people.push(newPerson({type:'standing',x:30.2,z:38,hh:1.85}),newPerson({type:'arms',x:29.6,z:45}),newPerson({type:'standing',x:12,z:40}));
    S.sel={kind:'scr',id:sc.id};
  }else if(name==='round'){
    S.name='360° immersive room';S.room={...S.room,L:16,W:16,H:5};S.ambient=.1;S.target=80;
    const R=6.5;const sc=newScreen({name:'Panorama',type:'curved',w:+(2*PI*R).toFixed(3),h:4.2,aspect:'custom',R,x:8,z:8-R,elev:.3,gain:1});S.screens.push(sc);
    for(let i=0;i<6;i++){const a=i*60;const p=newProjector({name:'P'+(i+1),model:'barco-g62-w14',x:8,z:8,h:4.6,color:COLORS[i%COLORS.length]});p.lens='g-065';
      p.x=+(8+Math.sin(a*D2R)*.5).toFixed(3);p.z=+(8+Math.cos(a*D2R)*.5).toFixed(3);p.yaw=a;p.pitch=-18;p.zoom=0;S.projectors.push(p);}
    S.people.push(newPerson({type:'standing',x:7,z:9}),newPerson({type:'standing',x:9.5,z:6.5}),newPerson({type:'floor',x:8.6,z:9.6}),newPerson({type:'child',x:6.2,z:7}));
    S.sel={kind:'scr',id:sc.id};
  }else if(name==='curve'){
    S.name='Curved screen, 2.39:1';S.room={...S.room,L:22,W:16,H:7};S.ambient=.1;S.target=48;
    const sc=newScreen({name:'Scope curve',type:'curved',w:13.4,h:5.6,aspect:'2.39:1',R:16,x:8,z:.3,elev:.8,gain:1.3});S.screens.push(sc);
    const p=newProjector({name:'Booth',model:'christie-griffyn-4k35-rgb',x:8,z:21.5,h:4.2,content:'2.39',color:COLORS[0]});p.lens='ch4k-113166';S.projectors.push(p);
    for(let r=0;r<4;r++)for(let i=0;i<8;i++)S.people.push(newPerson({type:'chair',x:4.5+i,z:10+r*1.6}));
    S.sel={kind:'proj',id:p.id};
    fitTemp(p,sc);
  }
  S.projectors.forEach(p=>{if(p.target==='auto'&&S.screens[0])p.target='auto';});
}
function fitTemp(p,s){const c=screenWorld(s,.5,.5).p;aimAt(p,c);const q=prep().find(x=>x.p===p);const dist=lensPos(p).distanceTo(c);const tr=dist/Math.max(chordOf(s)/(q.Wc/q.W1),chordHOf(s)/(q.Hc/q.W1));const [a,b]=lensRange(p);p.zoom=clamp((tr-a)/(b-a),0,1);}

/* ============================== PLAIN-LANGUAGE HELP ============================== */
/* a ⓘ next to the jargon: one or two plain sentences and an everyday example. Lengths follow the current units */
const u1=()=>S.units==='ft'?'3 ft':'1 m',u15=()=>S.units==='ft'?'4.5 ft':'1.5 m';
const HELP={
  lumens:{t:'Lumens',d:()=>'How much light the projector puts out in total. More lumens let you make a bigger image, or keep it bright in a room with some light. Doubling the image width needs about four times the lumens.'},
  nits:{t:'Brightness on the image (nits, fL, lux)',d:()=>'Nits (and foot-lamberts) are how bright the image looks to a visitor. Lux is how much light lands on the surface. A cinema is around 50 nits, a dim gallery projection 100–150, a lit lobby needs 300 or more.'},
  target:{t:'Target brightness',d:()=>'How bright you want the image to look. The heatmap and the warnings compare every point against it. Darker rooms need a lower target: 60–120 nits in blackout or a dim gallery, 300+ with room light.'},
  ambient:{t:'Room light (ambient)',d:()=>'Light in the room that isn’t from the projector: spotlights, exit signs, daylight. It doesn’t make the image dimmer, but it lifts the blacks to grey, so the image looks washed out. Less room light = more contrast.'},
  derate:{t:'Lumen derate',d:()=>'Projectors rarely reach their spec-sheet lumens once colour is calibrated and the lamp or laser ages. The derate scales every projector down to a realistic figure; 80–85% is a common planning number.'},
  uniformity:{t:'Uniformity',d:()=>'Images are brighter in the middle than at the corners. 90% means the corners get about 90% of the centre’s light.'},
  gain:{t:'Surface gain',d:()=>'How much light a surface reflects back toward the audience, compared with a matte white screen (1.0). White paint is about 0.8–0.9, grey 0.3–0.5, black about 0.05. Higher gain looks brighter.'},
  contrast:{t:'Contrast',d:()=>'How much brighter the image’s whites are than the room-lit blacks. Over 50:1 looks rich; under 10:1 looks washed out.'},
  throw:{t:'Throw ratio and zoom',d:()=>`How far back the projector stands for each unit of image width. A 1.5:1 lens needs to be ${u15()} back for every ${u1()} of image width. A zoom lens covers a range, and the slider picks a point in it.`},
  shift:{t:'Lens shift',d:()=>'Slides the picture up, down or sideways without tilting the projector, so the image stays rectangular. V is up/down in % of image height, H is sideways in % of image width. Every lens has a limit; the app warns when you reach it.'},
  offset:{t:'Fixed lens offset',d:()=>'Some projectors (especially short-throw ones) can’t shift: their image always sits a set amount above the lens. They’re installed level, at the height that offset needs.'},
  mount:{t:'Mounting',d:()=>'How the projector is installed: upright on a table, upside down from the ceiling, or on its side for a tall (portrait) image. Not every model can do every mount; the list greys out the ones it can’t.'},
  output:{t:'Light output',d:()=>'Runs the projector below full power (eco mode, or dimmed to match another projector). 100% is full brightness.'},
  keystone:{t:'Off-axis and keystone',d:()=>'When a projector isn’t square to the surface the picture becomes a trapezoid ("keystone") and one side is dimmer. Small angles can be corrected digitally; big ones lose resolution and brightness.'},
  content:{t:'Content aspect',d:()=>'The shape of your artwork. If it doesn’t match the projector’s chip, the picture uses part of the frame (with black bars) and the rest of the light is wasted.'},
  edges:{t:'Image edges',d:()=>'Shows where each projector’s picture lands, outlined in its colour, so you can see coverage and gaps at a glance.'},
  blend:{t:'Overlap and blending',d:()=>'Where two projectors overlap, their light adds up. Media servers fade each edge so the join is invisible; the overlap view shows where that happens.'},
  shadow:{t:'Shadows',d:()=>'People and objects between a projector and the image block the light. The app checks every person and instrument you place and darkens the patches they shadow.'},
  quality:{t:'Resolution (sample density)',d:()=>'How finely the app measures light across surfaces. Fine is more accurate; Draft is faster on slow computers. It doesn’t change the projector.'},
  guides:{t:'Guides',d:()=>'Dotted lines on the floor at set distances from the walls, like tape on the floor of the space. Dragged objects snap onto them.'},
  heat:{t:'Reading the heatmap',d:()=>'Colours show how bright each spot looks: dark purple is dim, orange to pale yellow is bright. The ▼ on the scale marks your target; you want the image at or a little above it, and as even as possible.'}};
/* fields get their ⓘ from their label */
const HELP_BY_LABEL=[[/^Lumens/,'lumens'],[/^Target \(nits\)/,'target'],[/^Ambient/,'ambient'],[/^Lumen derate/,'derate'],[/^Uniformity/,'uniformity'],[/gain$/i,'gain'],
  [/^Zoom/,'throw'],[/^Lens shift/,'shift'],[/^Mounting$/,'mount'],[/^Light output/,'output'],[/^Content aspect/,'content'],[/^Resolution/,'quality']];
const helpPop=el('div','helppop');helpPop.hidden=true;helpPop.setAttribute('role','dialog');document.body.append(helpPop);let helpFor=null;
function closeHelp(){helpPop.hidden=true;if(helpFor)helpFor.setAttribute('aria-expanded','false');helpFor=null;}
function help(key){const b=el('button','helpbtn','?');b.type='button';b.setAttribute('aria-label','What is '+HELP[key].t+'?');b.setAttribute('aria-expanded','false');
  b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();if(helpFor===b){closeHelp();return;}closeHelp();const h=HELP[key];
    helpPop.innerHTML=`<b>${esc(h.t)}</b><p>${esc(h.d())}</p>`;helpPop.hidden=false;helpFor=b;b.setAttribute('aria-expanded','true');
    const r=b.getBoundingClientRect(),w=Math.min(300,innerWidth-24);helpPop.style.width=w+'px';helpPop.style.left=clamp(r.left-w/2+r.width/2,12,innerWidth-w-12)+'px';
    const below=r.bottom+8,ph=helpPop.offsetHeight;helpPop.style.top=(below+ph>innerHeight-8?Math.max(8,r.top-ph-8):below)+'px';});
  return b;}
document.addEventListener('click',e=>{if(helpFor&&!helpPop.contains(e.target))closeHelp();});
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&helpFor)closeHelp();});
window.addEventListener('resize',closeHelp);document.addEventListener('scroll',closeHelp,true);

/* ---------- plain verdicts next to the numbers ---------- */
function projVerdict(p){const st=stats.proj[p.id];if(!st)return '';if(!st.q.on)return '<span class="muted">Switched off.</span>';
  if(!st.tgt)return '<span class="bad">Not hitting a surface yet.</span> Use “Aim at target”.';
  const k=st.avg/S.target,b=k>=1?`<span class="ok">Bright enough</span>${k>1.6?' with plenty to spare':k>1.15?' with some headroom':''}`
    :k>=.8?`<span class="warn">A little dim</span>, about ${Math.round((1-k)*100)}% under the target`:`<span class="bad">Too dim for this light</span>, about ${Math.round((1-k)*100)}% under the target`;
  const ang=st.keystone==null?'':st.keystone<=8?'square to the surface':st.keystone<=20?'a little angled to the surface':'<span class="warn">strongly angled</span>: the image will be keystoned';
  const sh=shiftState(p),bits=[b,ang];if(sh&&sh.max)bits.push('<span class="warn">at the limit of its lens shift</span>');
  if(projWarnings(p).some(w=>w.lvl==='bad'))bits.push('<span class="bad">see the warnings below</span>');
  return bits.filter(Boolean).join(' · ')+'.';}
function screenVerdict(x){const st=stats.scr[x.id];if(!st)return '';if(!st.cov)return '<span class="warn">No projection reaches it yet.</span>';
  const k=st.avg/S.target,u=st.mn>0?st.mx/st.mn:Infinity;
  const b=k>=1?'<span class="ok">Bright enough</span>':k>=.8?'<span class="warn">A little dim</span>':'<span class="bad">Too dim</span>';
  const ev=u<=1.6?'evenly lit':u<=3?'a little uneven':`<span class="warn">patchy</span>: the brightest spot is ${isFinite(u)?u.toFixed(0)+'×':'far brighter than'} the dimmest`;
  const cov=st.cov>=.98?'fully covered':`<span class="warn">${pct(1-st.cov)} not covered</span>`;
  return `${b}, ${ev}, ${cov}${st.shd>.001?', <span class="warn">with shadows on it</span>':''}.`;}

/* ============================== START HERE: setup wizard ============================== */
/* plain questions in, one projector + lens out, with the reasons and a few alternatives. Single projector for now */
const WZ_ROOMS={small:{t:'Small room',d:'about 6 × 8 m, 3 m high: a project space or small gallery',W:6,L:8,H:3},
  medium:{t:'Medium room',d:'about 9 × 12 m, 4 m high: a typical gallery',W:9,L:12,H:4},
  large:{t:'Large room',d:'about 15 × 20 m, 6 m high: a hall or big white cube',W:15,L:20,H:6}};
const WZ_LIGHT={blackout:{t:'Blackout',d:'like a cinema: no light except the projection',amb:.1,target:60},
  dim:{t:'Dim gallery',d:'like a museum room with a few spotlights on other works',amb:1,target:120},
  some:{t:'Some light',d:'like a lobby or a room with daylight kept out but lights on',amb:20,target:300},
  bright:{t:'Bright',d:'normal room lighting or daylight; projection will look washed out',amb:400,target:600}};
const WZ_ASPECT={'16:9':1.78,'4:3':1.33,'1:1':1,'2.39:1':2.39,'9:16':.5625};
let WZ=null;
function wzDefaults(){return {step:0,space:'gallery',room:'medium',W:9,L:12,H:4,surface:'wall',fill:true,width:4,aspect:'16:9',light:'dim',place:'back'};}
/* the scene the answers describe, without a projector yet */
function wzScene(a){const ns=freshState();ns.units=S?S.units:'ft';ns.lib=LIB;ns.wizard={...a};ns.name='My mockup';S=ns;
  const L=WZ_LIGHT[a.light];S.ambient=L.amb;S.target=L.target;
  if(a.space==='theatre'){S.mode='theatre';S.th=thDefaults();}
  else if(a.space==='outdoor'){S.mode='outdoor';}
  else{S.mode='indoor';S.room={...S.room,W:a.W,L:a.L,H:a.H};}
  const {W,L:Ln}=siteDims(),asp=WZ_ASPECT[a.aspect]||1.78,g=S.mode==='theatre'?thG():null;
  const Hroom=S.mode==='indoor'?S.room.H:S.mode==='theatre'?S.th.flyH:12;
  /* how wide the image can be: "fill" uses most of the wall (or floor) without running into the ceiling */
  /* a floor image seen from overhead can only be as wide as a short lens reaches from the ceiling (about 0.7 × the height) */
  let w=a.fill?(a.surface==='floor'?Math.min(W*.6,Ln*.5*asp,(Hroom-.35)/.7):S.mode==='theatre'?S.th.stageW*.8:W*.85):fromD(+a.width||1);
  const elev=a.surface==='floor'?.01:S.mode==='theatre'?.3:a.surface==='screen'?.6:.5;
  if(a.surface!=='floor'){const room=Hroom-elev-.3;if(w/asp>room)w=room*asp;}
  w=Math.max(.3,+w.toFixed(2));const h=+(w/asp).toFixed(2);
  const cx=g?g.cx:W/2;let sc;
  if(a.surface==='floor'){const zc=S.mode==='theatre'?g.zP*.5:Math.min(Ln*.45,Ln-h/2-.5);sc=newScreen({name:'Floor image',w,h,aspect:'custom',x:cx,z:+(zc+h/2).toFixed(3),elev:.01,tilt:-90,gain:.6});}
  else{const z=a.surface==='screen'?(S.mode==='theatre'?g.zP-1.2:1.5):S.mode==='theatre'?.4:.04;
    sc=newScreen({name:a.surface==='screen'?'Screen':'Wall image',w,h,aspect:'custom',x:cx,z,elev,gain:a.surface==='screen'?1:.85});}
  S.screens.push(sc);return sc;}
/* where the projector starts for each answer; 'close' is placed later from the lens (Place level for target) */
function wzSpot(a,sc){const {W,L}=siteDims(),c=screenWorld(sc,.5,.5).p,g=S.mode==='theatre'?thG():null;
  const H=S.mode==='indoor'?S.room.H:S.mode==='theatre'?S.th.houseH:6,w=chordOf(sc);
  if(a.place==='down')return {x:c.x,z:c.z,h:H-.35,lvl:'floor'};
  if(a.place==='ceiling'){const z=S.mode==='theatre'?g.zA+S.th.houseL*.3:Math.min(c.z+Math.max(2.5,w*1.3),L-.6);return {x:c.x,z,h:H-.35,lvl:'floor'};}
  if(S.mode==='theatre')return S.th.bal?{x:g.cx,z:g.L-.7,h:Math.min(2.6,S.th.houseH-S.th.balH-.5),lvl:'balcony'}:{x:g.cx,z:g.L-.7,h:3,lvl:'floor'};
  if(S.mode==='outdoor')return {x:c.x,z:Math.min(L-1,c.z+Math.max(10,w*2)),h:3,lvl:'floor'};
  return {x:c.x,z:L-.6,h:Math.min(2.5,H-.3),lvl:'floor'};}
/* spec-sheet lumens a body needs to average the target on this surface, after the derate and a picture that may not fill the chip */
function wzLumens(sc,target,m,content){const asp=m.rw/m.rh,ca=aspectVal(content)||asp,frac=ca>=asp?asp/ca:ca/asp;
  return target*PI*chordOf(sc)*chordHOf(sc)/(sc.gain||1)/(S.derate/100)/frac;}
/* every catalog body + lens that can do the job from this spot, best first; one entry per body (its best lens) */
function pickProjector(sc,spot,a){const out=[],probe={...newProjector(),...spot,content:String(WZ_ASPECT[a.aspect]||'native'),lens:''};
  const close=a.place==='close',down=a.place==='down',c=screenWorld(sc,.5,.5).p;
  const L0=V(spot.x,baseAt(spot.x,spot.z,spot.lvl)+spot.h,spot.z),dist=L0.distanceTo(c),above=a.place==='ceiling'||down;
  for(const m of MODELS){if(m.custom)continue;const o=orientOf(m);
    if(above&&!mountOK(o,'ceiling'))continue;/* would have to hang upside down */
    if(down&&!(o&&o.free))continue;/* pointing straight down needs a body rated for any tilt */
    if(o&&!o.free&&o.tilt!=null&&!down){const pitch=Math.abs(Math.atan2(c.y-L0.y,Math.hypot(c.x-L0.x,c.z-L0.z))/D2R);if(pitch>o.tilt)continue;}
    const need=needFor(m,probe,sc,dist),req=wzLumens(sc,S.target,m,probe.content);let best=null;
    for(const l of lensesFor(m)){if(l.custom||l.user)continue;const r=lensRangeFor(l,m,probe),lm=m.lm*(l.lm||1);if(lm<req)continue;
      if(close){if(r[0]>.9)continue;}else if(!reaches(r,need))continue;
      const k=lm/req,mid=r[1]>r[0]?Math.abs((close?r[0]:need)-(r[0]+r[1])/2)/((r[1]-r[0])/2):0;
      const sc0=Math.abs(Math.log(k/1.3))+.25*mid+(close?r[0]:0)+(m.unc?.3:0)+(l.est?.2:0);
      if(!best||sc0<best.score)best={m,l,r,need,req,lm,score:sc0};}
    if(best)out.push(best);}
  return out.sort((x,y)=>x.score-y.score);}
/* the pick plus up to three alternatives from other makers or another brightness tier */
function wzChoices(list){if(!list.length)return [];const res=[list[0]],seen=new Set([list[0].m.mfr]);
  for(const c of list){if(res.length>=4)break;if(!seen.has(c.m.mfr)){res.push(c);seen.add(c.m.mfr);}}
  for(const c of list){if(res.length>=4)break;if(!res.includes(c)&&res.every(x=>x.m.series!==c.m.series||x.m.mfr!==c.m.mfr))res.push(c);}
  return res;}
/* put the chosen body in the scene, mount it, aim and zoom */
function wzBuild(a,sc,spot,ch){S.projectors=[];const p=newProjector({name:'P1',model:ch.m.id,lens:ch.l.id,...spot,target:sc.id,autoMount:true,roll:0,content:String(WZ_ASPECT[a.aspect]||'native'),color:COLORS[0]});
  p.shiftV=restShift(ch.m,ch.l);p.shiftH=0;S.projectors.push(p);S.sel={kind:'proj',id:p.id};
  /* on a shelf or stand it sits upright; on the ceiling Auto hangs it the right way */
  if(a.place==='back'||a.place==='close')p.autoMount=false;else applyAutoMount(p,true);fitProj(p,a.place==='close'?'place':'fill');
  return p;}
function wzRun(a){const sc=wzScene(a),spot=wzSpot(a,sc),list=pickProjector(sc,spot,a),ch=wzChoices(list);
  WZ.sc=sc;WZ.spot=spot;WZ.choices=ch;WZ.pick=ch[0]||null;
  if(WZ.pick)wzBuild(a,sc,spot,WZ.pick);else S.projectors=[];
  changed('surf');syncHeader();buildSurfaces();buildObjects();compute();}
function wzWhy(a){const ch=WZ.pick,sc=WZ.sc,L=WZ_LIGHT[a.light];
  const img=`${fmtLen(chordOf(sc))} × ${fmtLen(chordHOf(sc))}`;
  if(!ch){const req=wzLumens(sc,S.target,{rw:16,rh:9},'1.78'),maxLm=Math.max(...MODELS.filter(m=>!m.custom).map(m=>m.lm));
    const tips=[req>maxLm?`Even the brightest projector in the catalog (${maxLm.toLocaleString()} lm) can’t light ${img} to ${L.t.toLowerCase()} levels: make the image smaller or the room darker.`:'',
      'Try another spot for the projector (closer, or overhead), a smaller image, or a darker room.'];
    return `<p><b>Nothing in the catalog fits these answers.</b></p><p class="note">Your image is ${img} in ${L.t.toLowerCase()} light, so it needs roughly ${(Math.round(req/1000)*1000).toLocaleString()} lumens.</p>${tips.filter(Boolean).map(t=>`<p class="note">${esc(t)}</p>`).join('')}`;}
  const p=S.projectors[0],st=stats.proj[p.id],q=st&&st.q,mk=mountOf(p),dist=st&&st.dist;
  const flags=[];if(mk==='ceiling')flags.push('It hangs upside down (ceiling mount); the app flips the picture for you.');
  if(isPortrait(mk))flags.push('It runs on its side (portrait).');
  if(Math.abs(p.shiftV)>.5||Math.abs(p.shiftH)>.5)flags.push(`It uses lens shift (${pctS(p.shiftV)} up/down) to line the picture up without tilting.`);
  if(st&&st.keystone>12)flags.push(`It meets the surface at ${st.keystone.toFixed(0)}°, so expect some keystone correction.`);
  if(a.light==='bright')flags.push('The room is bright: blacks will look grey. Darken the room if you can.');
  if(a.aspect==='9:16')flags.push('A portrait image uses the middle of a landscape projector’s frame. A projector turned on its side would be brighter, if the model allows it.');
  const where={back:'from the back of the room',ceiling:'from the ceiling',close:'close to the wall',down:'from overhead, pointing down'}[a.place];
  const got=st&&st.avg?` It should reach about ${fmtL(st.avg,sc.gain)} on the image (you asked for ${fmtL(S.target,sc.gain)}).`:'';
  return `<p>Your image is <b>${img}</b> in <b>${L.t.toLowerCase()}</b> light, so it needs about <b>${(Math.round(ch.req/100)*100).toLocaleString()} lumens</b>.</p>
    <p>${esc(where[0].toUpperCase()+where.slice(1))}, ${dist?fmtLen(dist)+' away, ':''}that needs a lens with a throw ratio near <b>${(q?q.tr:ch.need).toFixed(2)}:1</b>.</p>
    <p>We chose the <b>${esc(ch.m.mfr)} ${esc(ch.m.name)}</b> (${ch.m.lm.toLocaleString()} lm) with the <b>${esc(ch.l.name.split(' (')[0])}</b> lens: bright enough with some headroom, and the lens covers that distance.${got}</p>
    ${flags.length?`<ul class="wzflags">${flags.map(f=>`<li>${esc(f)}</li>`).join('')}</ul>`:''}`;}
function wzCard(title,desc,on,fn,dis){const b=el('button','wzcard');b.type='button';b.setAttribute('aria-pressed',on?'true':'false');if(dis){b.disabled=true;}
  b.append(el('b','',esc(title)),el('span','',esc(desc)));b.addEventListener('click',fn);return b;}
function openWizard(){if(!WZ)WZ=Object.assign(wzDefaults(),S&&S.wizard?{...S.wizard,step:0}:{});WZ.step=0;try{localStorage.setItem('throwline:wizardSeen','1');}catch(e){}wzRender();}
function wzClose(){$('#modal').hidden=true;try{localStorage.setItem('throwline:wizardSeen','1');}catch(e){}}
function wzRender(){const a=WZ;const steps=['Space','Surface','Light','Projector','Result'];
  openModal('Start here',b=>{b.classList.add('wzbox');
    const ind=el('div','wzsteps');steps.forEach((t,i)=>{const s=el('span',i===a.step?'on':i<a.step?'done':'',`${i+1}. ${t}`);ind.append(s);});b.append(ind);
    const body=el('div','wzbody');b.append(body);const grid=()=>{const g=el('div','wzgrid');body.append(g);return g;};
    const set=(k,v)=>{a[k]=v;wzRender();};
    if(a.step===0){body.append(el('p','wzq','Where will the artwork be shown?'));const g=grid();
      [['gallery','Gallery or room','A room with walls: gallery, studio, project space'],['theatre','Theatre','A stage with a proscenium and seating'],['outdoor','Outdoors','A field, courtyard or building front'],['model','I have a SketchUp model','Import your own venue from SketchUp']].forEach(([v,t,d])=>g.append(wzCard(t,d,a.space===v,()=>set('space',v))));
      if(a.space==='gallery'){body.append(el('p','wzq','How big is the room?'));const g2=grid();
        Object.entries(WZ_ROOMS).forEach(([k,r])=>g2.append(wzCard(r.t,r.d,a.room===k,()=>{a.room=k;a.W=r.W;a.L=r.L;a.H=r.H;wzRender();})));
        g2.append(wzCard('Exact size','type the width, length and height',a.room==='exact',()=>set('room','exact')));
        if(a.room==='exact'){const r=el('div','grid3');r.append(fld('Width',num(a,'W',{min:2,max:200,on:'none',id:'wz-W'})),fld('Length',num(a,'L',{min:2,max:200,on:'none',id:'wz-L'})),fld('Height',num(a,'H',{min:2,max:60,on:'none',id:'wz-H'})));body.append(r);}}
      if(a.space==='model')body.append(el('p','note','Import your model in Venue → Imported model, then come back here, or set up the projector yourself on the Projectors tab.'));}
    else if(a.step===1){body.append(el('p','wzq','What are you projecting onto?'));const g=grid();
      [['wall','A wall','straight onto a painted wall'],['screen','A screen','a free-standing screen or panel'],['floor','The floor','a picture on the floor, seen from above']].forEach(([v,t,d])=>g.append(wzCard(t,d,a.surface===v,()=>{a.surface=v;if(v!=='floor'&&a.place==='down')a.place='ceiling';if(v==='floor')a.place='down';wzRender();})));
      body.append(el('p','wzq','How big should the image be?'));const g2=grid();
      g2.append(wzCard(a.surface==='floor'?'As big as fits':'Fill the wall','the largest image that fits the space',a.fill,()=>set('fill',true)),wzCard('A set width','type how wide it should be',!a.fill,()=>set('fill',false)));
      if(!a.fill){const r=el('div','grid3');r.append(fld('Image width',num(a,'width',{kind:'n',step:.5,min:.3,max:200,on:'none',id:'wz-w'}),{ro:'wzu'}));body.append(r);setTimeout(()=>setRO('wzu',S.units),0);}
      body.append(el('p','wzq','What shape is the artwork?'));const g3=grid();
      [['16:9','Widescreen 16:9','most video'],['4:3','4:3','older video, many photos'],['1:1','Square','1:1'],['2.39:1','Cinema wide','2.39:1'],['9:16','Portrait','9:16, phone-shaped']].forEach(([v,t,d])=>g3.append(wzCard(t,d,a.aspect===v,()=>set('aspect',v))));}
    else if(a.step===2){body.append(el('p','wzq','How much light will be in the room?'));const g=grid();
      Object.entries(WZ_LIGHT).forEach(([k,l])=>g.append(wzCard(l.t,l.d,a.light===k,()=>set('light',k))));
      body.append(el('p','note','Darker rooms need far less projector. Every bit of room light that falls on the image greys out the blacks.'));}
    else if(a.step===3){body.append(el('p','wzq','Where can the projector go?'));const g=grid();
      const opts=a.surface==='floor'?[['down','Overhead, pointing down','hung from the ceiling above the floor image'],['ceiling','On the ceiling, angled','hung from the ceiling to one side']]
        :[['back','Behind the audience','at the back of the room, on a shelf or stand above heads'],['ceiling','On the ceiling','hung upside down between the audience and the image'],['close','Close to the wall','a short-throw projector just in front of the image']];
      opts.forEach(([v,t,d])=>g.append(wzCard(t,d,a.place===v,()=>set('place',v))));}
    else{const r=el('div','wzresult');r.innerHTML=wzWhy(a);body.append(r);
      if(WZ.choices.length>1){body.append(el('p','wzq','Other projectors that would work'));const g=el('div','sugl');
        WZ.choices.slice(1).forEach(c=>{const row=el('div','row');const u=btn('Use this instead',()=>{WZ.pick=c;wzBuild(a,WZ.sc,WZ.spot,c);changed('obj');buildObjects();compute();wzRender();});
          const why=c.m.lm>WZ.pick.m.lm*1.4?'brighter, more headroom':c.m.lm<WZ.pick.m.lm*.75?'smaller and lighter, less headroom':'similar brightness';
          row.append(u,el('span','',`<b>${esc(c.m.mfr)} ${esc(c.m.name)}</b> · ${c.m.lm.toLocaleString()} lm · ${esc(c.l.name.split(' (')[0])} · ${why}`));g.append(row);});body.append(g);}}
    const nav=el('div','row wznav');
    if(a.step>0)nav.append(btn('Back',()=>{a.step--;wzRender();},'btn'));else nav.append(btn('Skip',()=>{wzClose();},'btn ghost'));
    const sp=el('span');sp.style.flex='1';nav.append(sp);
    if(a.step<3)nav.append(btn('Next',()=>{if(a.step===0&&a.space==='model'){wzClose();setTab('venue');S.mode='model';changed('surf');render();return;}a.step++;wzRender();},'btn pri'));
    else if(a.step===3)nav.append(btn('Build my mockup',()=>{wzRun(a);a.step=4;wzRender();},'btn pri'));
    else{nav.append(btn('Start over',()=>{a.step=0;wzRender();},'btn'));nav.append(btn(WZ.pick?'Open my mockup':'Open the space anyway',()=>{wzClose();setCam('orbit');setTab(WZ.pick?'proj':'scr');save();},'btn pri'));}
    b.append(nav);});}

/* ============================== SAVE / LOAD ============================== */
let saveT=null;
function save(){S.lib=LIB;clearTimeout(saveT);saveT=setTimeout(()=>{try{localStorage.setItem('throwline:plan',JSON.stringify(S));}catch(e){}},400);}
function load(){try{const j=localStorage.getItem('throwline:plan');if(j){const o=JSON.parse(j);if(o&&o.projectors){return Object.assign(baseState(),o);}}}catch(e){}return null;}
function toast(t){const d=el('div','chip');d.style.cssText='position:absolute;left:50%;bottom:14px;transform:translateX(-50%);color:var(--ink);border-color:var(--accent);z-index:5;max-width:90%';d.textContent=t;view.append(d);setTimeout(()=>d.remove(),4200);}
function copyText(t){const done=()=>toast('Copied to clipboard');if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(done,()=>showText(t));}else showText(t);}
function showText(t){openModal('Copy this text',(b)=>{const ta=el('textarea');ta.value=t;ta.readOnly=true;b.append(ta);setTimeout(()=>{ta.focus();ta.select();},50);});}
function openModal(title,fill){const m=$('#modal');m.innerHTML='';const b=el('div','box');b.setAttribute('role','dialog');b.setAttribute('aria-label',title);const h=el('div','row');h.style.justifyContent='space-between';const ht=el('h3','',esc(title));ht.style.cssText='margin:0;font-family:var(--f-disp);letter-spacing:.06em;text-transform:uppercase';h.append(ht,btn('Close',()=>{m.hidden=true;}));b.append(h);fill(b);m.append(b);m.hidden=false;}
$('#modal').addEventListener('click',e=>{if(e.target.id==='modal')e.target.hidden=true;});
$('#wizBtn').addEventListener('click',()=>openWizard());
$('#viewMode').after(help('heat'));$('#lumUnit').after(help('nits'));
$('#fileBtn').addEventListener('click',()=>openModal('Save or load a plan',b=>{
  b.append(el('p','note','Your plan is kept in this browser automatically. To move it elsewhere, copy the plan code below and paste it back in later, or load a .json plan file.'));
  const ta=el('textarea');ta.id='f-plan-json';ta.value=JSON.stringify(S,null,1);b.append(ta);
  const r=el('div','row');
  r.append(btn('Copy plan code',()=>{copyText(ta.value);}),btn('Load from text above',()=>{try{const o=JSON.parse(ta.value);S=Object.assign(baseState(),o);$('#modal').hidden=true;afterLoad();}catch(e){toast('That text isn’t a valid plan. Paste the full plan code, starting with {');}},'btn sm pri'));
  const fi=el('input');fi.type='file';fi.accept='.json,application/json';fi.id='f-plan-file';fi.addEventListener('change',()=>{const f=fi.files[0];if(!f)return;const rd=new FileReader();rd.onload=()=>{ta.value=rd.result;};rd.readAsText(f);});
  const fl=el('label','fld');fl.append(el('span','','Open a plan file'),fi);
  b.append(r,fl);
  const r2=el('div','row');r2.append(btn('Start empty room',()=>{S=freshState();S.name='New gallery';$('#modal').hidden=true;afterLoad();},'btn sm danger'));b.append(r2);
}));
$('#resetBtn').addEventListener('click',()=>openModal('Reset the plan',b=>{
  b.append(el('p','note','This replaces the current plan with a basic interior gallery: a 12 × 9 × 4 m room, one 6 m 16:9 wall screen, one projector aimed and zoomed to fill it, and two visitors. Copy your plan code from Save / load first if you want to keep it.'));
  const r=el('div','row');r.append(btn('Reset to basic gallery',()=>{preset('basic');$('#modal').hidden=true;afterLoad();},'btn sm pri'),btn('Cancel',()=>{$('#modal').hidden=true;}));b.append(r);
}));
$('#presetSel').addEventListener('change',e=>{const v=e.target.value;if(!v)return;preset(v);e.target.value='';afterLoad();});
$('#sceneName').addEventListener('input',e=>{S.name=e.target.value;save();});
document.querySelectorAll('#unitsSeg button').forEach(b=>b.addEventListener('click',()=>{S.units=b.dataset.v;syncHeader();save();render();}));
function setView(v){S.view=v;$('#viewMode').value=v;document.querySelectorAll('#dispSeg button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v?'true':'false'));dirty.compute=true;save();}
$('#viewMode').addEventListener('change',e=>setView(e.target.value));
document.querySelectorAll('#dispSeg button').forEach(b=>b.addEventListener('click',()=>setView(b.dataset.v)));
$('#lumUnit').addEventListener('change',e=>{S.lumUnit=e.target.value;dirty.color=true;save();render();});
function syncHeader(){$('#dimBtn').setAttribute('aria-pressed',S.dist!=='off'?'true':'false');$('#sceneName').value=S.name;document.querySelectorAll('#unitsSeg button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===S.units?'true':'false'));$('#viewMode').value=S.view;document.querySelectorAll('#dispSeg button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===S.view?'true':'false'));$('#lumUnit').value=S.lumUnit;$('#beamBtn').setAttribute('aria-pressed',S.beams?'true':'false');}
function afterLoad(){setTimeout(loadContent,0);mergeLib(S.lib);S.th=Object.assign(thDefaults(),S.th||{});S.model=Object.assign(modelDefaults(),S.model||{});S.look=Object.assign(lookDefaults(),S.look||{});restoreModel();if(!Array.isArray(S.risers))S.risers=[];if(!Array.isArray(S.guides))S.guides=[];S.guides.forEach(g=>{g.name=String(g.name).replace(/^(Guide \d+) \([^)]* from [^)]*\)$/,'$1');if(g.floor==null)g.floor=Math.abs(+g.y||0)<.005;});S.guides=S.guides.filter((g,i)=>!S.guides.slice(0,i).some(o=>sameGuide(o,g)));if(!Array.isArray(S.measures))S.measures=[];if(!Array.isArray(S.crowds))S.crowds=[];if(!S.dimsV){S.dist='sel';S.dimsV=1;}if(S.snap==null)S.snap=true;if(S.guideText==null)S.guideText=true;S.people.forEach(h=>{if(h.yaw==null)h.yaw=0;});S.projectors.forEach(p=>{const d=newProjector();for(const k in d)if(p[k]===undefined)p[k]=d[k];});S.screens.forEach(s=>{if(typeof s.convex==='string')s.convex=s.convex==='true';});
  syncHeader();dirty.surf=dirty.objs=dirty.compute=true;setCam('orbit');save();render();}

function restoreModel(){if(S.mode!=='model'||!S.model.name)return;if(MODELFILE&&MODELFILE.name===S.model.name&&RAWMODEL){rebuildModel();return;}
  idbGet().then(v=>{if(v&&v.name===S.model.name){loadModelData(v.name,v.ext,v.data,false);}else{MODELMSG=`Import ${S.model.name} again to see the model on this device.`;render();}}).catch(()=>{MODELMSG='This browser blocked storage. Import the model file again.';render();});}
/* ============================== BOOT ============================== */
loadLib();S=load();const freshVisit=!S;if(S){mergeLib(S.lib);S.th=Object.assign(thDefaults(),S.th||{});S.model=Object.assign(modelDefaults(),S.model||{});S.look=Object.assign(lookDefaults(),S.look||{});restoreModel();if(!Array.isArray(S.risers))S.risers=[];if(!Array.isArray(S.guides))S.guides=[];S.guides.forEach(g=>{g.name=String(g.name).replace(/^(Guide \d+) \([^)]* from [^)]*\)$/,'$1');if(g.floor==null)g.floor=Math.abs(+g.y||0)<.005;});S.guides=S.guides.filter((g,i)=>!S.guides.slice(0,i).some(o=>sameGuide(o,g)));if(!Array.isArray(S.measures))S.measures=[];if(!Array.isArray(S.crowds))S.crowds=[];if(!S.dimsV){S.dist='sel';S.dimsV=1;}if(S.snap==null)S.snap=true;if(S.guideText==null)S.guideText=true;}else{preset('gallery');}
S.units='ft';/* the app always opens in feet; the m / ft switch still changes it for the session */
try{const t=localStorage.getItem('throwline:tab');if(t)tab=t;}catch(e){}
resize();syncHeader();buildSurfaces();buildObjects();compute();loadContent();setCam('orbit');setTab(tab);dirty.surf=dirty.objs=false;dirty.compute=false;
loop();
if(freshVisit){let seen=false;try{seen=localStorage.getItem('throwline:wizardSeen')==='1';}catch(e){}if(!seen)openWizard();}
