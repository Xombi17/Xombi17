<!-- Drawn by scripts/build.py. Edit the words here, and projects or links in scripts/content.py.
     Keep the next line in one piece: GitHub breaks a linked picture that spans lines.
     Phone sources say "scheme:dark" with no space on purpose. With a space, GitHub shows
     the phone image on desktops whose owner has forced dark mode in their settings. -->

<a href="https://www.varadjoshi.dev"><picture><source media="(max-width: 700px) and (prefers-color-scheme:dark)" srcset="assets/skyline-dark-small.svg"><source media="(max-width: 700px)" srcset="assets/skyline-light-small.svg"><source media="(prefers-color-scheme: dark)" srcset="assets/skyline-dark.svg"><img src="assets/skyline-light.svg" alt="Varad Joshi. I build multi-agent AI and the apps around it. Behind the station sign is a Mumbai skyline where each tower is one week of my commits."></picture></a>

<a href="https://xombi17.github.io/Xombi17/"><picture><source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme:dark)" srcset="assets/station-night-still.webp"><source media="(prefers-reduced-motion: reduce)" srcset="assets/station-day-still.webp"><source media="(prefers-color-scheme: dark)" srcset="assets/station-night.webp"><img align="right" width="400" src="assets/station-day.webp" alt="A 3D cube cut out of a Mumbai station: a local train crosses a stone viaduct over the sea, past a yellow Varad Joshi sign, while a duck fishes from the jetty. Opens the version you can drag around."></picture></a>

<a href="https://www.varadjoshi.dev"><img src="assets/sign-portfolio.svg" alt="Portfolio"></a>
<a href="https://www.varadjoshi.dev/Varad_Joshi_Resume.pdf"><img src="assets/sign-resume.svg" alt="Resume"></a>
<a href="https://www.linkedin.com/in/varad-amit-joshi"><img src="assets/sign-linkedin.svg" alt="LinkedIn"></a>
<a href="https://www.varadjoshi.dev/#contact"><img src="assets/sign-contact.svg" alt="Contact"></a>
<a href="https://instagram.com/varad_joshi17"><img src="assets/sign-instagram.svg" alt="Instagram"></a>

I'm a third-year Computer Engineering student in Mumbai (CGPA 8.7, graduating 2028) and Management Lead at Google Developer Groups on my campus. I like building things people can actually use: a model or a few agents doing the thinking, FastAPI behind them, and a Next.js front end on top.

**I'm looking for internships** in AI/ML, backend and full-stack. [Get in touch](https://www.varadjoshi.dev/#contact).

The 3D station is a real scene. [Drag it around](https://xombi17.github.io/Xombi17/), tap the water, or switch to night.

<br clear="right">

## Projects

Tap a ticket to open the live demo. The stripe on top shows which lines of my stack it runs on.

<a href="https://soi-eth.vercel.app"><img src="assets/ticket-soi.svg" alt="Soi. Pay Thai shop QR codes straight from your own crypto wallet. 8 seconds from paid to settled, on testnet. Prize winner in the PayFi and RWA track, ETHChiangmai 2026."></a>
<a href="https://wellsync-ai.vercel.app"><img src="assets/ticket-wellsync.svg" alt="WellSync AI. Four agents negotiate your day and any of them can veto the plan. Under 1.5 seconds to agree. 4th nationally at Innov-AI, IIT Hyderabad."></a>
<a href="https://fintel-ai.vercel.app"><img src="assets/ticket-fintel.svg" alt="FinTel AI. Stock research from SEC filings and live market data, with 15+ specialised agents. Finalist, Mumbai Hacks 2025."></a>
<a href="https://mosaic-lemon-nu.vercel.app"><img src="assets/ticket-ulpin.svg" alt="3D ULPIN. Turns a flat floor plan into a 3D building on a real map. Wall IoU of 0.57, up from a 0.39 baseline."></a>
<a href="https://beluga-sable-seven.vercel.app"><img src="assets/ticket-beluga.svg" alt="Beluga. Spots wrecks, pipelines and lost fishing gear in sonar. Tested on 6,820 held-out images."></a>
<a href="https://vyaparflow-frontend.vercel.app"><img src="assets/ticket-vyaparflow.svg" alt="VyaparFlow. Shopkeepers update stock by talking, in Hindi or Hinglish. Android and web."></a>

<details>
<summary><b>How each one works, with code where it's public</b></summary>

- **Soi.** Scan the PromptPay QR a Thai shop already has and pay from your own wallet. The money waits in a contract, so you can take back a stalled payment yourself, and a Kleros court rules when a prepaid booking goes wrong. Three of us built it in two days at ETHChiangmai 2026. It runs on test money, and the baht payout is simulated. [Code](https://github.com/Xombi17/Soi) · [Case study](https://www.varadjoshi.dev/projects/soi) · [Demo video](https://youtu.be/baAMjOs7_Ls)
- **WellSync AI.** A manager agent decides who speaks first based on your state, then the fitness, nutrition and sleep agents bargain over one daily plan. Async FastAPI streaming over SSE, in Docker on Hugging Face Spaces. [Code](https://github.com/Xombi17/Team-Hackys-Innov-AI-tion) · [Case study](https://www.varadjoshi.dev/projects/wellsync-ai)
- **FinTel AI.** Retrieval over SEC 10-K filings and live market APIs, with Sharpe, Sortino and Monte Carlo modules. You can also query it from Telegram or over MCP.
- **3D ULPIN.** YOLO11-seg fine-tuned on 1,200 CubiCasa5K floor plans finds the walls. FastAPI turns them into a georeferenced 3D model with a land-parcel ID, shown with MapLibre and three.js.
- **Beluga.** YOLOv8s over side-scan sonar, 10 hazard classes, 0.648 precision and 0.584 mAP50. It scores its own uncertainty, and a Next.js dashboard ranks what a person should check first. [Case study](https://www.varadjoshi.dev/projects/beluga)
- **VyaparFlow.** Say what came in, check the draft, confirm. Stock doesn't change until you do. Built for HackOdisha 6.0. [Code](https://github.com/Xombi17/vyaparflow)

More stops: [Vaxi Babu](https://github.com/Xombi17/Vaxi-Babu), a voice-first vaccination tracker in 7+ Indian languages ([demo](https://well-sync-nine.vercel.app)). [Bidstand](https://github.com/Xombi17/11Auction), a live auction where the server owns the clock ([demo](https://11-auction-web.vercel.app)). [VigilantVision](https://github.com/Xombi17/VigilantVision), retail theft detection on live video at 30+ FPS. [repovideo](https://github.com/Xombi17/repo-video), a CLI that turns a codebase into a narrated demo video.

</details>

## Tech stack

<picture>
  <source media="(max-width: 700px) and (prefers-color-scheme:dark)" srcset="assets/map-dark-small.svg">
  <source media="(max-width: 700px)" srcset="assets/map-light-small.svg">
  <source media="(prefers-color-scheme: dark)" srcset="assets/map-dark.svg">
  <img src="assets/map-light.svg" alt="My stack as a rail map with four lines: AI and ML, backend, frontend, and data and cloud. Projects sit where the lines meet.">
</picture>

**AI and ML:** Python, scikit-learn, OpenCV, YOLOv8 and YOLO11, ByteTrack, LangGraph, CrewAI, RAG, vector search, Gemini, MCP<br>
**Backend:** FastAPI, Django, Node.js, Express, REST, WebSockets<br>
**Frontend:** TypeScript, JavaScript, React, Next.js, Tailwind CSS, three.js, Flutter<br>
**Data and cloud:** PostgreSQL, Prisma, MongoDB, Redis, Supabase, Firebase, Docker, AWS (EC2, S3), Vercel

## What I'm working on

<picture>
  <source media="(max-width: 700px)" srcset="assets/departures-small.svg">
  <img src="assets/departures.svg" alt="An LED departure board listing my latest pushes, with contribution counts scrolling underneath. Updated daily.">
</picture>

<!-- upstream:start -->
Latest pull request merged into someone else's project: [fix(ai): align prompt activity counts with 90-day commits](https://github.com/Priyanshu-byte-coder/devtrack/pull/4957) in **devtrack** (471 stars).
<!-- upstream:end -->

## Play against my agents

Connect Four, everyone against three agents. One attacks, one defends, and a manager reads ahead and can veto them both. It's the idea behind WellSync, shrunk to a board. Pick a column, press the green **Create** button on the page that opens, then refresh this page in about a minute.

<!-- game:start -->
<a href="https://github.com/Xombi17/Xombi17/issues/new?title=c4%7C1&amp;body=Press%20the%20green%20button%20to%20make%20this%20move.%20A%20bot%20plays%20it%2C%20replies%20here%20and%20closes%20the%20issue%20in%20under%20a%20minute."><picture><source media="(max-width: 700px)" srcset="assets/game/1-1-s.svg"><img src="assets/game/1-1.svg" alt="Drop in column 1"></picture></a><a href="https://github.com/Xombi17/Xombi17/issues/new?title=c4%7C2&amp;body=Press%20the%20green%20button%20to%20make%20this%20move.%20A%20bot%20plays%20it%2C%20replies%20here%20and%20closes%20the%20issue%20in%20under%20a%20minute."><picture><source media="(max-width: 700px)" srcset="assets/game/1-2-s.svg"><img src="assets/game/1-2.svg" alt="Drop in column 2"></picture></a><a href="https://github.com/Xombi17/Xombi17/issues/new?title=c4%7C3&amp;body=Press%20the%20green%20button%20to%20make%20this%20move.%20A%20bot%20plays%20it%2C%20replies%20here%20and%20closes%20the%20issue%20in%20under%20a%20minute."><picture><source media="(max-width: 700px)" srcset="assets/game/1-3-s.svg"><img src="assets/game/1-3.svg" alt="Drop in column 3"></picture></a><a href="https://github.com/Xombi17/Xombi17/issues/new?title=c4%7C4&amp;body=Press%20the%20green%20button%20to%20make%20this%20move.%20A%20bot%20plays%20it%2C%20replies%20here%20and%20closes%20the%20issue%20in%20under%20a%20minute."><picture><source media="(max-width: 700px)" srcset="assets/game/1-4-s.svg"><img src="assets/game/1-4.svg" alt="Drop in column 4"></picture></a><a href="https://github.com/Xombi17/Xombi17/issues/new?title=c4%7C5&amp;body=Press%20the%20green%20button%20to%20make%20this%20move.%20A%20bot%20plays%20it%2C%20replies%20here%20and%20closes%20the%20issue%20in%20under%20a%20minute."><picture><source media="(max-width: 700px)" srcset="assets/game/1-5-s.svg"><img src="assets/game/1-5.svg" alt="Drop in column 5"></picture></a><a href="https://github.com/Xombi17/Xombi17/issues/new?title=c4%7C6&amp;body=Press%20the%20green%20button%20to%20make%20this%20move.%20A%20bot%20plays%20it%2C%20replies%20here%20and%20closes%20the%20issue%20in%20under%20a%20minute."><picture><source media="(max-width: 700px)" srcset="assets/game/1-6-s.svg"><img src="assets/game/1-6.svg" alt="Drop in column 6"></picture></a><a href="https://github.com/Xombi17/Xombi17/issues/new?title=c4%7C7&amp;body=Press%20the%20green%20button%20to%20make%20this%20move.%20A%20bot%20plays%20it%2C%20replies%20here%20and%20closes%20the%20issue%20in%20under%20a%20minute."><picture><source media="(max-width: 700px)" srcset="assets/game/1-7-s.svg"><img src="assets/game/1-7.svg" alt="Drop in column 7"></picture></a>
<picture><source media="(max-width: 700px)" srcset="assets/game/1-talk-s.svg"><img src="assets/game/1-talk.svg" alt="Attack wanted 4, defence wanted 3, the manager played 4. Sided with attack."></picture>
<!-- game:end -->

## Experience

**Frontend Developer Intern, Modula** · Feb to Apr 2026, remote<br>
Built the interface and interactive docs for an ML model version-control platform, including DAG views for browsing checkpoints. Helped raise onboarding completion by 30%.

**Management Lead, Google Developer Groups on Campus, Fr. CRCE** · 2025 to now<br>
Run operations and outreach for the Bit N Build hackathon, which drew 1,000+ teams, three times its previous best. Also built event and registration sites that stayed under 750 ms at peak, and the tool that messaged 4,000+ registrants.

**Awards:** Prize winner, PayFi & RWA track, at ETHChiangmai 2026 in Thailand · 4th nationally at Innov-AI, IIT Hyderabad · Finalist at Mumbai Hacks 2025 · Finalist at GenAI Hackathon 2025<br>
**Certificates:** [AI/ML, IIT Mandi](https://verify.masaischool.com/certificate/M3c2txRjMe) · [Google Cloud Engineering](https://www.credly.com/badges/1c8c5a4a-d7ab-43de-9d39-b06f91a4016f) · [AWS Academy Cloud Architecting](https://www.credly.com/badges/82b816d1-0231-4c53-8022-2fc8a4d6b50d)

<sub>The 3D station is a [Three.js scene](scene), rendered to a loop. The rest is drawn by [a few Python scripts](scripts) in this repo and refreshed every night. Switch GitHub between light and dark to change the time of day.</sub>
