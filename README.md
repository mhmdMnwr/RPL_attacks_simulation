# RPL (RFC 6550) — Interactive 2.5D Presentation & Security Attacks Suite

An interactive, **`Enter`-driven 2.5D isometric web presentation** explaining **RPL (IPv6 Routing Protocol for Low-Power and Lossy Networks, RFC 6550)**—from initial DODAG formation, control messages (`DIS`, `DIO`, `DAO`, `DAO-ACK`), Objective Functions (`OF0` / `MRHOF`), Trickle Timers, and Local/Global Repairs to **all 7 major RPL routing attacks and cryptographic/topological mitigations**.

---

## Live Simulation Screenshots

### Part 1 — Normal RPL Protocol (`web_site_presentation/index.html`)

**Pure 2.5D Smart Vineyard DODAG, New Node Discovery & Downward Actuation:**
![2.5D RPL DODAG Generation and Irrigation Actuation](screenshots/01-dodag-irrigation.png)

**2.5D Rank Elevation Pillars & Objective Functions (`OF0` vs. `MRHOF`):**
![2.5D Rank Elevation Pillars and Objective Functions](screenshots/02-rank-elevation-pillars.png)

---

### Part 2 — Attacks 1 & 2: Rank Manipulation, Sinkhole & Blackhole (`web_site_presentation/attacks.html`)

**Decreased/Increased Rank Escalation into a 100% Packet-Drop Blackhole Singularity** *(Fix: Parent-Child Consistency Checks, Watchdog, End-to-End ACKs & Trust Multi-Path)*:
![RPL Rank and Blackhole Singularity Attack](screenshots/03-rank-blackhole-attacks.png)

---

### Part 3 — Attacks 3 & 4: DODAG Version Number & DIS Flooding (`web_site_presentation/version-attack.html`)

**DODAG Version Spoofing Mitigated via One-Way Hash Chains (`VeRA`) + DIS Flooding Cooldown:**
![DODAG Version Number Attack and VeRA One-Way Hash Chain Verification](screenshots/04-version-vera-dis-flood.png)

---

### Part 4 — Attacks 5 & 6: Wormhole & Sybil Attacks (`web_site_presentation/wormhole-sybil.html`)

**Wormhole Out-of-Band Portal Tunnel (`W2 ⇄ W1`) Bypassing Multi-Hop Relays** *(Fix: Temporal RTT & Geographical Packet Leashes)*:
![Wormhole Out-of-Band Tunnel Attack in 2.5D](screenshots/05-wormhole-tunnel.png)

**Sybil Attack — One Physical Radio (`M`) Projecting Multiple Holographic Identities** *(Fix: Hardware Crypto Certificates & RSSI Spatial Fingerprinting)*:
![Sybil Attack Phantom Clones and DAO Poisoning in 2.5D](screenshots/06-sybil-clones.png)

---

### Part 5 — Attack 7: DAO Flooding (`DAO Insider`) & Academic Bibliography (`web_site_presentation/dao-attack.html`)

**Storing-Mode (`MOP = 2`) SRAM Routing Table Overload (`32/32 FULL!`) & Route Eviction** *(Fix: Per-Child DAO Quotas, `SEC-DAO` Rate-Limiting & Non-Storing `MOP = 1`)*:
![DAO Flooding Routing Table Overload and SRAM Meter](screenshots/07-dao-flooding-overload.png)

**Full-Stage Academic Resources & Scientific Literature Slide:**
![RPL Security Attacks Academic Resources Slide](screenshots/08-academic-resources.png)

---

## Presentation Architecture & File Structure

Every protocol section and attack scenario is isolated in its own modular file on top of a zero-dependency HTML5 Canvas 2.5D isometric engine (`file://` and `http://` compatible):

```text
project/
├── README.md
├── RPL Protocol Study Summary.pdf
├── The 7 Critical RPL Security Attacks.pdf
├── screenshots/                             # Real high-DPI captures from the live 2.5D simulation
└── web_site_presentation/
    ├── index.html                           # Part 1: Normal RPL Protocol (17 steps)
    ├── attacks.html                         # Part 2: Attacks 1 & 2 — Rank, Sinkhole & Blackhole (13 steps)
    ├── version-attack.html                  # Part 3: Attacks 3 & 4 — Version Number & DIS Flooding (13 steps)
    ├── wormhole-sybil.html                  # Part 4: Attacks 5 & 6 — Wormhole & Sybil Attacks (12 steps)
    ├── dao-attack.html                      # Part 5: Attack 7 — DAO Flooding / Insider + Resources (8 steps)
    ├── css/
    │   └── styles.css                       # Full-viewport dark studio stage, glass HUD & slide transitions
    ├── js/
    │   └── core/
    │       ├── engine25d.js                 # Shared 2.5D isometric vineyard renderer & choreography engine
    │       └── deck-controller.js           # Shared keyboard (Enter / Space / Arrows / R / H) controller
    ├── presentation/
    │   ├── 01-dodag-creation.js             # Node placement + DIO/DAO DODAG construction
    │   ├── 02-new-node-join.js              # New sensor discovery (DIS -> DIO -> DAO) & valve irrigation
    │   ├── 03-control-messages.js           # RPL overview + DIS, DIO, DAO & DAO-ACK slides
    │   ├── 04-rank-and-trickle.js           # 2.5D Rank Elevation Pillars, OF0/MRHOF & Trickle Timer
    │   └── 05-repairs.js                    # Local Repair & Global Repair
    └── attacks/
        ├── 01-rank-attacks.js               # Decreased & Increased Rank + Parent-Child Consistency Checks
        ├── 02-sinkhole-blackhole.js         # Sinkhole & Blackhole + Watchdog / E2E ACK / Multi-Path Trust
        ├── 03-version-number-attack.js      # DODAG Version Number Attack + One-Way Hash Chains (VeRA)
        ├── 04-dis-flooding-attack.js        # DIS Flooding Attack + DIS Rate-Limiting & Trickle Cooldown
        ├── 05-wormhole-attack.js            # Wormhole Attack + Temporal/Geographical Packet Leashes & RTT
        ├── 06-sybil-attack.js               # Sybil Attack + Hardware Crypto IDs & RSSI Fingerprinting
        ├── 07-dao-flooding-attack.js        # DAO Flooding (DAO Insider) + Per-Child Quotas & MOP=1
        └── 08-resources.js                  # Academic Resources & Literature Showcase
```

---

## Presenter Controls

| Input | Action |
| :--- | :--- |
| **`Enter` / `Space` / `→`** | Trigger the next 2.5D message animation or slide (and transition across decks at the end of each part) |
| **`←` / `Backspace`** | Return to the previous step |
| **`R`** | Replay the current step’s live 2.5D animation |
| **`H`** | Hide or show the right-hand slide panel while smoothly re-centering the 2.5D viewport |
| **Mouse Drag** | Orbit the 2.5D isometric camera horizontally |
| **Bottom Timeline / Top Pills** | Jump directly to any step, attack scenario, or deck |

---

## Attack & Mitigation Summary Matrix

| # | Attack Scenario | RPL Mechanism Exploited | Implemented Mitigation |
| :--- | :--- | :--- | :--- |
| **1** | **Decreased & Increased Rank** | Unverified `Rank` advertisements in `DIO` beacons (Sinkhole precursor & routing loops) | **Parent-Child Consistency Checks (`TRAIL`)** |
| **2** | **Sinkhole & Blackhole** | Optimal parent attraction followed by silent data forwarding drops (`0% PDR`) | **Promiscuous Watchdog, End-to-End ACKs & Trust Disjoint Multi-Path** |
| **3** | **DODAG Version Number** | Unauthenticated increments of Root-only `DODAGVersionNumber` forcing global rebuilds | **One-Way Hash Chains (`VeRA`: `H(h1) == h0`)** |
| **4** | **DIS Flooding** | Rapid multicast `DIS` probes pinning neighbor Trickle timers to `Imin` | **DIS Rate-Limiting, Adaptive Trickle Cooldown & Secure `DIS`** |
| **5** | **Wormhole** | Colluding endpoints (`W2 ⇄ W1`) tunneling unmodified Root `DIO`s out-of-band | **Packet Leashes (Temporal RTT Bounding & Geographical Leashes)** |
| **6** | **Sybil** | One physical radio spoofing multiple MAC / IPv6 neighbor & `DAO` identities | **Hardware Crypto IDs (`TPM/PUF`, 1 chip = 1 ID) & RSSI Spatial Check** |
| **7** | **DAO Flooding (`DAO Insider`)** | Authenticated insider spamming upward `DAO`s to overflow Storing-Mode (`MOP=2`) SRAM | **Per-Child `DAO` Quotas (`SEC-DAO`), Rate-Limiting & Non-Storing `MOP=1`** |

---

## Academic References

1. **Rank Attack (Decreased / Increased)** — Le et al. (2013), *"The Impact of Rank Attack on Network Topology of Routing Protocol for Low-Power and Lossy Networks"*, IEEE Sensors Journal ([IEEE Xplore](https://doi.org/10.1109/JSEN.2013.2266399)) · Defense: Perrey et al., *TRAIL* ([arXiv:1312.0984](https://arxiv.org/abs/1312.0984)).
2. **Blackhole & Selective Forwarding (Grayhole) Attack** — Jiang & Liu (2022), *"Secure IoT Routing: Selective Forwarding Attacks and Trust-based Defenses in RPL Network"* ([arXiv:2201.06937 PDF](https://arxiv.org/pdf/2201.06937)) · Baseline: Chugh, Lasebae, & Loo (2012), *"Case Study of a Black Hole Attack on 6LoWPAN-RPL"*, SECURWARE.
3. **DODAG Version Number Attack** — Mayzaud et al. (2014), *"A Study of RPL DODAG Version Attacks"*, IFIP/Springer AIMS ([INRIA HAL PDF](https://inria.hal.science/hal-01090993/document)).
4. **DIS Flooding Attack** — Verma & Ranga (2019), *"Addressing Flooding Attacks in IPv6-based Low Power and Lossy Networks"*, IEEE TENCON ([TechRxiv PDF](https://doi.org/10.36227/techrxiv.10741406)).
5. **Wormhole Attack** — Pongle & Chavan (2015), *"Real Time Intrusion and Wormhole Attack Detection in Internet of Things"*, IJCA ([Direct PDF / DOI](https://doi.org/10.5120/21565-4589)).
6. **Sybil Attack** — Murali & Jamalipour (2020), *"A Lightweight Intrusion Detection for Sybil Attack Under Mobile RPL in the Internet of Things"*, IEEE Internet of Things Journal ([IEEE Xplore](https://doi.org/10.1109/JIOT.2019.2948149)).
7. **DAO Flooding (Routing Table Overload / DAO Insider) Attack** — Verma, Verma, & Pandey (2022/2023), *"Addressing DAO Insider Attacks in IPv6-Based Low-Power and Lossy Networks"* ([arXiv:2303.00260](https://arxiv.org/abs/2303.00260)) · Builds on Ghaleb et al., *"Addressing the DAO Insider Attack in RPL's Internet of Things Networks"*, [IEEE Communications Letters](https://doi.org/10.1109/LCOMM.2018.2878151).

---

## Running Locally

Open `web_site_presentation/index.html` directly in any modern browser, or serve the folder over HTTP:

```bash
python3 -m http.server 8000 --directory web_site_presentation
```

Then open `http://localhost:8000` and press **`Enter`** to step through the presentation.
