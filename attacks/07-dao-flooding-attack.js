/* ==========================================================================
   attacks/07-dao-flooding-attack.js
   Dedicated Standalone Presentation for Attack 7 (dao-attack.html):
     - DAO Flooding (Routing Table Overload / DAO Insider) Attack
     - Fix: Per-Child DAO Quotas, Rate-Limiting, Prefix Ownership & Non-Storing Mode
   ========================================================================== */
(function () {
  'use strict';

  function setupHealthyStoringBaseline(sim) {
    sim.initTopology('attacks');
    sim.showIrrigationPipe = true;

    const root = sim.getNode('Root');
    root.ramLoad = 0.16;
    root.customBadge = 'Routes: 6/64';

    const r1 = sim.getNode('R1');
    r1.ramLoad = 0.1;
    r1.customBadge = 'SRAM 2/32';

    const r2 = sim.getNode('R2');
    r2.ramLoad = 0.12;
    r2.customBadge = 'SRAM 3/32';

    const m = sim.getNode('M');
    m.prefParent = 'R2';
    m.customBadge = 'Insider (Keys ✓)';
    m.badgeState = 'warn';
  }

  function runDaoOverloadLoop(sim, centerRatio, zoom, panX, panY) {
    sim.initTopology('attacks');
    sim.showIrrigationPipe = true;
    sim.waterActive = false;
    sim.setCameraTargets({ centerRatio, zoom, panX, panY, yaw: 0.58, rank: 0 });

    const m = sim.getNode('M');
    m.prefParent = 'R2';
    m.linkStyle = 'hijack';
    m.customBadge = 'DAO Flood x50!';
    m.badgeState = 'attack';

    const r2 = sim.getNode('R2');
    r2.ramLoad = 1.0;
    r2.customBadge = 'SRAM 32/32 FULL!';
    r2.badgeState = 'attack';

    const r1 = sim.getNode('R1');
    r1.ramLoad = 0.1;
    r1.customBadge = 'SRAM 2/32';

    const root = sim.getNode('Root');
    root.ramLoad = 0.88;
    root.customBadge = 'DAO Storm!';
    root.badgeState = 'warn';

    const v1 = sim.getNode('V1');
    v1.customBadge = 'Route Evicted!';
    v1.badgeState = 'warn';

    const sNew = sim.getNode('SNew');
    sNew.customBadge = 'DAO Rejected!';
    sNew.badgeState = 'warn';

    let seq = 18;
    const fireOverloadCycle = () => {
      // 1. M floods bogus upward DAOs -> R2 -> Root
      sim.emitRipple('M', '#F43F5E');
      [0, 140, 280].forEach((delay, idx) => {
        const fakeNum = seq + idx;
        sim.spawnPacket('M', 'R2', 'FAKE', `Fake DAO #${fakeNum}`, delay, () => {
          sim.spawnPacket('R2', 'Root', 'FAKE', 'Fwd DAO Flood', 45);
        });
      });
      seq = seq >= 46 ? 18 : seq + 3;

      // 2. Root sends downward Open Valve CMD -> dropped at overloaded R2!
      sim.later(() => {
        sim.spawnPacket('Root', 'R2', 'CMD', 'Open Valve CMD', 0, () => {
          sim.emitRipple('R2', '#F43F5E');
          sim.spawnPacket('R2', 'V1', 'DROP', 'No Route (RAM Full) ✗', 50);
        });
      }, 680);
    };

    fireOverloadCycle();
    sim.every(fireOverloadCycle, 2450);
  }

  function runDaoQuotaDefense(sim, centerRatio, zoom, panX, panY) {
    sim.initTopology('attacks');
    sim.showIrrigationPipe = true;
    sim.setCameraTargets({ centerRatio, zoom, panX, panY, yaw: 0.59, rank: 0 });

    const r1 = sim.getNode('R1');
    r1.ramLoad = 0.1;
    r1.customBadge = 'SRAM 2/32 ✓';

    const r2 = sim.getNode('R2');
    r2.ramLoad = 0.34;
    r2.customBadge = 'Quota ≤ 2/Child';

    const root = sim.getNode('Root');
    root.ramLoad = 0.14;
    root.customBadge = 'Clean Table ✓';

    const m = sim.getNode('M');
    m.customBadge = 'Spamming DAOs';
    m.badgeState = 'attack';

    // 1. M tries to spam bogus prefixes -> R2 enforces Per-Child Quota & quarantines M!
    sim.later(() => {
      [0, 110].forEach((d, idx) => {
        sim.spawnPacket('M', 'R2', 'FAKE', `Fake DAO #${idx + 3}`, d, () => {
          if (idx === 1) {
            sim.spawnPacket('R2', 'M', 'CHECK', 'Quota Exceeded ✗', 50, () => {
              m.quarantined = true;
              m.prefParent = null;
              m.customBadge = 'Quarantined ✗';
              sim.emitRipple('M', '#34D399');

              r2.ramLoad = 0.12;
              r2.customBadge = 'SRAM 3/32 ✓';
              r2.badgeState = 'ok';
            });
          }
        });
      });

      // 2. Legitimate Valve DAO succeeds + Downward Open Valve CMD activates irrigation!
      sim.later(() => {
        sim.spawnPacket('V1', 'R2', 'DAO', 'Valve DAO ✓', 0, () => {
          sim.spawnPacket('R2', 'V1', 'DAO-ACK', 'DAO-ACK ✓', 45);
          sim.spawnPacket('Root', 'R2', 'CMD', 'Open Valve CMD', 120, () => {
            sim.spawnPacket('R2', 'V1', 'CMD', 'Open Valve ✓', 40, () => {
              sim.waterActive = true;
              sim.getNode('V1').customBadge = 'Irrigating ✓';
              sim.getNode('SNew').customBadge = 'Route Stored ✓';
              sim.emitRipple('V1', '#22D3EE');
            });
          });
        });
      }, 680);
    }, 180);
  }

  window.RPLRegistry.register({
    topology: 'attacks',

    steps: [
      /* ================= ACT I: PURE 2.5D DAO FLOODING & DEFENSE ================= */
      {
        act: 1,
        scenario: 1,
        action: 'dao01_healthyStoringBaseline',
        showKey: true,
        caption: 'Attack 7 — Healthy <strong>Storing Mode (MOP = 2)</strong>: <strong>Solar Relay B</strong> holds <code>3/32</code> downward routes in SRAM; valve actuation works.',
        nextLabel: 'Launch DAO Insider Flood'
      },
      {
        act: 1,
        scenario: 1,
        action: 'dao02_insiderDaoBarrage',
        showKey: true,
        caption: '<strong>DAO Flooding (DAO Insider) Attack:</strong> Captured insider <strong>M</strong> blasts rapid-fire forged upward <code>DAO</code> prefixes into <strong>Relay B</strong>!',
        nextLabel: 'Watch SRAM Table Overload'
      },
      {
        act: 1,
        scenario: 1,
        action: 'dao03_routingTableOverload',
        showKey: true,
        banner: {
          kind: 'attack',
          tag: 'Routing Table Overload & Downward DoS',
          title: 'SRAM 32/32 Full — Legitimate Downward Routes Evicted!',
          text: 'Relay B’s tiny SRAM fills to 100% with M’s bogus prefixes and forwards the flood upward—evicting Smart Drip Valve so Root’s Open Valve commands fail!'
        },
        caption: '<strong>Impact:</strong> <strong>Relay B</strong> hits <code>32/32 FULL!</code>, evicting <strong>Smart Drip Valve</strong>’s route and dropping downward commands!',
        nextLabel: 'Apply DAO Quota & Rate-Limit Fix'
      },
      {
        act: 1,
        scenario: 1,
        action: 'dao04_daoDefense25D',
        showKey: true,
        banner: {
          kind: 'defense',
          tag: 'Attack 7 Solution',
          title: 'Solution: Per-Child DAO Quotas, Rate-Limiting & Prefix Check',
          text: 'Relay B caps each child at ≤ 2 DAO prefixes, throttles update bursts, quarantines insider M, and restores downward irrigation actuation!'
        },
        caption: '<strong>Solution Applied:</strong> <strong>Per-Child DAO Quotas &amp; Rate-Limiting</strong> block <strong>M</strong>’s overflow, free SRAM (<code>3/32</code>), and restore valve flow!',
        nextLabel: 'Open Explanation Slides'
      },

      /* ================= ACT II: SPLIT-STAGE SLIDES + LIVE 2.5D ================= */
      {
        act: 2,
        scenario: 1,
        action: 'slide05_daoAttackHow',
        showKey: true,
        caption: 'Attack 7 Explained: Why a single captured insider can paralyze Storing-Mode downward routing.',
        nextLabel: 'Table Overload Impact Slide',
        slide: {
          pillClass: 'pill-attack',
          pillText: 'Attack Scenario 7 · Storing-Mode Insider',
          title: 'DAO Flooding (DAO Insider) Attack',
          quote: '“I already hold valid network keys—watch me advertise 50 fake downward prefixes upward until my parent’s 8 KB SRAM overflows!”',
          quoteColor: '#F43F5E',
          points: [
            {
              title: '1. Targeting Storing Mode (MOP = 2)',
              body: 'To reach actuators downward, Storing-Mode routers keep stateful <strong>Downward Routing Tables</strong> inside scarce microcontroller SRAM (often <code>16–32</code> entries max).'
            },
            {
              title: '2. Authenticated Insider Advantage',
              body: 'Because captured node <strong>M</strong> holds valid link/RPL keys, standard <code>AES-128-CCM</code> encryption cannot stop it from sending forged <code>DAO (Code 0x02)</code> floods.'
            },
            {
              title: '3. Upward Propagation Cascade',
              body: 'Every forged <code>DAO</code> or bumped <code>Path Sequence</code> forces parent relays to parse, store, and forward updates all the way to the <strong>Border Router</strong>.'
            }
          ]
        }
      },
      {
        act: 2,
        scenario: 1,
        action: 'slide06_daoAttackImpact',
        showKey: true,
        caption: 'Consequences: SRAM exhaustion, downward actuation failure, and upper-terrace battery drain.',
        nextLabel: 'Fix: DAO Quotas & Non-Storing',
        slide: {
          pillClass: 'pill-attack',
          pillText: 'SRAM Exhaustion & Energy Hole',
          title: 'Routing Table Overload Impact',
          lead: 'Flooding upward DAOs strikes the exact bottleneck of low-power IoT routers—memory and upper-tier energy:',
          points: [
            {
              title: '1. Legitimate Route Eviction & Actuation DoS',
              body: 'Bogus prefixes fill <code>Relay B</code>’s table (<code>32/32 Full</code>), evicting real nodes like <strong>Smart Drip Valve</strong> so downward commands are dropped.'
            },
            {
              title: '2. Rejection of New Joining Nodes',
              body: 'Honest sensors sending valid <code>DAO</code>s receive negative <code>DAO-ACK (Rejected)</code> replies because parent memory is saturated.'
            },
            {
              title: '3. Upper-Tier Relay Battery Depletion',
              body: 'Hop-1 routers near the Root forward every flooded <code>DAO</code>, creating an <strong>energy hole</strong> that can partition the entire vineyard.'
            }
          ]
        }
      },
      {
        act: 2,
        scenario: 1,
        action: 'slide07_daoSolutionSlide',
        showKey: true,
        caption: 'Attack 7 Mitigation: <strong>Per-Child DAO Quotas, DAO Rate-Limiting (SEC-DAO) &amp; Non-Storing Mode</strong>.',
        nextLabel: 'Final Security Recap',
        slide: {
          pillClass: 'pill-dao',
          pillText: 'Attack 7 Fix · Memory & Rate Isolation',
          title: 'Fix: DAO Quotas, Rate-Limiting & MOP=1',
          quote: '“Isolate routing table memory per child and verify prefix ownership—or move downward state off field relays entirely.”',
          quoteColor: '#34D399',
          points: [
            {
              title: '1. Per-Child DAO Quotas & Rate-Limiting (SEC-DAO)',
              body: 'Parents cap table entries per child (e.g., <code>&le; 2 prefixes</code>) and rate-limit <code>DAO</code> sequence updates—dropping insider floods at the first hop.'
            },
            {
              title: '2. Prefix Ownership Check & Anomaly IDS',
              body: 'Parents verify that advertised <code>DAO</code> target addresses match the child’s registered IPv6 interface/neighbor state, quarantining abusive insiders.'
            },
            {
              title: '3. Non-Storing Mode (MOP = 1) Source Routing',
              body: 'Stores the full graph solely at the unconstrained <strong>Border Router</strong> using IPv6 Source-Routing headers—leaving zero relay SRAM tables to overflow!'
            }
          ],
          daoQuotaBar: true
        }
      }
    ],

    actions: {
      dao01_healthyStoringBaseline(sim) {
        setupHealthyStoringBaseline(sim);
        sim.setCameraTargets({ centerRatio: 0.5, zoom: 1.0, panX: 0, panY: 2, yaw: 0.58, rank: 0 });

        sim.spawnPacket('V1', 'R2', 'DAO', 'DAO (Valve)', 120, () => {
          sim.spawnPacket('R2', 'Root', 'DAO', 'DAO (Valve)', 50, () => {
            sim.spawnPacket('Root', 'R2', 'CMD', 'Open Valve CMD', 160, () => {
              sim.spawnPacket('R2', 'V1', 'CMD', 'Open Valve ✓', 45, () => {
                sim.waterActive = true;
                sim.getNode('V1').customBadge = 'Irrigating ✓';
              });
            });
          });
        });
      },

      dao02_insiderDaoBarrage(sim) {
        setupHealthyStoringBaseline(sim);
        sim.setCameraTargets({ centerRatio: 0.5, zoom: 1.01, panX: 0, panY: 4, yaw: 0.58, rank: 0 });

        const m = sim.getNode('M');
        m.linkStyle = 'hijack';
        m.customBadge = 'Insider DAO Flood!';
        m.badgeState = 'attack';

        const r2 = sim.getNode('R2');
        let fill = 0.22;

        const burst = () => {
          sim.emitRipple('M', '#F43F5E');
          [0, 120, 240, 360].forEach((d, idx) => {
            sim.spawnPacket('M', 'R2', 'FAKE', `Fake DAO #${idx + 1}`, d, () => {
              fill = Math.min(1.0, fill + 0.18);
              r2.ramLoad = fill;
              const used = Math.min(32, Math.round(fill * 32));
              r2.customBadge = `SRAM ${used}/32!`;
              r2.badgeState = fill >= 0.85 ? 'attack' : 'warn';
              sim.spawnPacket('R2', 'Root', 'FAKE', 'Fwd Fake DAO', 40);
            });
          });
        };

        burst();
        sim.every(burst, 1950);
      },

      dao03_routingTableOverload(sim) {
        runDaoOverloadLoop(sim, 0.54, 0.99, 10, 6);
      },

      dao04_daoDefense25D(sim) {
        runDaoQuotaDefense(sim, 0.54, 0.99, 10, 6);
      },

      slide05_daoAttackHow(sim) {
        runDaoOverloadLoop(sim, 0.275, 0.72, 16, 4);
      },

      slide06_daoAttackImpact(sim) {
        runDaoOverloadLoop(sim, 0.275, 0.72, 16, 4);
      },

      slide07_daoSolutionSlide(sim) {
        runDaoQuotaDefense(sim, 0.275, 0.72, 16, 4);
      }
    }
  });
})();
