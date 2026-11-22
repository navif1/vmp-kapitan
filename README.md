# ⚓ VMP Kapitán (+ Tvrdej Bob Engine & FSRS křivka učení)

Kompletní webová aplikace pro přípravu na zkoušky **Vůdce malého plavidla (VMP)** u Státní plavební správy (SPS).

## ✨ Hlavní funkce
- **Kompletních 792 oficiálních testových otázek SPS** rozdělených do 3 kategorií a 15 oficiálních okruhů:
  - **Kategorie M** (407 otázek – Plavební provoz, Noční a denní signalizace, Řízení plavby, Zvukové signály, Konstrukce plavidel, První pomoc)
  - **Kategorie S** (170 otázek – Plachetnice, takeláž, teorie plavby a stabilita, manévry)
  - **Kategorie C** (215 otázek – Příbřežní plavba na moři, COLREG, navigace, IALA, meteorologie, záchrana)
- **237 oficiálních obrázků a schémat SPS**
- **💡 Tvrdej Bob Engine (38 fíglů a mnemotechnických pomůcek)** – deterministicky spárovaných s konkrétními ID otázek SPS.
- **🧠 Individuální křivka učení (FSRS / Spaced Repetition)** – měří reakční čas, prodlužuje intervaly opakování (`1d → 3d → 7d → 16d`) a prioritizuje chybové otázky.
- **📖 Čtecí režim otázek se správnými odpovědmi + 3 checkboxy (`🟢 Lehká`, `🟠 Obtížná`, `🤯 WTF`)** – okamžité přizpůsobení křivky učení a speciální dril na `Obtížné + WTF` otázky.
- **⏱️ Simulace ostré zkoušky SPS nanečisto** – přesné počty otázek a časové limity podle SPS (M: 35 otázek / 30 min, S: 14 otázek / 10 min, C: 28 otázek / 25 min), náhodné míchání odpovědí A/B/C (Fisher-Yates) a zcela vypnuté nápovědy během testu.

## 🚀 Spuštění
Aplikace nevyžaduje žádný build ani backend:
1. Otevři přímo soubor `index.html` v prohlížeči, nebo
2. Spusť lokální server přes PowerShell:
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\server.ps1
   ```
   a otevři `http://localhost:8085/`.
