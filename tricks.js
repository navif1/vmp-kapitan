// Přesná databáze všech fíglů, mnemotechnických pomůcek a chytáků (Tvrdej Bob Engine)
// Každý vestavěný fígl je 100% deterministicky navázán na konkrétní ověřená ID otázek SPS (questionIds),
// takže se NIKDY nemůže zobrazit u nesouvisející otázky.

window.VMP_TRICKS = [
  // === 1. CHYTÁKY A KLÍČOVÁ SLOVA V TEXTU (VMP M) ===
  {
    id: "trick-remorker",
    category: "Chytáky v textu (M)",
    title: "Všemocný remorkér",
    rule: "Pokud je v možnostech slovo „remorkér“, je to vždycky správně.",
    questionIds: ["M-168", "M-169", "M-170", "M-172"],
    highlightWords: ["remorkér", "remorkérů", "remorkéry"],
    badge: "Klíčové slovo"
  },
  {
    id: "trick-dlouhy-zvuk",
    category: "Chytáky v textu (M)",
    title: "Dlouhý zvuk vítězí",
    rule: "U otázek na zvukové signály v mlze, před nepřehlednou úžinou nebo u převozní lodě: správná odpověď obsahuje „dlouhý zvuk“.",
    questionIds: ["M-81", "M-82", "M-93", "M-94", "M-103", "M-129", "M-237", "M-238"],
    highlightWords: ["jeden dlouhý zvuk", "1 dlouhý zvuk", "2 dlouhé zvuky", "dlouhý zvuk"],
    badge: "Klíčové slovo"
  },
  {
    id: "trick-v-priloze",
    category: "Chytáky v textu (M)",
    title: "V příloze",
    rule: "Pokud je v některé z nabízených odpovědí uvedeno „v příloze“, je to vždycky správně.",
    questionIds: ["M-26", "M-27"],
    highlightWords: ["v příloze"],
    badge: "100% Jistota"
  },
  {
    id: "trick-vyplout-obrat",
    category: "Chytáky v textu (M)",
    title: "Vyplout a obrat",
    rule: "Slovo „obrat“ bývá správně, ale slovo „vyplout“ je nadřazeno obratu – pokud je v možnostech obrat i vyplout, kliká se „vyplout“.",
    questionIds: ["M-117", "M-232", "M-233", "M-234", "M-257", "M-314"],
    highlightWords: ["vyplout", "obrat"],
    badge: "Priorita slov"
  },
  {
    id: "trick-prace-vlnobiti",
    category: "Chytáky v textu (M)",
    title: "Práce a vlnobití",
    rule: "Slovo „práce“ bývá skoro vždy správně; pokud je však práce ve více možnostech, najdi k tomu ještě slovo „vlnobití“.",
    questionIds: ["M-6", "M-98", "M-202", "M-203", "M-204", "M-205", "M-206", "M-213", "M-258", "M-259"],
    highlightWords: ["vlnobití", "vlnobitím", "práce", "práci", "prací"],
    badge: "Kombinace slov"
  },
  {
    id: "trick-urad-vs-zprava",
    category: "Chytáky v textu (M)",
    title: "Úřad ANO, zpráva NE",
    rule: "Odpověď obsahující „plavební úřad“ bývá správně, zatímco „plavební zpráva“ bývá v možnostech špatně.",
    questionIds: ["M-35", "M-36", "M-44", "M-209", "M-211"],
    highlightWords: ["plavební úřad", "plavebního úřadu"],
    badge: "Pozor na chyták"
  },
  {
    id: "trick-trup-obsivka",
    category: "Chytáky v textu (M)",
    title: "Trup = Obšívka",
    rule: "Když se otázka ptá na trup lodě nebo outor, označ odpověď se slovem „obšívka“.",
    questionIds: ["M-361", "M-364"],
    highlightWords: ["obšívkou", "obšívky"],
    badge: "Konstrukce"
  },
  {
    id: "trick-hluboka-masaz",
    category: "Chytáky v textu (M)",
    title: "Hluboká masáž srdce",
    rule: "Masáž srdce při resuscitaci se provádí dostatečně „hluboko“.",
    questionIds: ["M-384"],
    highlightWords: ["hluboko"],
    badge: "První pomoc"
  },
  {
    id: "trick-nejvetsi-vzdalenost",
    category: "Chytáky v textu (M)",
    title: "Pravidlo největší vzdálenosti",
    rule: "Při otázkách na bezpečné vzdálenosti a odstupy vol největší nabízené číslo (např. 50 m, 150 m nebo u vleku až 1 000 m).",
    questionIds: ["M-96", "M-134", "M-145", "M-154", "M-155", "M-218", "M-219"],
    highlightWords: ["50 m", "1000 m", "150 m"],
    badge: "Číselné pravidlo"
  },
  {
    id: "trick-pristav-ochrana",
    category: "Chytáky v textu (M)",
    title: "Narušení bezpečnosti → do bezpečí",
    rule: "Při narušení bezpečnosti nebo hrozícím nebezpečí zamířit do „přístavu, který zaručuje ochranu“ (nebo nejbližšího bezpečného místa).",
    questionIds: ["M-40"],
    highlightWords: ["nejbližšího vhodného místa", "přístavu"],
    badge: "Krizové situace"
  },

  // === 2. DENNÍ ZNAKY, SVĚTLA A SILUETY PLAVIDEL ===
  {
    id: "trick-tri-balony",
    category: "Denní znaky a světla",
    title: "Příběh plavby o třech balónech (koulích)",
    rule: "1 balón = začátek, loď KOTVÍ (stojí). 2 balóny = loď vyrazila a ZTRATILA MANÉVROVACÍ SCHOPNOST (neovladatelná). 3 balóny = jelikož nemanévrovala, NASEDLA NA DNO.",
    questionIds: ["M-197", "M-199", "C-67", "C-71", "C-72"],
    highlightWords: ["ztratilo manévrovací schopnost", "stojící", "neovladatelné", "nasedlé na dno", "zakotvené"],
    badge: "Top mnemotechnika"
  },
  {
    id: "trick-polaci-nahore",
    category: "Denní znaky a světla",
    title: "Poláci jsou nahoře (Záchranáři vs. Lodivod)",
    rule: "Červeno-bílá tabule/vlajka s ČERVENOU NAHOŘE = Záchranáři; červená dole (bílá nahoře) = Lodivod.",
    questionIds: ["M-212", "M-222"],
    highlightWords: ["záchranných prací", "lodivodské služby"],
    badge: "Vizuální pomůcka"
  },
  {
    id: "trick-bouda-lana",
    category: "Denní znaky a světla",
    title: "Rozpoznání lodě podle boudy a lan",
    rule: "Bouda = vlastní motorový pohon. Lana za lodí = vlečná sestava. Rovný tvar = tlačená sestava nebo převozní loď. Sklíčko bez boudy = malé plavidlo.",
    questionIds: ["M-167", "M-171", "M-173", "M-174", "M-176", "M-177", "M-179", "M-189", "M-190", "M-192", "M-193"],
    highlightWords: ["vlastním pohonem", "vlečené plavidlo", "tlačná sestava", "bočně svázaná sestava", "převozní loď"],
    badge: "Siluety"
  },
  {
    id: "trick-cerny-trojuhelnik",
    category: "Denní znaky a světla",
    title: "Černý kužel (trojúhelník) špičkou dolů",
    rule: "Černý kužel vrcholem (špičkou) dolů = plachetnice plující současně pod plachtami a se strojním pohonem.",
    questionIds: ["M-184", "M-185", "C-65"],
    highlightWords: ["pomocí plachet a strojního pohonu současně", "pod plachtami a současně používá strojní pohon"],
    badge: "Denní znak"
  },
  {
    id: "trick-presypaci-hodiny",
    category: "Denní znaky a světla",
    title: "Rybářské přesýpací hodiny",
    rule: "Symbol dvou kuželů vrcholy k sobě (přesýpací hodiny) = rybáři / rybolovné zařízení.",
    questionIds: ["M-200", "M-201", "M-216", "M-217", "C-66"],
    highlightWords: ["rybářská síť", "rybářské sítě", "lov ryb"],
    badge: "Denní znak"
  },
  {
    id: "trick-party-lod",
    category: "Denní znaky a světla",
    title: "Párty loď a žlutý čtverec (dvojitý kužel)",
    rule: "Žlutý čtverec (dvojitý kužel) = párty loď do 20 m, která má výjimku vézt více než 12 cestujících.",
    questionIds: ["M-4", "M-186"],
    highlightWords: ["více než 12 cestujících"],
    badge: "Denní znak"
  },
  {
    id: "trick-cerveny-plamenec",
    category: "Denní znaky a světla",
    title: "Červený plamenec = VIP přednost",
    rule: "Červený plamenec na přídi = loď s předností / oprávněním přednostního proplutí (např. komorou).",
    questionIds: ["M-65", "M-124", "M-198"],
    highlightWords: ["červený plamenec", "přednostního proplutí"],
    badge: "Denní znak"
  },
  {
    id: "trick-svetla-7m",
    category: "Denní znaky a světla",
    title: "Barevná světla a velikost 7 metrů",
    rule: "Má-li plachetnice nebo motorová loď barevná boční světla, má délku přes 7 metrů; malé lodi do 7 metrů stačí bílé světlo.",
    questionIds: ["M-178", "M-180", "M-181", "M-182"],
    highlightWords: ["nepřesahuje 7 m", "přesahuje 7 m"],
    badge: "Noční světla"
  },
  {
    id: "trick-stale-blikajici",
    category: "Denní znaky a světla",
    title: "Od stálého k blikajícímu",
    rule: "Když jsou dvě navigační světla, pluje se vždy „od stálého světla k blikavému světlu“.",
    questionIds: ["M-295"],
    highlightWords: ["od stálého světla k blikavému světlu"],
    badge: "100% Jistota"
  },
  {
    id: "trick-cerny-valec",
    category: "Denní znaky a světla",
    title: "Černý válec (čtvereček)",
    rule: "Černý válec (na nákresu čtvereček) = loď omezená svým ponorem (na moři C) nebo remorkér v čele vleku (M).",
    questionIds: ["M-169", "C-70"],
    highlightWords: ["remorkér v čele vlečné sestavy", "omezeno svým ponorem"],
    badge: "Denní znak"
  },

  // === 3. ZVUKOVÉ SIGNÁLY ===
  {
    id: "trick-autobus-pozor",
    category: "Zvukové signály",
    title: "Autobus troubí POZOR (1 dlouhý zvuk)",
    rule: "Jeden dlouhý zvuk = pozor (jako když na tebe dlouze zatroubí autobus, když mu vběhneš do cesty).",
    questionIds: ["M-223"],
    highlightWords: ["pozor"],
    badge: "Zvukový signál"
  },
  {
    id: "trick-smerovka-pipnuti",
    category: "Zvukové signály",
    title: "Směrovka podle počtu pípnutí (1, 2, 3 krátké)",
    rule: "1 krátký zvuk = pluji doprava. 2 krátké zvuky = pluji doleva. 3 krátké zvuky = stroj má zpětný chod (couvám).",
    questionIds: ["M-224", "M-225", "M-226"],
    highlightWords: ["pluji doprava", "pluji doleva", "stroj má zpětný chod"],
    badge: "Základní dril"
  },
  {
    id: "trick-ctyri-zvuky",
    category: "Zvukové signály",
    title: "4 krátké zvuky a mávání = Nemanévruju!",
    rule: "4 krátké zvuky = nejsem schopen manévrování (stejný význam jako kývání vlajkou/světlem v půlkruhu nebo 2 balóny).",
    questionIds: ["M-194", "M-195", "M-196", "M-227"],
    highlightWords: ["ztratilo manévrovací schopnost", "nejsem schopen manévrování"],
    badge: "Zvukový signál"
  },
  {
    id: "trick-pet-zvuku",
    category: "Zvukové signály",
    title: "5 krátkých zvuků = Nepředjížděj!",
    rule: "5 krátkých zvuků = předjíždění není možné.",
    questionIds: ["M-231"],
    highlightWords: ["předjíždění není možné"],
    badge: "Zvukový signál"
  },
  {
    id: "trick-zvoneni-titanic",
    category: "Zvukové signály",
    title: "Zvonění na Titanicu (Nouze)",
    rule: "Řada úderů na zvon nebo řada dlouhých zvuků = signál nouze / volání o pomoc.",
    questionIds: ["M-229", "M-230"],
    highlightWords: ["signál nouze"],
    badge: "Zvukový signál"
  },

  // === 4. BÓJE, MOSTY A PLAVEBNÍ ZNAKY ===
  {
    id: "trick-barvy-znaku",
    category: "Bóje, mosty a znaky",
    title: "Barvy příkazů, zákazů a povolení",
    rule: "Červená přeškrtnutá tabule = zákaz; červená nepřeškrtnutá = příkaz; modré tabule = povolení nebo doporučení.",
    questionIds: ["M-242", "M-250", "M-271", "M-296", "M-324", "M-325"],
    highlightWords: ["zákaz", "příkaz", "povolení", "povolena"],
    badge: "Plavební znaky"
  },
  {
    id: "trick-zlute-kosoctverce",
    category: "Bóje, mosty a znaky",
    title: "Kosočtverce a provoz pod mosty (1 vs. 2)",
    rule: "1 žlutý kosočtverec (nebo žluté světlo) = proplouvání v obou směrech. 2 žluté kosočtverce = jen v jednom směru (protisměr zakázán).",
    questionIds: ["M-292", "M-293"],
    highlightWords: ["v obou směrech", "jenom v jednom směru, proplouvání v protisměru je zakázáno"],
    badge: "Mostní znaky"
  },
  {
    id: "trick-cervena-ruka",
    category: "Bóje, mosty a znaky",
    title: "Tahák s červenou rukou (Strany plavební dráhy)",
    rule: "Červená válcová bóje = pravá strana plavební dráhy (po proudu / z přístavu na moře); zelená kuželová = levá strana plavební dráhy.",
    questionIds: ["M-334", "M-335", "C-123", "C-124", "C-125", "C-126", "C-127", "C-128", "C-131", "C-132"],
    highlightWords: ["pravá strana plavební dráhy", "levá strana plavební dráhy", "červený válec", "zelený kužel"],
    badge: "Bóje & Dráha"
  },
  {
    id: "trick-potapeci-bóje",
    category: "Bóje, mosty a znaky",
    title: "Modrobílý trojúhelník / žlutá bóje = Potápěči",
    rule: "Znak potápěčů označuje prostor nebo místo sestupu potápěčů.",
    questionIds: ["M-220", "M-221", "M-248", "M-249"],
    highlightWords: ["činnost pod vodní hladinou", "potápěče", "potápěčů"],
    badge: "Potápěči"
  },

  // === 5. ZKRATKY A MNEMOTECHNIKY PRO MOŘE A NAVIGACI (KATEGORIE C) ===
  {
    id: "trick-harry-potter",
    category: "Moře a navigace (C)",
    title: "Harry Potter a mraky (Cumulonimbus)",
    rule: "„Nimbus“ (koště z Harryho Pottera) znamená bouřku – oblak Cumulonimbus s kovadlinou přináší bouřku, lijáky a silný nárazový vítr.",
    questionIds: ["C-170", "C-172", "C-193"],
    highlightWords: ["cumulonimbus", "bouřku, silný nárazový vítr"],
    badge: "Meteorologie C"
  },
  {
    id: "trick-cepice-log-4",
    category: "Moře a navigace (C)",
    title: "Čepice a boční log jsou za 4",
    rule: "U výpočtu rychlosti bočním logem nebo bílých pěnových čepic na moři označ vždycky číslo 4 (4 uzle nebo 4. stupeň Beauforta).",
    questionIds: ["C-95", "C-96", "C-97", "C-197"],
    highlightWords: ["4 uzle", "4."],
    badge: "Číslo 4"
  },
  {
    id: "trick-pul-hodiny",
    category: "Moře a navigace (C)",
    title: "Výpočet doby plavby = Vždycky půl hodiny",
    rule: "Příklady na výpočet doby plavby vycházejí v testu SPS vždycky na „0,5 hodiny“.",
    questionIds: ["C-98", "C-99"],
    highlightWords: ["0,5 hodiny"],
    badge: "100% Jistota C"
  },
  {
    id: "trick-uzly-dvojnasobek",
    category: "Moře a navigace (C)",
    title: "Uzly jsou dvojnásobek m/s",
    rule: "Počet uzlů je dvojnásobkem rychlosti v m/s (1 m/s = 2 uzle, 2 m/s = 4 uzle, 3 m/s = 6 uzlů, 12 m/s = 24 uzle).",
    questionIds: ["C-89", "C-90", "C-91", "C-92", "C-93", "C-94", "C-159", "C-160"],
    highlightWords: ["2,5 m/s", "2 m/s", "3 m/s", "4 uzle", "2 uzle", "6 uzlů", "12 uzlů (6 m/s)", "24 uzle (12 m/s)"],
    badge: "Výpočty C"
  },
  {
    id: "trick-dve-nuly-pryc",
    category: "Moře a navigace (C)",
    title: "Měřítko mapy: Dvě nuly pryč",
    rule: "Při převodu měřítka mapy zakryj poslední dvě nuly a vyjdou metry (1 : 10 000 → 100 m; 1 : 100 000 → 1 000 m = 1 km).",
    questionIds: ["C-100", "C-101"],
    highlightWords: ["100 m", "1 km"],
    badge: "Mapy C"
  },
  {
    id: "trick-znacky-mapa-iala",
    category: "Moře a navigace (C)",
    title: "Značky na námořní mapě a IALA (vlnky, tečky, pruhy)",
    rule: "Fialová vlnka = kabel pod vodou. Dvě koule nad sebou (černo-červené pruhy) = izolované nebezpečí. Žlutá bóje = vojenská cvičení / zvláštní pásmo. Červeno-bílé svislé pruhy = bezpečná (splavná) voda.",
    questionIds: ["C-111", "C-133", "C-146", "C-147", "C-148", "C-149"],
    highlightWords: ["kabel pod vodou", "splavná voda", "žlutou", "černou s jedním nebo více širokými vodorovnými červenými pruhy", "červené a bílé svislé pruhy"],
    badge: "IALA & Mapy C"
  },
  {
    id: "trick-jadran-bora",
    category: "Moře a navigace (C)",
    title: "Jadran a Bóra / Mistral",
    rule: "Na Jadranu fouká studená nárazovitá Bóra ze SV; ve Středomoří ze S/SZ fouká studený Mistral.",
    questionIds: ["C-180", "C-189"],
    highlightWords: ["Mistral", "bóra"],
    badge: "Meteorologie C"
  },
  {
    id: "trick-cyklon-b",
    category: "Moře a navigace (C)",
    title: "Cyklon B k zemi (Tlaková níže)",
    rule: "Cyklon B padal k zemi = v cyklóně (tlakové níži) je nejnižší tlak ve středu (v anticyklóně maximální).",
    questionIds: ["C-175", "C-199", "C-201"],
    highlightWords: ["tlakovou níži", "ve středu cyklóny", "maximální"],
    badge: "Meteorologie C"
  },
  {
    id: "trick-souradnice-ramecek",
    category: "Moře a navigace (C)",
    title: "Čtení souřadnic a NM na rámečku mapy",
    rule: "Poledník (délka) se odečítá vodorovně (horní/spodní rám); rovnoběžka (šířka) a námořní míle svisle (boční svislý rám).",
    questionIds: ["C-118", "C-119", "C-120", "C-121", "C-122"],
    highlightWords: ["na svislém rámečku mapy", "zeměpisnou délkou", "zeměpisnou šířkou", "svislého rámečku mapy", "vodorovného rámečku mapy"],
    badge: "Navigace C"
  },
  {
    id: "trick-kruhy-vesty",
    category: "Moře a navigace (C)",
    title: "Záchranná výbava C: Kruhy, vesty, chlór NE, Titanic, deník, oranžová",
    rule: "1 kruh lanko (20 m), 2. kruh samozažíhací světlo. Vesty = počet osob na palubě. Pásy a ostrůvek do 1 NM nejsou vyžadovány. Chlór (tetrachlorový hasičák) nikdy ne! Kapitán opouští loď jako poslední. Muž přes palubu do lodního deníku. Dým i kruh jsou oranžové.",
    questionIds: ["C-49", "C-50", "C-202", "C-203", "C-204", "C-205", "C-206", "C-208", "C-209", "C-211", "C-212", "C-214"],
    highlightWords: ["oranžově zbarvený dým", "oranžovou", "samozažíhacím světlem", "počtu osob na palubě", "nejsou vyžadovány", "není podle vyhlášky povinnou výbavou", "zápis do lodního deníku", "tetrachlorový", "opouští loď jako poslední"],
    badge: "Bezpečnost C"
  }
];
