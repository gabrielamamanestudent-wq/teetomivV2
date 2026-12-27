/* Looks an answer up on Wikipedia when it isn't on our lists. Free, no key, works from any copy of the site.
   An answer counts when a page with that name is described as the kind of thing the question asks for.
   How many people read the page sets the rating. */
(function (root) {
  const E = typeof module !== 'undefined' ? require('./engine.js') : root.TR;
  const brand = 'brand|company|chain|retailer|manufacturer|subsidiary|corporation|conglomerate|business|firm';
  const food = 'food|dish|cuisine|snack|condiment|sauce|dessert|bread|meat|cheese|soup|stew|sandwich|pastry|cake|confection';
  /* prompt id: what the page's description or categories must say.  "a & b" needs both. Closed lists (states, teams, countries) are complete already, so they aren't here. */
  const KIND = Object.fromEntries(String.raw`
dog: dog breed|breeds? of dog|dogs? breeds?|type of dog|dog crossbreed
animal: species|genus|mammal|bird|reptile|amphibian|breed of|family of|subspecies|primate|rodent|marsupial
fruit: fruit|berry|berries|citrus|drupe
vegetable: vegetable|edible plant|legume|root crop|leaf vegetables|edible fung|mushroom|squash|cabbage
pasta: pasta|noodle
cheese: cheeses?
sauce: sauce|condiment|dip|spread|dressing|relish|chutney
spice: spice|herb|seasoning|culinary plant
seafood: fish|crustacean|mollusc|mollusk|seafood|shellfish|shrimp|crab|squid|clam
dessert: dessert|cake|pastry|pastries|confection|pudding|sweets?|cookie|biscuit|pie
sandwich: sandwich
breakfast: breakfast|pancake|bread|egg dish|porridge|pastry|sausage
coffee: coffee|tea|espresso|milk-based drink|chocolate drink
instrument: instrument|idiophone|chordophone|aerophone|membranophone|drums?
language: language|dialect
martial: martial art|combat sport|wrestling|fighting style|boxing
exercise: exercise|weight training|calisthenic|bodyweight|strength training
singer: singer|rapper|songwriter|vocalist|musician
band: band|music group|musical group|boy group|girl group|duo|rock group|supergroup|orchestra
actor: actor|actress
nflplayer: american football (player|quarterback|running|wide|tight|line|corner|safety|defensive|offensive|kicker|punter|full)|players of american football
baseballplayer: baseball (player|pitcher|catcher|infielder|outfielder)|baseball (first|second|third|shortstop)
tennis: tennis player
f1: formula one|formula 1|racing driver & formula one|formula 1
nbaplayer: basketball (player|small|power|point|shooting|center)
soccerplayer: footballer|soccer player|association football (player|forward|defender|midfielder|goalkeeper)
hockeyplayer: ice hockey (player|goaltender|defen|centre|center|forward|winger|left|right)
athlete: athlete|swimmer|gymnast|sprinter|runner|boxer|golfer|cyclist|skier|snowboarder|skater|wrestler|tennis player|racing driver|racer|surfer|diver|jumper|weightlifter|fighter|martial artist|baseball player|american football|bodybuilder|climber|rower|fencer|judoka
superhero: superhero|marvel comics|dc comics & character|superhero|fictional
villain: villain|antagonist|fictional character|supervillain
cartoon: cartoon character|animated character|fictional character|cartoon
richchar: fictional & character
movie: film & business|wall street|bank|finance|financial|stock|money|fraud|economic|trading|corporate|heist
tvshow: television (series|show|sitcom|program|drama)|tv (series|show)|sitcom|web series|anime|reality (show|competition)|game show|soap opera|streaming series
videogame: video game
disney: film & disney|pixar
stadium: stadium|arena|ballpark|sports venue|velodrome
soccer: football club|soccer club|soccer team|football team
league: league|championship|tournament|cup|competition & sport|football|soccer|hockey|basketball|baseball|rugby|cricket|golf|tennis|racing|volleyball|handball|esports|motorsport|athletics|boxing
island: island|archipelago|atoll|isle
nature: mountain|river|lake|ocean|desert|volcano|sea|peak|waterfall|mountain range
landmark: landmark|monument|tower|temple|palace|castle|museum|bridge|statue|cathedral|church|mosque|square|national park|world heritage|building|skyscraper|archaeological|fortress|tourist attraction|attraction
cancity: (city|town|village|municipality|borough|hamlet|community|census) & canada|quebec|ontario|british columbia|alberta|manitoba|saskatchewan|nova scotia|new brunswick|newfoundland|prince edward island|yukon|nunavut|northwest territories
hostcity: city & host cities of the|olympic
capital: capital (and|city|of)|capitals in
crypto: cryptocurrency|cryptocurrencies|crypto token|blockchain|stablecoin
currency: currency of|currencies of|official currency
index: stock (market )?ind(ex|ices)|market index
exchange: stock exchange|securities exchange|commodity exchange|futures exchange
centralbank: central bank
economist: economist
investor: investor|fund manager|financier|venture capitalist|hedge fund
billionaire: billionaire
ceo: chief executive|ceo|co-founder|founder|businessman|businesswoman|businessperson|entrepreneur|industrialist|business executive|business magnate
fraud: fraud|scandal|ponzi|embezzle|insider trading|white-collar|scam|convicted
crash: financial crisis|stock market crash|economic bubble|bubble|banking crisis|recession|economic crisis|panic
airline: airline
hotel: hotel
car: (car|automobile|automotive|vehicle|automaker|sports car) & ${brand}|marque|manufacturers|automaker
fastfood: fast[- ]food|fast[- ]casual|quick[- ]service
restaurant: restaurant
cafe: (coffee|cafe|coffeehouse|teahouse|bubble tea) & ${brand}|coffeehouses
pizza: pizza & ${brand}|restaurant|franchise
grocery: supermarket|grocery|hypermarket|discount store|convenience store|warehouse club
clothes: (clothing|fashion|apparel|jeans|sportswear|lingerie|outerwear) & ${brand}|label|house|line|store
sneaker: (shoe|footwear|sneaker|boot|athletic|sportswear|sandal) & ${brand}
luxury: (luxury|fashion house|haute couture|designer|jewel|watch|leather goods) & ${brand}|house|label|designer|watchmaker|maker
jewel: (watch|jewel) & ${brand}|watchmaker|jeweler|jeweller|house|maker
makeup: (cosmetics|perfume|skincare|skin care|beauty|makeup|fragrance|personal care) & ${brand}|house|line
furniture: (furniture|home goods|home improvement|homeware|mattress|home furnishing|department store|houseware) & ${brand}|store
gym: (fitness|gym|health club|exercise) & ${brand}|club|clubs|franchise
toy: toy|doll|board game|card game|tabletop game|puzzle|action figure|plush
candy: candy|chocolate bar|confectionery|chocolate|gum|sweets|lollipop
chips: potato chip|crisps|snack|corn chip|tortilla chip|pretzel|popcorn
cereal: cereal
soda: soft drink|soda|carbonated|energy drink|cola
icecream: (ice cream|gelato|frozen yogurt|frozen dessert|popsicle|custard) & ${brand}|parlor|franchise|shop|product|bar|novelty
beer: beer|brewery|breweries|wine|winery|vodka|whisky|whiskey|rum|gin|tequila|liqueur|liquor|champagne|cognac|distillery|cider|spirit|alcoholic
cleaning: (clean|detergent|household|bleach|dish|laundry|fabric softener|air freshener|paper towel|vacuum|soap|disinfectant) & ${brand}|product
appliance: (electronics|appliance|audio|camera|computer|headphone|television|vacuum) & ${brand}
phone: (phone|smartphone|mobile|telecommunications) & ${brand}|series|smartphones
techco: (technology|software|internet|semiconductor|computer|electronics|cloud|cybersecurity|artificial intelligence|social media|online|hardware) & ${brand}|startup
chip: (semiconductor|integrated circuit|microprocessor|chip) & ${brand}
gameco: video game (company|developer|publisher|console|studio)|game console|handheld|video game development
streaming: streaming|video on demand|music service|over-the-top
social: social (media|network)|messaging|instant messenger|microblogging|dating app
delivery: (delivery|ridesharing|ride-hailing|ride-sharing|travel|taxi|courier|carsharing|vacation rental|scooter) & ${brand}|app|website|service|agency
payapp: payment|digital wallet|money transfer|mobile wallet|financial technology|fintech
broker: brokerage|stock trading|broker|trading platform|online trading|discount broker
usbank: bank & united states|american|u\.s\.|based in|california|texas|new york|ohio|florida
canbank: bank|credit union|banks & canada|canadian|quebec|ontario|toronto|montreal
insurer: insurance|insurer|reinsur
oil: (oil|gas|petroleum|energy|filling station|gasoline) & ${brand}|station|stations|producer|refiner
acct: accounting|accountancy|consulting|professional services|audit
fund: hedge fund|private equity|asset manage|investment (firm|company|management|manager)|venture capital
media: (newspaper|magazine|television|channel|website|news|podcast|journal|radio) & business|financ|econom|market|invest|stock
retail: (retail|store|chain|supermarket|department) & defunct|bankrupt|former|closed|liquidat
proglang: programming language|scripting language|query language|markup language
aitool: chatbot|language model|artificial intelligence|generative|ai model|text-to-image|machine learning
website: website|web site|search engine|online|social network|internet forum|web portal|web series site
charity: charity|charitable|nonprofit|non-profit|non-governmental|ngo|humanitarian|philanthropic|foundation
microsoft: microsoft
google: google
amazon: amazon & service|subsidiar|company|product|platform|device|series|store|web services
apple: apple (inc|computer)|by apple|macos|ios
olympic: olympic|sport & sport|event|race|discipline
equipment: sports? equipment|sporting goods|ball|racket|racquet|protective gear|hockey equipment|footwear
pokemon: pok[eé]mon (species|character|creature)|generation [ivx]+ pok[eé]mon|pok[eé]mon
gadget: device|electronic|gadget|machine|computer|appliance|tool|instrument
metal: metal|chemical element|alloy
soft: crop|grain|cereal|fruit|seed|agricultural|plant|livestock|commodity & food|crop|agricultur|edible|fiber|oil|meat|cattle|feed
slang: slang & money
bond: bond|debt security & financ|debt|bond|securit
order: order & stock|trading|market|exchange
indicator: technical analysis|technical indicator
candle: candlestick
ratio: (ratio|metric|measure|earnings|margin|return) & financ|account|valuation|stock|invest
tax: tax(es|ation)?|levy|duty|tariff
loan: loan|mortgage|debt|credit
instype: insurance
abbrev: financ|business|account|econom|trading|company|market
bizschool: economic|business|financ|management|marketing|account
trading: stock|trading|financ|market|invest
finjob: (occupation|profession|job|officer|manager|accountant|analyst|banker) & financ|bank|account|invest|insur
position: position & sport|football|hockey|baseball|basketball|soccer|rugby|cricket|lacrosse|volleyball|netball
acquired: ${brand}|platform|service & acqui|former|subsidiar|defunct|owned
tsx: listed on the toronto stock exchange|toronto stock exchange
sp500: s&p 500|companies in the s&p`.trim().split('\n').map(l => { const i = l.indexOf(': '); return [l.slice(0, i), l.slice(i + 2)]; }));
  /* "f1: x & y|z" reads as (x) and (y or z). */
  const tests = {};
  const fits = (id, text) => (tests[id] = tests[id] || KIND[id].split(' & ').map(r => new RegExp(`\\b(?:${r})`, 'i'))).every(r => r.test(text));
  const can = p => p.id in KIND;

  /* The search leans toward the right kind of page: "boxer" for the dog question looks for "boxer dog breed". */
  const HINT = { cancity: 'Canada', capital: 'capital city', animal: 'animal', breakfast: 'breakfast', bizschool: 'economics', grocery: 'supermarket', apple: 'Apple', sp500: 'company', tsx: 'Canadian company', trading: 'stock market',
    fraud: 'fraud', investor: 'investor', billionaire: 'billionaire', ratio: 'financial ratio', indicator: 'technical analysis', candle: 'candlestick pattern', soft: 'crop', oil: 'oil company', seafood: 'fish', amazon: 'Amazon', gadget: 'device',
    movie: 'film', slang: 'money slang', position: 'sport position', olympic: 'Olympic sport', hostcity: 'Olympics host city', finjob: 'finance occupation', gym: 'fitness', techco: 'technology company' };
  const plainKind = p => HINT[p.id] || p.q.replace(/^Name (someone |something )?/, '').replace(/,.*$/, '').replace(/^(an?|any|type of|brand of|piece of) /, '').replace(/^(an?|type of|brand of|piece of) /, '').replace(/ or [\w-]+/g, '').replace(/ (people|you|that|who|from) .*$/, '');
  const url = (p, said) => 'https://en.wikipedia.org/w/api.php?' + new URLSearchParams({
    action: 'query', format: 'json', formatversion: 2, origin: '*', generator: 'search', gsrsearch: said + ' ' + plainKind(p), gsrlimit: 6, gsrprop: 'redirecttitle',
    gsrenablerewrites: 1, prop: 'description|pageviews|categories', pvipdays: 20, cllimit: 'max', clshow: '!hidden' });
  /* Same question asked by exact name, which follows Wikipedia's own list of other names and misspellings. */
  const direct = said => 'https://en.wikipedia.org/w/api.php?' + new URLSearchParams({
    action: 'query', format: 'json', formatversion: 2, origin: '*', redirects: 1, titles: [said, said.replace(/\b\w/g, c => c.toUpperCase())].filter((t, i, a) => a.indexOf(t) === i).join('|'),
    prop: 'description|pageviews|categories', pvipdays: 20, cllimit: 'max', clshow: '!hidden' });

  const bare = t => t.replace(/\s*\([^)]*\)$/, '').replace(/,.*$/, '');
  function same(title, said, p) {
    const t = E.norm(bare(title)), s = E.norm(said); if (!t || !s) return false;
    /* "Abkhaz language" is what someone typing "abkhaz" means. */
    const asked = E.norm(p.q).split(' '), short = t.split(' ').filter(w => !asked.includes(w)).join(' '); if (short && short !== t && short === s) return true;
    return !!E.match({ id: 'look:' + t, q: '', t: { b: bare(title).replace(/[;=|]/g, ' ') } }, said) || t.split(' ').length > 1 && s.length > 4 && t.split(' ').pop() === s;
  }
  const VIEWS = 20;
  function read(p, said, data, byName) {
    const q = data && data.query; if (!q || !q.pages) return null;
    const renamed = new Map([...(q.redirects || []), ...(q.normalized || [])].map(r => [r.to, r.from]));
    for (const page of [...q.pages].sort((a, b) => (a.index || 0) - (b.index || 0))) {
      if (page.missing || !page.title || /^(list|lists|index|outline|history) of /i.test(page.title) || /disambiguation/i.test(page.description || '')) continue;
      const about = [page.description || '', ...(page.categories || []).map(c => c.title.replace(/^Category:/, ''))].join(' . ');
      if (!byName && !same(page.title, said, p) || !fits(p.id, about)) continue;
      const views = Object.values(page.pageviews || {}).reduce((a, b) => a + (b || 0), 0) / VIEWS;
      /* Anything really common is on our list, so a lookup never pays less than a small cap. */
      return { ok: true, name: bare(page.title), tier: views > 1500 ? 's' : views > 150 ? 'v' : 'u' };
    }
    return null;
  }
  async function lookup(p, said, get) {
    if (!can(p)) return null;
    /* "Too busy" comes back looking like a normal reply. That's no verdict, not a no. */
    const load = async (u, byName) => { const d = await get(u); if (!d || d.error) throw new Error('busy'); return read(p, said, d, byName); };
    /* The exact name first. Most real answers stop there, which keeps requests down when a whole class shares one connection. */
    let failed = null, r = null;
    for (const [u, byName] of [[direct(said), true], [url(p, said), false]]) try { r = await load(u, byName); if (r) return r; } catch (e) { if (failed) throw e; failed = e; }
    return failed ? null : { ok: false };
  }
  const api = { lookup, can, read, fits, url, direct, KIND };
  if (typeof module !== 'undefined') module.exports = api; else root.TRLookup = api;
})(this);
