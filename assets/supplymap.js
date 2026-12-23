/* MERLIN world supply map.
   MERLIN.supplyMap(box) answers two questions:
   1. Is anything in the world a problem right now? A Problem / Watch / OK board, one row per product.
   2. How does each product get made? Connected journeys: every line starts at one stop and ends at the next,
      so a raw material can be followed all the way to the finished thing.
   Both read the same chain list below. Routes are typical examples, not live shipments or named suppliers.

   Status rules (also printed on the page):
     Problem = its price gauge is up 15%+ or a bad headline today names shipping or energy supply at a passage it uses.
     Watch   = price up 7-15%, or bad conflict/disaster news near a passage or a supplier country it uses.
     OK      = neither. */
(()=>{
const M=window.MERLIN;if(!M)return;const{el}=M;
const STEP=['#a78bfa','#818cf8','#60a5fa','#38bdf8','#22d3ee','#e0f2fe'];
const ST=[{k:'OK',c:'#4f9bff',i:'✓'},{k:'Watch',c:'#facc15',i:'!'},{k:'Problem',c:'#f43f5e',i:'✕'}];
const HOT=15,WARM=7,low=s=>s.toLowerCase().replace(/\bai\b/,'AI');
/* passages ships must squeeze through */
const Z={
 hormuz:{at:[26.5,56.4],name:'Strait of Hormuz',re:/hormuz|persian gulf|gulf of oman|\biran/i,why:'A large share of the world’s oil, LNG and traded urea fertilizer leaves the Gulf this way.'},
 redsea:{at:[13,43.2],name:'Red Sea and Suez',re:/red sea|houthi|yemen|bab el|suez/i,why:'The shortcut between Asia, the Gulf and Europe. Ships that avoid it go around Africa, which adds a week or two and cost.'},
 blacksea:{at:[43.4,31.8],name:'Black Sea',re:/black sea|ukrain|odesa|odessa|crimea|bosporus|novorossiysk/i,why:'Ukraine and Russia ship wheat, corn, fuel and fertilizer from here.'},
 malacca:{at:[2.5,101.4],name:'Strait of Malacca',re:/malacca|singapore strait/i,why:'The main sea lane between the Indian Ocean and East Asia.'},
 tstrait:{at:[24.3,119.4],name:'Taiwan Strait',re:/taiwan|south china sea|tsmc/i,why:'Taiwan makes most of the world’s most advanced chips.'},
 panama:{at:[9.1,-79.7],name:'Panama Canal',re:/panama canal/i,why:'The shortcut between the Atlantic and Pacific. Drought has limited crossings in past years.'}};
/* open-water turning points, only there to keep ships off land */
const W={gomex:[26,-88],keys:[23.9,-82],bahama:[30,-79.3],yucatan:[21.6,-85.6],carib:[16.5,-75],antilles:[17.5,-61],nebrazil:[3,-42],ebrazil:[-9,-32.5],rio:[-24,-39],satl:[-22,-12],cape:[-37,19],
 seafrica:[-29,42],somalia:[2,56],oman:[21.5,61.5],lanka:[5,80],aceh:[6,94.5],scs:[10,110],luzon:[20.5,121],ryukyu:[29,131],
 pac1:[33,165],pac2:[33,-160],baja:[22,-114],manzanillo:[18.6,-105],spac:[-9,-115],spac2:[14,175],perusea:[-16,-77],chilesea:[-22,-72],ecuador:[-3,-82.6],
 natl:[44,-45],channel:[49,-6],gulfst:[47.6,-60.5],stlaw:[49.4,-65],wafrica:[13,-20],baltic1:[58.6,20],baltic2:[55.2,15.5],skag:[57.9,10.4],nsea:[59,1],natl2:[52,-35],
 odesa:[46.3,30.9],bosporus:[41,29],aegean:[38.6,25.4],crete:[35,27.8],nola:[29.3,-89.6],sabine:[28.7,-93.5]};
const JOB=[39.7,-75.5];
/* gauge = [series id, plain name]. n = stops {s:step, at, t:what comes out, d:what happens, p:place, c:country name as the news feed spells it}.
   legs = [from, to, what moves, via]. Every leg must join two stops, and every stop except the first and last step must have a line in and a line out. */
const CH=[
{k:'house',name:'A new house',gauge:['WPUSI012011','Construction materials prices'],so:'Shows up in every bid: framing, drywall, wire, roofing and concrete together.',
 steps:['Out of the ground','Made into a basic material','Made into a building product','Put together on site'],
 n:{pine:{s:0,at:[31.2,-83.2],t:'Pine logs',d:'Southern pine is cut and trucked to a mill',p:'Georgia'},
  mill:{s:1,at:[32.8,-87.6],t:'Framing lumber',d:'Logs are sawn into boards and dried in a kiln',p:'Alabama'},
  truss:{s:2,at:[35.6,-80.4],t:'Roof trusses',d:'Boards are cut and plated into trusses and wall panels',p:'North Carolina'},
  ore:{s:0,at:[33.1,-109.4],t:'Copper ore',d:'Ore is blasted and hauled out of an open pit',p:'Arizona'},
  cath:{s:1,at:[31.8,-106.4],t:'Pure copper',d:'Smelted copper is refined to nearly 100% pure',p:'El Paso, Texas'},
  wire:{s:2,at:[33.6,-85.1],t:'House wire',d:'Copper is drawn into wire and wrapped in plastic',p:'Georgia'},
  crude:{s:0,at:[31.9,-102.3],t:'Crude oil',d:'Oil is pumped and piped to the coast',p:'West Texas'},
  asph:{s:1,at:[29.8,-95.2],t:'Asphalt',d:'The heaviest part of the crude is left as asphalt',p:'Houston area'},
  shing:{s:2,at:[32.1,-81.1],t:'Shingles',d:'Asphalt and stone granules are pressed onto fiberglass mat',p:'Coastal Georgia'},
  gyp:{s:0,at:[45,-63.4],t:'Gypsum rock',d:'Soft white rock is quarried and loaded on ships',p:'Nova Scotia',c:'Canada'},
  wall:{s:2,at:[39.1,-76.6],t:'Drywall',d:'Gypsum is cooked, mixed with water and set between paper',p:'Baltimore area'},
  lime:{s:0,at:[41,-76.3],t:'Limestone',d:'Limestone is quarried and crushed',p:'Pennsylvania'},
  cem:{s:1,at:[40.7,-75.4],t:'Cement',d:'Limestone is baked in a kiln and ground to powder',p:'Lehigh Valley, Pennsylvania'},
  end:{s:3,at:JOB,t:'New house',d:'Crews pour, frame, wire, roof and finish',p:'Mid-Atlantic jobsite'}},
 legs:[['pine','mill','Logs by truck'],['mill','truss','Lumber by rail and truck'],['truss','end','Trusses by flatbed'],['ore','cath','Smelted copper'],['cath','wire','Copper by rail'],['wire','end','Wire on spools'],
  ['crude','asph','Crude by pipeline'],['asph','shing','Hot asphalt by barge and rail',['sabine','gomex','keys','bahama']],['shing','end','Shingles by truck'],['gyp','wall','Gypsum by ship',[[43,-66.5],[39,-72.5],[36.9,-75.4]]],['wall','end','Drywall by truck'],['lime','cem','Crushed stone'],['cem','end','Cement, mixed into concrete nearby']],
 note:'A house is several supply chains that all have to show up on the same lot in the right order. One late branch holds up the rest.'},
{k:'steel',name:'Steel building frame',gauge:['WPU1017','Steel mill prices'],so:'Shows up in bids with structural steel, rebar, metal studs, ductwork and pipe.',
 steps:['Mined or collected','Turned into iron','Made into steel','Cut and welded to size','Put up on site'],
 n:{ore:{s:0,at:[47.5,-92.5],t:'Iron ore',d:'Ore is mined and rolled into pellets',p:'Minnesota Iron Range'},
  scrap:{s:0,at:[40.2,-83],t:'Scrap steel',d:'Old cars, beams and appliances are shredded',p:'Ohio scrapyards'},
  bore:{s:0,at:[-19.6,-44],t:'Iron ore',d:'Ore is mined',p:'Minas Gerais, Brazil',c:'Brazil'},
  bf:{s:1,at:[41.6,-87.3],t:'Molten iron',d:'Pellets are melted with coke in a blast furnace',p:'Gary, Indiana'},
  pig:{s:1,at:[-20.3,-40.4],t:'Pig iron',d:'Ore is smelted into blocks that help scrap mills make cleaner steel',p:'Southeast Brazil',c:'Brazil'},
  bof:{s:2,at:[41.1,-85.1],t:'Sheet and plate',d:'Iron is blown into steel, then rolled',p:'Northern Indiana'},
  eaf:{s:2,at:[35.9,-89.9],t:'Beams and rebar',d:'Scrap and pig iron are melted with electricity, then rolled',p:'Northeast Arkansas'},
  fab:{s:3,at:[40.6,-77.6],t:'Finished steel parts',d:'Beams are cut, drilled and welded to the drawings',p:'Pennsylvania fabricator'},
  end:{s:4,at:JOB,t:'Building frame',d:'Ironworkers bolt it together',p:'Mid-Atlantic jobsite'}},
 legs:[['ore','bf','Pellets by lake ship',[[46.9,-90],[47.3,-87],[46.4,-84.8],[45.8,-84.8],[44,-86.8]]],['bf','bof','Iron, made into steel in the same region'],['bof','fab','Sheet and plate'],['bore','pig','Ore by rail'],['pig','eaf','Pig iron by ship and barge',['ebrazil','nebrazil','antilles','carib','yucatan','gomex','nola']],
  ['scrap','eaf','Scrap by rail and barge'],['eaf','fab','Beams by rail'],['fab','end','Steel by truck']],
 note:'Most US steel now starts as scrap melted in electric furnaces. Those mills blend in pig iron, and Brazil is the largest outside source.'},
{k:'lumber',name:'Lumber and framing',gauge:['WPU081','Lumber and wood prices'],so:'Shows up in framing packages, trusses, sheathing and remodel bids.',
 steps:['Trees cut','Sawn and dried','Built into trusses and panels','Framed on site'],
 n:{bcf:{s:0,at:[56,-126],t:'Spruce and pine logs',d:'Trees are harvested',p:'British Columbia',c:'Canada'},qf:{s:0,at:[50.6,-74.5],t:'Spruce logs',d:'Trees are harvested',p:'Northern Quebec',c:'Canada'},
  gaf:{s:0,at:[31.2,-83.2],t:'Southern pine logs',d:'Trees are harvested from tree farms',p:'Georgia'},sef:{s:0,at:[64,17.5],t:'Spruce logs',d:'Trees are harvested',p:'Northern Sweden'},
  bcm:{s:1,at:[53.6,-121.6],t:'Studs and boards',d:'Logs are sawn, dried and graded',p:'Prince George, BC',c:'Canada'},qm:{s:1,at:[48.3,-71.6],t:'Studs and boards',d:'Logs are sawn, dried and graded',p:'Quebec',c:'Canada'},
  alm:{s:1,at:[32.8,-87.6],t:'Wide lumber',d:'Logs are sawn, dried and graded',p:'Alabama'},sem:{s:1,at:[60.7,17.1],t:'Studs and boards',d:'Logs are sawn, dried and graded',p:'Gävle, Sweden'},
  truss:{s:2,at:[40.8,-78],t:'Trusses and wall panels',d:'Boards are cut and plated together',p:'Pennsylvania truss plant'},
  end:{s:3,at:JOB,t:'Framed house',d:'Framers stand the walls and set the roof',p:'Mid-Atlantic jobsite'}},
 legs:[['bcf','bcm','Logs by truck'],['qf','qm','Logs by truck'],['gaf','alm','Logs by truck'],['sef','sem','Logs by rail'],['bcm','truss','Lumber by rail',[[51,-105],[45,-93]]],['qm','truss','Lumber by truck and rail'],['alm','truss','Lumber by rail'],['sem','truss','Lumber by ship',['baltic1','baltic2','skag','nsea','natl2',[41,-62],[39,-73.5]]],['truss','end','Trusses by flatbed']],
 note:'Canada is the main outside supplier, so duties and wildfires there move US framing costs.'},
{k:'copper',name:'Wire and electrical gear',gauge:['PCOPPUSDM','Copper price'],so:'Shows up in electrical bids: wire, panels, switchgear and transformers.',
 steps:['Copper mined','Refined to pure copper','Made into wire and parts','Built into panels and gear','Installed'],
 n:{pm:{s:0,at:[-14.1,-72.3],t:'Copper ore',d:'Ore is mined and concentrated',p:'Southern Peru',c:'Peru'},cm:{s:0,at:[-24.3,-69.1],t:'Copper ore',d:'Ore is mined in the Atacama desert',p:'Northern Chile',c:'Chile'},am:{s:0,at:[33.1,-109.4],t:'Copper ore',d:'Ore is mined',p:'Arizona'},
  cr:{s:1,at:[-22,-69.8],t:'Pure copper sheets',d:'Copper is dissolved and plated out nearly pure',p:'Northern Chile',c:'Chile'},cs:{s:1,at:[28.3,117.2],t:'Pure copper',d:'Concentrate is smelted and refined',p:'Jiangxi, China',c:'China'},ar:{s:1,at:[31.8,-106.4],t:'Pure copper',d:'Smelted copper is refined',p:'El Paso, Texas'},
  gw:{s:2,at:[33.6,-85.1],t:'Wire and cable',d:'Copper rod is drawn, stranded and insulated',p:'Georgia'},cp:{s:2,at:[31.2,121.4],t:'Breakers and components',d:'Copper is stamped and wound into parts',p:'Shanghai area',c:'China'},
  mx:{s:3,at:[25.7,-100.3],t:'Panels and switchgear',d:'Parts and wire are assembled and tested',p:'Monterrey, Mexico',c:'Mexico'},
  end:{s:4,at:JOB,t:'Powered building',d:'Electricians install and energize it',p:'Mid-Atlantic jobsite'}},
 legs:[['pm','cs','Copper concentrate by ship',['perusea','spac','spac2','luzon']],['cm','cr','Ore on site'],['am','ar','Smelted copper'],['cr','gw','Copper by ship',['chilesea','ecuador','panama','yucatan','keys','bahama']],['ar','gw','Copper by rail'],['cs','cp','Copper by rail'],['cp','mx','Components by ship',['ryukyu','pac1','pac2','baja','manzanillo']],['gw','mx','Wire by truck'],['gw','end','Building wire by truck'],['mx','end','Gear by truck']],
 note:'Chile and Peru lead in mining and China in refining. Assembled gear is the slow step, which is why switchgear and transformers can have long waits.'},
{k:'oil',name:'Diesel and asphalt',gauge:['DCOILWTICO','Oil price'],so:'Shows up in fuel, delivery surcharges, paving and roofing.',
 steps:['Crude oil pumped','Refined','Stored near the job','Burned or paved'],
 n:{tx:{s:0,at:[31.9,-102.3],t:'Crude oil',d:'Oil is pumped from shale wells',p:'West Texas'},ab:{s:0,at:[56.7,-111.4],t:'Heavy crude',d:'Thick oil is dug or steamed out of sand',p:'Alberta',c:'Canada'},sa:{s:0,at:[26,49.6],t:'Crude oil',d:'Oil is pumped and loaded on tankers',p:'Saudi Arabia',c:'Saudi Arabia'},
  hr:{s:1,at:[29.8,-95],t:'Diesel and gasoline',d:'Crude is heated and split into fuels',p:'Houston area'},mr:{s:1,at:[41.4,-88.2],t:'Asphalt and diesel',d:'Heavy crude leaves a lot of asphalt behind',p:'Joliet, Illinois'},
  nj:{s:2,at:[40.7,-74.2],t:'Fuel terminal',d:'Fuel waits in tanks for delivery trucks',p:'New Jersey'},hm:{s:2,at:[40.4,-79.9],t:'Hot-mix asphalt',d:'Asphalt is mixed with hot stone',p:'Western Pennsylvania'},
  end:{s:3,at:JOB,t:'Trucks, equipment, paving',d:'Fuel runs the fleet and asphalt becomes the road',p:'Mid-Atlantic jobsite'}},
 legs:[['tx','hr','Crude by pipeline'],['sa','hr','Crude by tanker',['hormuz','oman','somalia','seafrica','cape','satl','nebrazil','antilles','carib','yucatan','gomex']],['ab','mr','Crude by pipeline',[[50.5,-107],[46.7,-96]]],['hr','nj','Fuel by pipeline',[[32.5,-88],[35.5,-81]]],['mr','hm','Asphalt by rail'],['nj','end','Fuel by truck'],['hm','end','Hot mix by truck']],
 note:'Oil is priced worldwide. Trouble at Hormuz raises the price in Delaware even if none of that oil comes here.'},
{k:'gas',name:'Natural gas and power',gauge:['MHHNGSP','Natural gas price'],so:'Shows up in heating, electric bills and anything baked in a kiln: brick, glass, cement.',
 steps:['Gas drilled','Cleaned or chilled to liquid','Delivered to a plant or port','Used for heat and power'],
 n:{ap:{s:0,at:[41.3,-79.6],t:'Raw gas',d:'Gas is drilled from shale',p:'Pennsylvania'},hv:{s:0,at:[32.3,-93.8],t:'Raw gas',d:'Gas is drilled from shale',p:'Louisiana'},qf:{s:0,at:[27.2,52.3],t:'Raw gas',d:'Gas is drilled offshore',p:'Qatar',c:'Qatar'},
  pp:{s:1,at:[39.6,-80.6],t:'Pipeline gas',d:'Water and other gases are taken out',p:'West Virginia'},sl:{s:1,at:[29.7,-93.9],t:'LNG',d:'Gas is chilled until it is liquid and fits on a ship',p:'Texas-Louisiana coast'},ql:{s:1,at:[25.9,51.5],t:'LNG',d:'Gas is chilled to liquid',p:'Ras Laffan, Qatar',c:'Qatar'},
  pw:{s:2,at:[40.4,-76.2],t:'Electricity',d:'Gas turns turbines',p:'Eastern Pennsylvania'},nl:{s:2,at:[51.9,4.4],t:'Gas again',d:'LNG is warmed back into gas',p:'Rotterdam'},jt:{s:2,at:[35.3,139.9],t:'Gas again',d:'LNG is warmed back into gas',p:'Tokyo Bay',c:'Japan'},
  end:{s:3,at:JOB,t:'Heat and power here',d:'Shops, homes and jobsites use it',p:'Mid-Atlantic'},de:{s:3,at:[50.6,9.5],t:'European factories',d:'Industry and homes use it',p:'Germany',c:'Germany'},jp:{s:3,at:[37.2,138.6],t:'Japanese power',d:'Power plants burn it',p:'Japan',c:'Japan'}},
 legs:[['ap','pp','Gas by pipe'],['pp','pw','Gas by pipeline'],['pw','end','Power lines'],['hv','sl','Gas by pipeline'],['sl','nl','LNG by ship',['gomex','keys','bahama','natl','channel',[50.6,.5]]],['nl','de','Gas by pipeline'],['qf','ql','Gas by undersea pipe'],['ql','jt','LNG by ship',['hormuz','oman','lanka','aceh','malacca','scs','luzon','ryukyu']],['jt','jp','Gas and power']],
 note:'Three separate journeys that compete with each other. When Qatar’s gas is stuck, Europe and Asia bid for American LNG, which can raise prices here.'},
{k:'fert',name:'Fertilizer and corn',gauge:['WPU0652','Fertilizer prices'],so:'Shows up in food costs, and in landscaping and farm clients’ budgets.',
 steps:['Pumped or mined','Made into fertilizer','Stored on the river','Spread on the field'],
 n:{tg:{s:0,at:[31.8,-95],t:'Natural gas',d:'Gas is drilled',p:'East Texas'},gg:{s:0,at:[25.4,49.6],t:'Natural gas',d:'Gas is drilled',p:'Saudi Arabia',c:'Saudi Arabia'},ph:{s:0,at:[27.5,-81.7],t:'Phosphate rock',d:'Rock is strip-mined',p:'Central Florida'},po:{s:0,at:[52.6,-107.5],t:'Potash ore',d:'Salty ore is mined deep underground',p:'Saskatchewan',c:'Canada'},
  am:{s:1,at:[30.1,-91],t:'Ammonia and urea',d:'Gas and air are turned into nitrogen fertilizer',p:'Donaldsonville, Louisiana'},gu:{s:1,at:[27.1,49.5],t:'Urea',d:'Gas is turned into nitrogen fertilizer',p:'Jubail, Saudi Arabia',c:'Saudi Arabia'},dp:{s:1,at:[28.2,-82.5],t:'Phosphate fertilizer',d:'Rock is treated with acid and ammonia',p:'Tampa area'},pg:{s:1,at:[50.4,-104.6],t:'Potash',d:'Ore is crushed and the salt removed',p:'Saskatchewan',c:'Canada'},
  st:{s:2,at:[38.6,-90.2],t:'River warehouse',d:'Barges unload for spring planting',p:'St. Louis'},
  end:{s:3,at:[41.8,-93.6],t:'Corn crop',d:'Farmers spread it and plant',p:'Iowa'}},
 legs:[['tg','am','Gas by pipeline'],['gg','gu','Gas by pipeline'],['ph','dp','Rock by rail'],['po','pg','Ore'],['am','st','Barge up the Mississippi'],['gu','st','Urea by ship and barge',['hormuz','oman','somalia','seafrica','cape','satl','nebrazil','antilles','carib','yucatan','nola']],['dp','st','Ship and barge',[[27,-85],'nola']],['pg','end','Potash by rail'],['st','end','Truck and rail']],
 note:'Nitrogen fertilizer is made from natural gas, so a gas or Hormuz problem in winter can become a farm cost problem at spring planting.'},
{k:'grain',name:'Wheat to bread',gauge:['PWHEAMTUSDM','Wheat price'],so:'Shows up in grocery bills, which squeeze household budgets.',
 steps:['Grown','Milled into flour','Baked','On the table'],
 n:{ks:{s:0,at:[38.4,-99],t:'Winter wheat',d:'Wheat is grown and harvested in early summer',p:'Kansas'},nd:{s:0,at:[47.6,-100.5],t:'Spring wheat',d:'High-protein wheat for bread',p:'North Dakota'},ua:{s:0,at:[48.6,32],t:'Wheat',d:'Wheat is grown and trucked to port',p:'Ukraine',c:'Ukraine'},
  km:{s:1,at:[39.1,-94.6],t:'Flour',d:'Grain is cleaned and ground',p:'Kansas City'},mm:{s:1,at:[44.9,-93.2],t:'Bread flour',d:'Grain is cleaned and ground',p:'Minneapolis'},em:{s:1,at:[31.2,29.9],t:'Flour',d:'Imported wheat is ground',p:'Alexandria, Egypt',c:'Egypt'},
  bk:{s:2,at:[40.7,-76.4],t:'Bread',d:'Flour, water and yeast are baked and bagged',p:'Pennsylvania bakery'},eb:{s:2,at:[29.9,31.4],t:'Flatbread',d:'Baked in neighborhood bakeries',p:'Cairo',c:'Egypt'},
  end:{s:3,at:JOB,t:'Grocery store',d:'Delivered fresh by route trucks',p:'Mid-Atlantic'},et:{s:3,at:[27.2,31],t:'Egyptian families',d:'Bread is a daily staple',p:'Egypt',c:'Egypt'}},
 legs:[['ks','km','Wheat by rail'],['nd','mm','Wheat by rail'],['km','bk','Flour by rail'],['mm','bk','Flour by rail'],['bk','end','Bread by truck'],['ua','em','Wheat by ship',['odesa','blacksea','bosporus','aegean','crete']],['em','eb','Flour by truck'],['eb','et','Bread']],
 note:'The US feeds itself with its own wheat, but the price is set worldwide. When Ukraine’s wheat cannot reach Egypt, Egypt buys elsewhere and prices move everywhere.'},
{k:'alum',name:'Aluminum windows and siding',gauge:['PALUMUSDM','Aluminum price'],so:'Shows up in windows, storefront, siding, gutters and HVAC coils.',
 steps:['Bauxite mined','Refined to white powder','Smelted into metal','Rolled and shaped','Installed'],
 n:{gb:{s:0,at:[10.9,-14.3],t:'Bauxite',d:'Red ore is mined near the surface',p:'Guinea'},bb:{s:0,at:[-1.6,-56.4],t:'Bauxite',d:'Red ore is mined',p:'Amazon, Brazil',c:'Brazil'},cans:{s:0,at:[41,-83.5],t:'Recycled aluminum',d:'Cans and scrap are collected',p:'Ohio'},
  qa:{s:1,at:[48.4,-71.2],t:'Alumina powder',d:'Ore is dissolved and turned to white powder',p:'Saguenay, Quebec',c:'Canada'},ba:{s:1,at:[-1.5,-48.7],t:'Alumina powder',d:'Ore is dissolved and turned to white powder',p:'Barcarena, Brazil',c:'Brazil'},
  sm:{s:2,at:[49.6,-67.6],t:'Aluminum ingot',d:'Powder is smelted using cheap hydropower',p:'Quebec North Shore',c:'Canada'},
  ro:{s:3,at:[38,-85.7],t:'Sheet and window frames',d:'Metal is rolled flat or pushed through a die',p:'Kentucky'},
  end:{s:4,at:JOB,t:'Windows and siding',d:'Installed on the building',p:'Mid-Atlantic jobsite'}},
 legs:[['gb','qa','Bauxite by ship',['wafrica',[30,-40],[45,-56],'gulfst','stlaw']],['bb','ba','Ore by river'],['ba','sm','Alumina by ship',[[4,-47],[20,-56],[41,-61],[46.8,-58.8],[48.4,-62]]],['qa','sm','Alumina'],['sm','ro','Ingot by rail and truck'],['cans','ro','Scrap by truck'],['ro','end','Products by truck']],
 note:'Smelting takes huge amounts of electricity, so the metal gets made where power is cheap, like Quebec.'},
{k:'chips',name:'Chips and AI servers',zones:['tstrait'],so:'Shows up in data-center work, controls, trucks, equipment and thermostats.',
 steps:['Materials and machines','Silicon wafers','Chips etched','Packaged and tested','Built into servers','Switched on'],
 n:{qz:{s:0,at:[35.9,-82.1],t:'Ultra-pure quartz',d:'Quartz is mined for the pots silicon is melted in',p:'Spruce Pine, North Carolina'},nl:{s:0,at:[51.4,5.4],t:'Chip-printing machines',d:'Machines that print circuits with light',p:'Netherlands'},
  wf:{s:1,at:[36.6,138.8],t:'Silicon wafers',d:'Silicon is melted, grown into crystals and sliced',p:'Japan',c:'Japan'},
  tw:{s:2,at:[24.9,121],t:'AI processors',d:'Circuits are printed layer by layer over months',p:'Taiwan',c:'Taiwan'},kr:{s:2,at:[37.2,127.1],t:'Memory chips',d:'Fast memory is made and stacked',p:'South Korea',c:'South Korea'},
  pk:{s:3,at:[22.9,120.2],t:'Finished chip package',d:'Processor and memory are joined and tested',p:'Taiwan',c:'Taiwan'},
  mx:{s:4,at:[20.7,-103.3],t:'Servers',d:'Boards, power and cooling go into racks',p:'Guadalajara, Mexico',c:'Mexico'},
  end:{s:5,at:[39,-77.5],t:'Data center',d:'Racks are powered up. Contractors built the shell',p:'Northern Virginia'}},
 legs:[['qz','wf','Quartz by ship',[[34,-118.5],'pac2','pac1']],['wf','tw','Wafers by air'],['wf','kr','Wafers by air'],['nl','tw','Machines by air',[[52,50],[42,90]]],['tw','pk','Processors'],['kr','pk','Memory by air'],['pk','mx','Chips by air',['pac1','pac2','baja']],['mx','end','Servers by truck']],
 note:'The hardest steps happen in only a few places. Taiwan does two of them, so trouble there has no quick replacement.'}];

/* bad news today, and what it touches */
const SHIP=/shipping|tanker|vessel|cargo|blockade|\bports?\b|pipeline|refiner|oil (facilit|field|terminal|export)|gas (facilit|field|export)|grain (export|deal|terminal)|canal/i;
/* what to do when it is Watch or Problem, and what tends to move next if it keeps up */
const ACT={house:'Check how long supplier quotes are good for, and whether bids have a line for material price changes.',
 steel:'Get steel quotes with an expiration date, order long-lead pieces early, and look for a price-escalation clause before signing fixed bids.',
 lumber:'Re-price framing packages close to the bid date instead of reusing old numbers.',
 copper:'Ask for lead times on panels and switchgear at bid time, and hold wire quotes to a short window.',
 oil:'Look at fuel and delivery surcharges in open bids, and ask paving and roofing suppliers about their next price change.',
 gas:'Check energy costs in the shop budget, and ask about brick, glass and cement prices.',
 fert:'Landscapers and farm clients may want to price spring supplies early.',grain:'Mostly a household budget issue. Little direct effect on jobs.',
 alum:'Confirm window, storefront and siding quotes before locking a bid.',chips:'Ask about lead times on controls, thermostats and equipment with circuit boards.'};
const NEXT={house:'New-home and remodel bids, then builders’ willingness to start new work.',steel:'Ductwork, metal studs, pipe and rebar, then trucks and equipment, then margins on fixed-price commercial jobs.',
 lumber:'Trusses and wall panels, then remodel bids.',copper:'Wire first, then panels, motors and HVAC equipment.',oil:'Diesel first, then delivery charges, then asphalt and shingles.',gas:'Power bills and fertilizer, then brick, glass and cement.',
 fert:'Spring planting costs, then food.',grain:'Flour and animal feed, then groceries.',alum:'Windows and siding, then HVAC coils.',chips:'Controls and equipment lead times.'};
const ZNEXT={hormuz:'Oil and diesel usually react first, then LNG, then fertilizer ahead of spring planting, then asphalt and shipping charges.',redsea:'Ocean freight rates first, then arrival times for imported goods.',
 blacksea:'Wheat and corn first, then animal feed and food.',malacca:'Freight and Asian fuel prices first, then imported parts.',tstrait:'Chips first, then servers, vehicles, controls and equipment.',panama:'Gulf Coast grain and LNG freight first, then imported goods on the East Coast.'};

const css=`.sboard{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:10px;margin:14px 0}
.srow{display:grid;grid-template-columns:auto 1fr;gap:4px 11px;text-align:left;align-content:start;padding:12px 14px;border:1px solid var(--line);border-left:4px solid var(--s);border-radius:12px;background:var(--panel);color:inherit;font:inherit;cursor:pointer}
.srow:hover,.srow[aria-pressed=true]{border-color:var(--s)}.srow b{font-size:15.5px}.srow p{grid-column:1/-1;margin:0;font-size:13.5px;line-height:1.4;color:var(--dim)}
.sbad{display:inline-flex;align-items:center;gap:5px;padding:1px 9px;border-radius:99px;font-size:12.5px;font-weight:700;color:#06101f;background:var(--s);white-space:nowrap;justify-self:start;align-self:center}
.sverd{font-size:19px;line-height:1.35;margin:4px 0 0}.srule{font-size:13px;color:var(--dim);margin:0 0 22px}
.snext{margin:0 0 26px}.snext h3{font-size:20px;margin:0 0 4px}.snext .sgrid{margin-top:12px}.srisk .do{color:inherit}.srisk .do b{color:#93c5fd}
.smap{position:relative;margin-top:14px;border:1px solid var(--line);border-radius:14px;background:#030914;overflow:hidden}.smap canvas{display:block;width:100%;touch-action:pan-y}
.smap .tip{position:absolute;pointer-events:none;max-width:270px;padding:9px 11px;border-radius:9px;background:rgba(4,9,22,.96);border:1px solid rgba(148,197,255,.35);font-size:13px;line-height:1.35;color:#e6f2ff;opacity:0;transition:opacity .12s}
.smap .tip b{display:block;margin-bottom:3px}.smap .tip.on{opacity:1}
.sctl{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px}.sctl button{min-width:44px;height:44px;border-radius:99px;border:1px solid var(--line);background:var(--panel);color:inherit;font:inherit;font-weight:700;cursor:pointer;padding:0 14px}
.sctl button[aria-pressed=true]{background:var(--c);color:#06101f;border-color:var(--c)}.scap{font-size:16px;min-height:1.5em;margin:10px 0 0}
.smade{position:relative;margin-top:18px;display:grid;gap:14px 46px;align-items:center}.smade svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.smade .hd{align-self:end;font-size:13px;font-weight:650;color:var(--dim)}.smade .col{display:grid;gap:12px;align-content:center;position:relative}
.sn{padding:10px 12px;border:1px solid var(--line);border-top:3px solid var(--c);border-radius:11px;background:#0c1730;position:relative}.sn b{display:block;font-size:15px}.sn p{margin:3px 0 0;font-size:13px;line-height:1.35;color:var(--dim)}.sn small{display:block;margin-top:4px;font-size:12.5px;color:#a9bddb}
.strand{margin:0 0 16px;padding:12px 14px;border:1px solid var(--line);border-radius:12px;background:var(--panel)}
.strand ol{list-style:none;margin:0;padding:0}.strand li{position:relative;padding:0 0 16px 38px}.strand li:last-child{padding-bottom:0}
.strand li::before{content:'';position:absolute;left:12px;top:26px;bottom:0;width:2px;background:#3b82f6}.strand li:last-child::before{display:none}
.snum{display:grid;place-items:center;width:26px;height:26px;border-radius:50%;background:var(--c);color:#06101f;font-weight:700;font-size:13px}.strand .snum{position:absolute;left:0;top:0}
.strand b{font-size:15px}.strand p{margin:2px 0 0;font-size:13.5px;color:var(--dim)}.strand .mv{color:#93c5fd;margin-top:6px}
.sgrid{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:18px}@media(max-width:860px){.sgrid{grid-template-columns:1fr}}
.srisk{padding:13px 15px;border:1px solid var(--line);border-radius:11px;background:var(--panel)}.srisk h4{margin:0 0 8px;font-size:16px}.srisk p{margin:6px 0 0;font-size:14px;color:var(--dim)}.srisk a{display:block;margin-top:6px;font-size:13.5px;color:#93c5fd;text-decoration:none}.srisk a:hover{text-decoration:underline}`;

M.supplyChains=CH;
M.supplyMap=async(box,opts={})=>{
 if(!document.getElementById('smapcss'))document.head.append(el('style',{id:'smapcss',text:css}));
 /* rewound pages have no matching old headlines, so they judge on prices alone */
 const rewound=!!M.tm?.on,ev=rewound?null:await M.get('data/events.json'),items=ev?.items||[];
 const bad=items.filter(i=>i.tone==='bad'&&(i.kind==='conflict'||i.kind==='disaster'||i.kind==='trade')),txt=i=>(i.title||'')+' '+(i.summary||'');
 const zone={};for(const[k,z]of Object.entries(Z)){const s=bad.filter(i=>z.re.test(txt(i))||(k==='hormuz'&&i.hormuz));zone[k]={s,lv:!s.length?0:s.some(i=>SHIP.test(txt(i)))?2:1}}
 const gauge=c=>{const s=c.gauge&&M.S(c.gauge[0]),o=s?.obs;if(!o?.length)return null;
  if(s.unit==='yoy')return{v:o.at(-1)[1],was:o.length>3?o.at(-4)[1]:null,per:'from a year ago',as:o.at(-1)[0]};
  const last=o.at(-1),cut=new Date(Date.parse(last[0])-91*864e5).toISOString().slice(0,10),b=o.filter(x=>x[0]<=cut).at(-1)||o[0];return{v:(last[1]/b[1]-1)*100,per:'over three months',as:last[0]}};
 const judge=c=>{const g=gauge(c),zs=[...new Set([...(c.zones||[]),...c.legs.flatMap(l=>(l[3]||[]).filter(v=>Z[v]))])],cs=[...new Set(Object.values(c.n).map(n=>n.c).filter(Boolean))];
  const sup=cs.map(k=>({k,s:bad.filter(i=>i.place===k)})).filter(x=>x.s.length),gl=!g?0:g.v>=HOT?2:g.v>=WARM?1:0,hz=zs.filter(k=>zone[k].lv).sort((a,b)=>zone[b].lv-zone[a].lv);
  const lv=Math.max(gl,...zs.map(k=>zone[k].lv),sup.length?1:0),why=[];
  if(g)why.push(`${c.gauge[1]} ${Math.abs(g.v)<.5?'flat':(g.v>0?'up ':'down ')+Math.abs(g.v).toFixed(g.v<10&&g.v>-10?1:0)+'%'} ${g.per}${dir(g)>0?' and speeding up':dir(g)<0?', but cooling off':''}.`);
  if(hz.length)why.push(`Bad news near the ${hz.map(k=>Z[k].name.replace(/^the /i,'')).join(' and the ')}.`);
  if(sup.length)why.push(`Trouble in ${sup.map(x=>x.k).join(' and ')}, a supplier.`);
  if(!hz.length&&!sup.length&&!rewound&&ev)why.push('Nothing in today’s news on its route.');if(!g)why.push('No price gauge for this one yet.');
  return{lv,why,g,zs,hz,sup}};
 const dir=g=>!g||g.was==null?0:g.v>=WARM&&g.v-g.was>=2?1:g.was>=WARM&&g.v-g.was<=-2?-1:0,pc=v=>`${v>0?'up':'down'} ${Math.abs(v).toFixed(Math.abs(v)<10?1:0)}%`;
 const J=new Map(CH.map(c=>[c.k,judge(c)])),riskLeg=(c,l)=>Math.max(0,...(l[3]||[]).filter(v=>Z[v]).map(v=>zone[v].lv),J.get(c.k).sup.some(x=>x.k===c.n[l[0]].c)?1:0);
 let sel=opts.start||'world';const world={k:'world',name:'World today'},chain=()=>CH.find(c=>c.k===sel);

 /* board */
 const cnt=l=>CH.filter(c=>J.get(c.k).lv===l).length,badge=l=>el('span',{class:'sbad',style:`--s:${ST[l].c}`},ST[l].i+' '+ST[l].k),nm=l=>CH.filter(c=>J.get(c.k).lv===l).map(c=>low(c.name));
 const verdict=el('p',{class:'sverd',text:cnt(2)?`${cnt(2)} problem${cnt(2)>1?'s':''} right now: ${nm(2).join(', ')}. ${cnt(1)} to watch, ${cnt(0)} OK.`:`No clear problems right now. ${cnt(1)} to watch, ${cnt(0)} OK.`});
 const pick=(k,go)=>{sel=k;render();if(go)map.scrollIntoView({behavior:M.reduced?'auto':'smooth',block:'center'})};
 const board=el('div',{class:'sboard'},[...CH].sort((a,b)=>J.get(b.k).lv-J.get(a.k).lv).map(c=>{const j=J.get(c.k);return el('button',{type:'button',class:'srow','data-k':c.k,style:`--s:${ST[j.lv].c}`,onclick:()=>pick(c.k,true)},badge(j.lv),el('b',{text:c.name}),el('p',{text:j.why.join(' ')}))}));
 const when=ev?.generated?' News checked '+new Date(ev.generated).toLocaleString('en-US',{timeZone:'America/New_York',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})+' ET.':rewound?' Rewound view: prices only, no old headlines.':' World news feed not available, so this is prices only.';
 const rule=el('p',{class:'srule',text:`Problem: price up ${HOT}% or more, or bad news about shipping or energy on its route. Watch: price up ${WARM} to ${HOT}%, or bad news near its route or a supplier. This is a keyword read of headlines, so open the story before acting on it.${when}`});
 /* what could be next: three early signs, each with what tends to follow */
 const early=[],row=(t,...k)=>early.push(el('div',{class:'srisk'},el('h4',{text:t}),...k.filter(Boolean).map(x=>typeof x==='string'?el('p',{text:x}):x))),lead=(b,t)=>el('p',{class:'do'},el('b',{text:b+' '}),t);
 CH.map(c=>[c,J.get(c.k).g]).filter(([,g])=>dir(g)>0).sort((a,b)=>(b[1].v-b[1].was)-(a[1].v-a[1].was)).slice(0,2).forEach(([c,g])=>row('Speeding up: '+c.name.toLowerCase().replace(/^a /,''),`${c.gauge[1]} were ${pc(g.was)} three months earlier and are ${pc(g.v)} now, compared with a year before.`,lead('Could hit next:',NEXT[c.k]),lead('What to do:',ACT[c.k])));
 Object.keys(Z).filter(k=>zone[k].lv).forEach(k=>{const u=CH.filter(c=>{const j=J.get(c.k);return j.hz.includes(k)&&j.g&&j.g.v<WARM});if(u.length)row('In the news, not in prices yet: '+Z[k].name,`Bad news nearby, but no jump so far in ${u.map(c=>c.gauge[1].toLowerCase()).join(' or ')}.`,lead('If it gets worse:',ZNEXT[k]))});
 const avg=(id,a,b)=>{const o=M.S(id)?.obs;if(!o||o.length<15)return null;const x=o.slice(a,b).map(q=>q[1]);return x.reduce((p,q)=>p+q,0)/x.length},yy=id=>{const n=avg(id,-3),y=avg(id,-15,-12);return n&&y?(n/y-1)*100:null},hp=yy('PERMIT'),nr=yy('TLNRESCONS');
 if(hp!=null)row('Work ahead: '+(hp<=-5?'home building may slow':hp>=5?'home building may pick up':'home building looks steady'),`Building permits over the latest three months are ${pc(hp)} from the same months a year ago. Permits come before the work does.`+(nr!=null?` Commercial and public construction spending is ${pc(nr)}.`:''),
  lead('Could hit next:',hp<=-5?'Framers and foundation crews first, then electricians, plumbers and HVAC, then finish trades.':hp>=5?'Crews and lumber get tighter first, then the finish trades get busy.':'No clear shift yet.'),hp<=-5?lead('What to do:','Ask home-building clients how many signed jobs they have for spring, and how much is commercial.'):null);
 const cool=CH.filter(c=>dir(J.get(c.k).g)<0);if(cool.length)row('Cooling off',`Still worth checking, but the increases are getting smaller: ${cool.map(c=>`${c.gauge[1].toLowerCase()} (${pc(J.get(c.k).g.was)}, now ${pc(J.get(c.k).g.v)})`).join(', ')}.`,lead('What to do:','Ask suppliers whether older, higher quotes can come down.'));
 const radar=el('div',{style:'margin-top:14px'});
 const nextBox=el('div',{class:'snext'},el('h3',{text:'What could be next'}),el('p',{class:'note',text:'Early signs, not predictions. Each one shows what has started to move and what usually follows.'}),radar,el('div',{class:'sgrid'},early.length?early:el('p',{class:'note',text:'No early signs stand out right now.'})));
 const pills=el('div',{class:'pillrow',role:'group','aria-label':'Choose what to see made'},[world,...CH].map(c=>el('button',{type:'button',class:'pill','data-k':c.k,text:c.name,onclick:()=>pick(c.k)})));
 const cv=el('canvas',{role:'img'}),tip=el('div',{class:'tip','aria-hidden':'true'}),map=el('div',{class:'smap'},cv,tip),ctl=el('div',{class:'sctl'}),cap=el('p',{class:'scap'}),made=el('div'),more=el('div',{class:'sgrid'});
 box.append(verdict,board,rule,nextBox,pills,map,ctl,cap,made,more);
 if(M.pic)M.pic.radar(radar,[['WPU1017','Steel'],['PCOPPUSDM','Copper'],['PALUMUSDM','Aluminum'],['WPU081','Lumber'],['WPUSI012011','All materials'],['MHHNGSP','Natural gas'],['WPU0652','Fertilizer'],['PWHEAMTUSDM','Wheat'],['CES2000000003','Crew pay'],['CPIUFDSL','Groceries'],['CPIMEDSL','Medical care'],['CUSR0000SAH1','Rent and housing'],['CSUSHPINSA','Home prices']].map(([id,name])=>({name,...M.pic.yoyOf(M.S(id))})));

 /* land mask: white land on black sea, turned into a land-only layer */
 const land=await new Promise(res=>{const im=new Image();im.onload=()=>{try{const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);const d=g.getImageData(0,0,c.width,c.height),a=d.data;for(let i=0;i<a.length;i+=4){a[i+3]=a[i];a[i]=30;a[i+1]=51;a[i+2]=82}g.putImageData(d,0,0);res(c)}catch(e){res(null)}};im.onerror=()=>res(null);im.src='assets/earth-land.png'});

 /* geometry: longitudes are unrolled so a Pacific crossing is one unbroken line */
 const at=v=>Array.isArray(v)?v:(Z[v]?.at||W[v]),near=(lo,ref)=>lo+360*Math.round((ref-lo)/360);
 const unroll=c=>{const pos={},legs=c.legs.map(l=>[c.n[l[0]].at,...(l[3]||[]).map(at),c.n[l[1]].at]);const walk=(pts,ref)=>{let r=ref;return pts.map(([a,o])=>{r=near(o,r);return[a,r]})};
  const ends=Object.keys(c.n).filter(k=>!c.legs.some(l=>l[0]===k)),out=[];
  for(const e of ends){if(!pos[e])pos[e]=c.n[e].at[1];for(let go=true;go;){go=false;c.legs.forEach((l,i)=>{if(out[i])return;if(pos[l[1]]!=null){const r=walk([...legs[i]].reverse(),pos[l[1]]).reverse();if(pos[l[0]]==null)pos[l[0]]=r[0][1];out[i]=r;go=true}})}}
  return{pos,legs:out}};
 const curve=p=>{if(p.length===2){const[a,b]=p,dx=b[0]-a[0],dy=b[1]-a[1],m=[(a[0]+b[0])/2+dy*.16,(a[1]+b[1])/2-dx*.16];return Array.from({length:25},(_,i)=>{const t=i/24,u=1-t;return[u*u*a[0]+2*u*t*m[0]+t*t*b[0],u*u*a[1]+2*u*t*m[1]+t*t*b[1]]})}
  const o=[];for(let i=0;i<p.length-1;i++){const a=p[i-1]||p[i],b=p[i],c=p[i+1],d=p[i+2]||c;for(let k=0;k<12;k++){const t=k/12,q=j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t);o.push([q(0),q(1)])}}o.push(p.at(-1));return o};
 let G=null,dpr=1;
 const size=()=>{const w=map.clientWidth;if(!w)return;const c=chain(),U=c&&unroll(c),phone=w<640;let lo0,lo1,la0,la1;
  if(!c){[lo0,lo1,la0,la1]=[-132,152,-42,66]}else{const P=U.legs.flat();lo0=Math.min(...P.map(p=>p[1]));lo1=Math.max(...P.map(p=>p[1]));la0=Math.min(...P.map(p=>p[0]));la1=Math.max(...P.map(p=>p[0]));const px=Math.max(4,(lo1-lo0)*.09),py=Math.max(3,(la1-la0)*.14);lo0-=px;lo1+=px;la0-=py;la1+=py}
  const h=Math.max(w*(phone?.62:.36),Math.min(w*(phone?1.1:.52),w*(la1-la0)/(lo1-lo0))),k=Math.min(w/(lo1-lo0),h/(la1-la0)),cx=(lo0+lo1)/2;let cy=(la0+la1)/2;const xy=(a,o)=>[w/2+(o-cx)*k,h/2-(a-cy)*k];
  dpr=Math.min(2.5,devicePixelRatio||1)*(M.perf.tier>0?1:.75);cv.style.height=h+'px';cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);
  const base=document.createElement('canvas');base.width=cv.width;base.height=cv.height;const g=base.getContext('2d');g.scale(dpr,dpr);g.fillStyle='#04101f';g.fillRect(0,0,w,h);g.imageSmoothingQuality='high';
  if(land)for(const s of[-720,-360,0,360]){const[x0,y0]=xy(90,-180+s);if(x0<w&&x0+360*k>0)g.drawImage(land,x0,y0,360*k,180*k)}
  G={w,h,k,xy,base,phone,legs:[],nodes:[]};
  if(c){/* nudge crowded stops apart, and let the lines follow them */
   const N=Object.entries(c.n).map(([id,n])=>{const[x,y]=xy(n.at[0],U.pos[id]??n.at[1]);return{id,n,x,y}}),gap=phone?23:29;
   for(let r=0;r<80;r++)for(let i=0;i<N.length;i++)for(let j=i+1;j<N.length;j++){const a=N[i],b=N[j];let dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);if(d>=gap)continue;if(d<.01){dx=1;dy=0;d=1}const m=(gap-d)/2/d;a.x-=dx*m;a.y-=dy*m;b.x+=dx*m;b.y+=dy*m}
   for(const a of N){a.x=Math.max(16,Math.min(w-16,a.x));a.y=Math.max(16,Math.min(h-16,a.y))}
   const by=Object.fromEntries(N.map(a=>[a.id,a]));G.nodes=N;G.legs=c.legs.map((l,i)=>{const p=U.legs[i].map(q=>xy(...q)),a=by[l[0]],b=by[l[1]];p[0]=[a.x,a.y];p[p.length-1]=[b.x,b.y];return{l,s:c.n[l[0]].s,to:c.n[l[1]].s,lv:riskLeg(c,l),p:curve(p)}});
   G.zones=J.get(c.k).zs.map(z=>{const leg=U.legs.flat().find(q=>q[0]===Z[z].at[0]&&((q[1]-Z[z].at[1])%360===0)),[x,y]=xy(Z[z].at[0],leg?leg[1]:near(Z[z].at[1],cx));return{z,x,y}})}
  else{G.legs=CH.flatMap(c=>{const u=unroll(c);return c.legs.flatMap((l,i)=>[-360,0,360].map(s=>({l,c,lv:riskLeg(c,l),p:curve(u.legs[i].map(([a,o])=>xy(a,o+s)))})).filter(q=>q.p.some(([x])=>x>0&&x<w)))}).sort((a,b)=>a.lv-b.lv);
   G.zones=Object.keys(Z).map(z=>{const[x,y]=xy(...Z[z].at);return{z,x,y}});
   G.sup=[...new Set(CH.flatMap(c=>J.get(c.k).sup.map(x=>x.k)))].map(k=>{const i=bad.find(b=>b.place===k),[x,y]=xy(i.lat,i.lon);return{k,i,x,y}})}};

 /* playback: each step's lines draw in turn, then the whole journey holds */
 let play=!M.reduced,step=0,t0=performance.now(),last=0,raf=0,vis=true,shown=-1;const SEC=2600;
 const trace=(g,p,f=1)=>{const m=Math.max(1,(p.length-1)*f),n=Math.floor(m);g.beginPath();g.moveTo(...p[0]);for(let i=1;i<=n;i++)g.lineTo(...p[i]);let e=p[n];if(n<m&&p[n+1]){const t=m-n;e=[p[n][0]+(p[n+1][0]-p[n][0])*t,p[n][1]+(p[n+1][1]-p[n][1])*t];g.lineTo(...e)}g.stroke();return e};
 const text=(g,s,x,y,c='#e8f1ff')=>{g.lineWidth=4;g.strokeStyle='rgba(2,8,20,.92)';g.lineJoin='round';g.strokeText(s,x,y);g.fillStyle=c;g.fillText(s,x,y)};
 const draw=now=>{if(!G)size();if(!G)return;const g=cv.getContext('2d'),{w,h,phone}=G,c=chain();g.setTransform(1,0,0,1,0,0);g.drawImage(G.base,0,0);g.scale(dpr,dpr);g.lineCap='round';const fs=phone?11.5:13,taken=[];
  const free=b=>b[0]>=3&&b[1]>=2&&b[0]+b[2]<=w-3&&b[1]+b[3]<=h-2&&!taken.some(o=>b[0]<o[0]+o[2]&&o[0]<b[0]+b[2]&&b[1]<o[1]+o[3]&&o[1]<b[1]+b[3]);
  const label=(s,x,y,r,col,force)=>{const tw=g.measureText(s).width,H=fs+4;for(const[bx,by]of[[x+r+4,y-H/2],[x-r-4-tw,y-H/2],[x-tw/2,y+r+2],[x-tw/2,y-r-H-2],[x+r,y+r-2],[x-r-tw,y+r-2],[x+r,y-r-H+2],[x-r-tw,y-r-H+2]]){const b=[bx-1,by,tw+2,H];if(free(b)){taken.push(b);g.textAlign='left';text(g,s,bx,by+fs-1,col);return true}}return false};
  const diamond=(x,y,lv)=>{g.save();g.translate(x,y);g.rotate(Math.PI/4);g.fillStyle=lv?ST[lv].c:'#94a3b8';g.strokeStyle='#020814';g.lineWidth=2;g.fillRect(-5.5,-5.5,11,11);g.strokeRect(-5.5,-5.5,11,11);g.restore();taken.push([x-8,y-8,16,16])};
  g.font=`600 ${fs}px system-ui,sans-serif`;
  if(!c){for(const q of G.legs){g.globalAlpha=q.lv?.85:.28;g.strokeStyle=q.lv?ST[q.lv].c:'#7fa6d8';g.lineWidth=q.lv?2.2:1.2;trace(g,q.p)}g.globalAlpha=1;
   for(const z of G.zones)diamond(z.x,z.y,zone[z.z].lv);for(const s of G.sup){g.fillStyle=ST[1].c;g.strokeStyle='#020814';g.lineWidth=2;g.beginPath();g.arc(s.x,s.y,6,0,7);g.fill();g.stroke();taken.push([s.x-8,s.y-8,16,16])}
   for(const z of[...G.zones].sort((a,b)=>zone[b.z].lv-zone[a.z].lv))label(Z[z.z].name,z.x,z.y,8,zone[z.z].lv?ST[zone[z.z].lv].c:'#cbd5e1');for(const s of G.sup)label(s.k,s.x,s.y,7,ST[1].c);return}
  const n=c.steps.length,el2=(now-t0)/SEC;if(play){const i=Math.floor(el2)%(n+1);step=Math.min(i,n-1)}const f=play?(Math.floor(el2)%(n+1)>=n-1?1:Math.min(1,(el2%1)*1.25)):1,full=step===n-1;if(step!==shown){shown=step;caption()}
  for(const q of G.legs){const on=full||q.s<=step,act=!full&&q.s===step,col=q.lv?ST[q.lv].c:STEP[q.s];
   g.setLineDash([3,7]);g.globalAlpha=.4;g.strokeStyle='#7fa6d8';g.lineWidth=1.4;if(!on)trace(g,q.p);g.setLineDash([]);if(!on)continue;
   g.globalAlpha=act||full?1:.6;g.strokeStyle='#020814';g.lineWidth=5.5;trace(g,q.p,act?f:1);g.strokeStyle=col;g.lineWidth=act?3.6:2.6;const e=trace(g,q.p,act?f:1);g.globalAlpha=1;
   if(act&&f<1){g.fillStyle='#fff';g.beginPath();g.arc(e[0],e[1],5,0,7);g.fill()}else{/* arrow partway along shows direction */const m=Math.floor(q.p.length*.55),a=q.p[m-1],b=q.p[m],r=Math.atan2(b[1]-a[1],b[0]-a[0]);g.save();g.translate(...b);g.rotate(r);g.fillStyle=col;g.strokeStyle='#020814';g.lineWidth=1.5;g.beginPath();g.moveTo(8,0);g.lineTo(-5,-6);g.lineTo(-5,6);g.closePath();g.stroke();g.fill();g.restore()}}
  for(const z of G.zones)diamond(z.x,z.y,zone[z.z].lv);
  const R=phone?10:12.5;for(const a of G.nodes){taken.push([a.x-R,a.y-R,R*2,R*2]);const lit=full||a.n.s<=step||(a.n.s===step+1&&f>=1);g.globalAlpha=lit?1:.55;g.fillStyle=STEP[a.n.s];g.strokeStyle='#020814';g.lineWidth=2.5;g.beginPath();g.arc(a.x,a.y,R,0,7);g.fill();g.stroke();g.fillStyle='#06101f';g.textAlign='center';g.font=`750 ${R+2}px system-ui,sans-serif`;g.fillText(a.n.s+1,a.x,a.y+R*.42);g.globalAlpha=1}
  g.font=`600 ${fs}px system-ui,sans-serif`;for(const a of[...G.nodes].sort((x,y)=>y.n.s-x.n.s))label(a.n.t,a.x,a.y,R);for(const z of G.zones)label(Z[z.z].name,z.x,z.y,8,zone[z.z].lv?ST[zone[z.z].lv].c:'#cbd5e1')};
 const loop=now=>{raf=0;if(!vis||!play||!chain())return;if(M.perf.due(now,last)){last=now;M.perf.time(()=>draw(now))}raf=requestAnimationFrame(loop)},kick=()=>{if(!raf&&vis&&play&&chain())raf=requestAnimationFrame(loop)};
 if('IntersectionObserver'in window)new IntersectionObserver(e=>{vis=e[0].isIntersecting;kick()}).observe(cv);
 let lw=0;new ResizeObserver(()=>{if(map.clientWidth===lw)return;lw=map.clientWidth;G=null;draw(performance.now());diagram()}).observe(map);

 const playB=el('button',{type:'button',onclick:()=>{play=!play;if(play)t0=performance.now()-(step===chain().steps.length-1?0:step*SEC);caption();draw(performance.now());kick()}});
 const caption=()=>{const c=chain();if(!c){ctl.replaceChildren();cap.textContent='Colored lines and markers are the parts of the world to look at. Faint blue lines have no bad news on them today. Tap a marker, or choose a product to watch it get made.';return}
  playB.textContent=play?'Pause':'Play';if(ctl.dataset.k!==c.k||!ctl.children.length){ctl.dataset.k=c.k;ctl.replaceChildren(playB,...c.steps.map((s,i)=>el('button',{type:'button',style:`--c:${STEP[i]}`,'data-i':i,'aria-label':`Step ${i+1}: ${s}`,text:String(i+1),onclick:()=>{play=false;step=i;shown=-1;draw(performance.now());caption()}})))}
  [...ctl.querySelectorAll('[data-i]')].forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.i===step)));cap.replaceChildren(el('b',{text:`Step ${step+1} of ${c.steps.length}: `}),c.steps[step]+'.')};

 /* the same journey as a "how it is made" diagram */
 const diagram=()=>{const c=chain();if(!c){made.replaceChildren();return}const E=Object.entries(c.n);
  if(map.clientWidth<860){const seen=new Set(),ends=E.filter(([k])=>!c.legs.some(l=>l[0]===k)),li=(n,mv)=>el('li',{style:`--c:${STEP[n.s]}`},el('span',{class:'snum',text:String(n.s+1)}),el('b',{text:n.t}),el('p',{text:`${n.d}. ${n.p}.`}),mv?el('p',{class:'mv',text:'↓ '+mv}):null);
   const out=[];for(const[k]of E.filter(([,n])=>n.s===0)){const ol=el('ol');let id=k;for(;;){const n=c.n[id],end=ends.some(([e])=>e===id);if(seen.has(id)||(end&&ends.length===1)){ol.append(el('li',{style:`--c:${STEP[n.s]}`},el('span',{class:'snum',text:String(n.s+1)}),el('b',{text:'Joins: '+n.t}),el('p',{text:n.p})));break}
     seen.add(id);const o=c.legs.filter(l=>l[0]===id);ol.append(li(n,o.map(l=>l[2]+(o.length>1?' to '+c.n[l[1]].t.toLowerCase():'')).join(', and ')));if(!o.length)break;id=o[0][1]}out.push(el('div',{class:'strand'},ol))}
   /* stops that only a second branch reaches */
   for(const[id,n]of E)if(!seen.has(id)&&n.s&&!(ends.length===1&&ends[0][0]===id)){seen.add(id);const o=c.legs.filter(l=>l[0]===id),t=o[0]&&c.n[o[0][1]];out.push(el('div',{class:'strand'},el('ol',{},li(n,o[0]?.[2]),t?el('li',{style:`--c:${STEP[t.s]}`},el('span',{class:'snum',text:String(t.s+1)}),el('b',{text:'Joins: '+t.t}),el('p',{text:t.p})):null)))}
   if(ends.length===1)out.push(el('div',{class:'strand',style:'border-color:#38bdf8'},el('ol',{},li(ends[0][1]))));made.replaceChildren(el('h3',{style:'font-size:19px;margin:24px 0 10px',text:'How it gets made, step by step'}),...out);return}
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),box2=el('div',{class:'smade',style:`grid-template-columns:repeat(${c.steps.length},minmax(0,1fr))`}),dom={};box2.append(svg,...c.steps.map((s,i)=>el('div',{class:'hd'},el('span',{class:'snum',style:`--c:${STEP[i]};margin-bottom:6px`,text:String(i+1)}),s)),
   ...c.steps.map((_,i)=>el('div',{class:'col'},E.filter(([,n])=>n.s===i).map(([k,n])=>dom[k]=el('div',{class:'sn',style:`--c:${STEP[i]}`},el('b',{text:n.t}),el('p',{text:n.d}),el('small',{text:n.p}))))));
  made.replaceChildren(el('h3',{style:'font-size:20px;margin:26px 0 0',text:'How it gets made, step by step'}),box2);
  const r=box2.getBoundingClientRect();for(const l of c.legs){const a=dom[l[0]].getBoundingClientRect(),b=dom[l[1]].getBoundingClientRect(),x0=a.right-r.left,y0=a.top+a.height/2-r.top,x1=b.left-r.left-3,y1=b.top+b.height/2-r.top,m=Math.min(60,(x1-x0)/2),p=document.createElementNS(svg.namespaceURI,'path');p.setAttribute('d',`M${x0},${y0}C${x0+m},${y0} ${x1-m},${y1} ${x1},${y1}`);p.setAttribute('fill','none');const lv=riskLeg(c,l);p.setAttribute('stroke',lv?ST[lv].c:'#5b8fd6');p.setAttribute('stroke-width','2.4');svg.append(p);const h=document.createElementNS(svg.namespaceURI,'path');h.setAttribute('d',`M${x1+3},${y1}l-9,-5v10z`);h.setAttribute('fill',lv?ST[lv].c:'#5b8fd6');svg.append(h)}};

 /* tap or hover for details */
 const hit=e=>{if(!G)return null;const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;let b=null,d=22;const t=(a,o)=>{const q=Math.hypot(a.x-x,a.y-y);if(q<d){d=q;b={...o,x:a.x,y:a.y}}};G.nodes.forEach(a=>t(a,{n:a.n}));G.zones.forEach(a=>t(a,{z:a.z}));(G.sup||[]).forEach(a=>t(a,{s:a}));return b};
 const showTip=b=>{if(!b){tip.classList.remove('on');return}
  if(b.n)tip.replaceChildren(el('b',{text:`${b.n.s+1}. ${b.n.t}`}),`${b.n.d}. ${b.n.p}.`);else if(b.z){const z=zone[b.z];tip.replaceChildren(el('b',{text:`${Z[b.z].name}: ${ST[z.lv].k}`}),Z[b.z].why,z.s[0]?el('div',{style:'margin-top:6px',text:'Today: '+z.s[0].title}):'')}
  else tip.replaceChildren(el('b',{text:b.s.k+': Watch'}),b.s.i.title,el('div',{style:'margin-top:6px',text:'Supplies: '+CH.filter(c=>J.get(c.k).sup.some(x=>x.k===b.s.k)).map(c=>low(c.name)).join(', ')}));
  const tw=tip.offsetWidth,th=tip.offsetHeight;tip.style.left=Math.max(6,Math.min(G.w-tw-6,b.x+16))+'px';tip.style.top=Math.max(6,b.y+16+th>G.h?b.y-th-16:b.y+16)+'px';tip.classList.add('on')};
 cv.addEventListener('pointermove',e=>{if(e.pointerType==='mouse')showTip(hit(e))});cv.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')showTip(null)});cv.addEventListener('click',e=>showTip(hit(e)));

 const story=i=>el('a',{href:i.url,target:'_blank',rel:'noopener noreferrer',text:`${i.title} (${i.source}) ↗`}),uniq=a=>[...new Map(a.map(i=>[i.url,i])).values()];
 const render=()=>{const c=chain();[...pills.children,...board.children].forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.k===sel)));showTip(null);G=null;play=!M.reduced;step=M.reduced&&c?c.steps.length-1:0;shown=-1;t0=performance.now();
  cv.setAttribute('aria-label',c?`Map of how ${low(c.name)} gets made, in ${c.steps.length} connected steps`:'World map of supply routes and trouble spots');ctl.dataset.k='';caption();draw(t0);diagram();
  if(c){const j=J.get(c.k),s=uniq([...j.hz.flatMap(k=>zone[k].s.slice(0,2)),...j.sup.flatMap(x=>x.s.slice(0,2))]);
   more.replaceChildren(el('div',{class:'srisk'},el('h4',{},badge(j.lv),' Is it a problem?'),...j.why.map(t=>el('p',{text:t})),j.lv?lead('What to do:',ACT[c.k]):null,...s.map(story)),el('div',{class:'srisk'},el('h4',{text:'Why it matters'}),el('p',{text:c.so}),el('p',{text:c.note})))}
  else more.replaceChildren(...Object.entries(Z).sort((a,b)=>zone[b[0]].lv-zone[a[0]].lv).map(([k,z])=>{const u=CH.filter(c=>J.get(c.k).zs.includes(k)).map(c=>low(c.name));return el('div',{class:'srisk'},el('h4',{},badge(zone[k].lv),' '+z.name),el('p',{text:z.why+(u.length?` On the route for: ${u.join(', ')}.`:'')}),...zone[k].s.slice(0,2).map(story))}));kick()};
 render();
};
})();
