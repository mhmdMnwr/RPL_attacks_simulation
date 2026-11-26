/* ==========================================================================
   attacks/03-version-number-attack.js
   Dedicated Standalone Presentation for Attack 3 (version-attack.html):
     - DODAG Version Number Attack (Fake v2 / v3 Global Repair Floods)
     - Fix: One-Way Hash Chains (VeRA)
   ========================================================================== */
(function () {
  'use strict';

  function setCalmVersionV1(sim) {
    sim.initTopology('attacks');
    for (const n of sim.nodes) {
      if (n.id === 'Root') {
        n.customBadge = 'v1 · Root (256)';
        n.badgeState = 'ok';
      } else if (n.id === 'M') {
        n.customBadge = 'v1 · Captured';
        n.badgeState = 'attack';
      } else {
        n.customBadge = 'v1 · Sleep 64s';
        n.badgeState = 'ok';
      }
    }
  }

  function triggerVersionRebuildStorm(sim, centerRatio, zoom, panX, panY) {
    sim.initTopology('attacks');
    sim.setCameraTargets({ centerRatio, zoom, panX, panY, yaw: 0.58, rank: 0 });

    const m = sim.getNode('M');
    let fakeVer = 2;

    const runStormWave = () => {
      const vStr = `Fake v${fakeVer}!`;
      m.customBadge = vStr;
      m.badgeState = 'attack';
      sim.emitRipple('M', '#F43F5E');

      // M blasts forged version DIOs to neighbors
      ['R1', 'R2', 'S1', 'S2', 'SNew', 'V1'].forEach((id, idx) => {
        const target = sim.getNode(id);
        // Temporarily destabilize links & reset Trickle timers to Imin!
        if (idx % 2 === 0) {
          target.linkStyle = 'hijack';
          target.linkGrow = 0.25;
        }
        sim.spawnPacket('M', id, 'FAKE', `DIO (v${fakeVer}!)`, idx * 90, () => {
          target.customBadge = `v${fakeVer} · Reset Imin!`;
          target.badgeState = 'warn';
          target.linkGrow = 0.05;
          sim.emitRipple(id, '#38BDF8');

          // Forced redundant control flood across the mesh!
          if (target.prefParent) {
            sim.spawnPacket(id, target.prefParent, 'DIO', 'Rebuild Flood', 70);
          }
        });
      });

      fakeVer = fakeVer >= 4 ? 2 : fakeVer + 1;
    };

    runStormWave();
    sim.every(runStormWave, 2350);
  }

  function runVeRAVerificationDemo(sim, centerRatio, zoom, panX, panY) {
    sim.initTopology('attacks');
    sim.setCameraTargets({ centerRatio, zoom, panX, panY, yaw: 0.59, rank: 0 });

    // 1. All nodes hold pre-distributed public hash anchor h0 = H(h1) for v1
    for (const n of sim.nodes) {
      if (n.id === 'Root') {
        n.customBadge = 'v1 · Secret h1';
      } else if (n.id === 'M') {
        n.customBadge = 'Forges v2 (bad_h)';
        n.badgeState = 'attack';
      } else {
        n.customBadge = 'v1 · Anchor h0';
      }
    }

    // 2. Malicious Node M tries to spoof v2 without knowing h1 -> REJECTED!
    sim.later(() => {
      sim.emitRipple('M', '#F43F5E');
      ['R2', 'S2', 'SNew'].forEach((id, i) => {
        sim.spawnPacket('M', id, 'FAKE', 'v2 + fake_h', i * 90, () => {
          const nb = sim.getNode(id);
          nb.customBadge = 'H(x) ≠ h0 ✗';
          sim.spawnPacket(id, 'M', 'CHECK', 'Invalid Hash ✗', 60, () => {
            const m = sim.getNode('M');
            m.quarantined = true;
            m.prefParent = null;
            m.customBadge = 'Blocked (No h1)';
          });
        });
      });

      // 3. Root legitimately bumps v1 -> v2 by revealing pre-image h1 where H(h1) == h0!
      sim.later(() => {
        const root = sim.getNode('Root');
        root.customBadge = 'v2 · Reveals h1';
        sim.emitRipple('Root', '#34D399');

        ['R1', 'R2'].forEach((rid, idx) => {
          sim.spawnPacket('Root', rid, 'CHECK', 'DIO (v2, h1)', idx * 120, () => {
            const rNode = sim.getNode(rid);
            rNode.customBadge = 'v2 · H(h1)=h0 ✓';
            rNode.badgeState = 'ok';
            sim.emitRipple(rid, '#34D399');

            ['S1', 'S2', 'SNew', 'V1'].forEach((cid) => {
              const cNode = sim.getNode(cid);
              if (cNode.prefParent === rid) {
                sim.spawnPacket(rid, cid, 'CHECK', 'DIO (v2, h1)', 70, () => {
                  cNode.customBadge = 'v2 · Verified ✓';
                  cNode.badgeState = 'ok';
                });
              }
            });
          });
        });
      }, 1050);
    }, 240);
  }

  window.RPLRegistry.register({
    topology: 'attacks',

    steps: [
      /* ================= ACT I: PURE 2.5D VERSION ATTACK & VeRA FIX ================= */
      {
        act: 1,
        scenario: 1,
        action: 'ver01_calmBaselineV1',
        showKey: true,
        caption: 'Attack 3 — Vineyard DODAG running calmly on <code>Version v1</code>; sensors sleep on 64s Trickle timers.',
        nextLabel: 'Spoof Fake Version v2'
      },
      {
        act: 1,
        scenario: 1,
        action: 'ver02_mSpoofsVersion',
        showKey: true,
        caption: '<strong>DODAG Version Number Attack:</strong> Captured <strong>Malicious Node (M)</strong> illegally broadcasts <code>Fake DIO (v2!)</code>.',
        nextLabel: 'Watch Global Rebuild Storm'
      },
      {
        act: 1,
        scenario: 1,
        action: 'ver03_globalRebuildStorm',
        showKey: true,
        banner: {
          kind: 'attack',
          tag: 'Network-Wide Exhaustion',
          title: 'Forced Unnecessary Global Repairs (v2 -> v3 -> v4)',
          text: 'Every node believes the Root ordered a Global Repair—resetting Trickle timers to Imin, tearing down links, flooding DIO/DAO traffic, and draining batteries!'
        },
        caption: '<strong>Impact:</strong> Spoofing <code>v2 &rarr; v3 &rarr; v4</code> forces non-stop Global Repairs, control floods, and rapid battery drain!',
        nextLabel: 'Deploy VeRA Hash Chain'
      },
      {
        act: 1,
        scenario: 1,
        action: 'ver04_veraInitHashChain',
        showKey: true,
        banner: {
          kind: 'defense',
          tag: 'Pre-Deployment Setup · VeRA',
          title: 'One-Way Hash Chain Initialized at Root',
          text: 'The Border Router generates secret chain h3 -> h2 -> h1 -> h0 where h0 = H(h1). Every sensor stores public anchor h0 for Version v1.'
        },
        caption: '<strong>VeRA Setup:</strong> <strong>Border Router (Root)</strong> pre-computes a secret one-way hash chain and distributes public anchor <code>h0</code>.',
        nextLabel: 'Test M Forgery vs. Root v2'
      },
      {
        act: 1,
        scenario: 1,
        action: 'ver05_veraBlocksMAllowsRoot',
        showKey: true,
        caption: '<strong>Fix Proven:</strong> <strong>M</strong> cannot reverse <code>H(&middot;)</code> so its fake <code>v2</code> is dropped—while <strong>Root</strong>’s <code>DIO (v2, h1)</code> passes <code>H(h1) == h0</code>!',
        nextLabel: 'Open Explanation Slides'
      },

      /* ================= ACT II: SPLIT-STAGE SLIDES + LIVE 2.5D ================= */
      {
        act: 2,
        scenario: 1,
        action: 'slide06_versionAttackHow',
        showKey: true,
        caption: 'DODAG Version Number Attack: How a captured node abuses Global Repair.',
        nextLabel: 'Network Impact Slide',
        slide: {
          pillClass: 'pill-attack',
          pillText: 'Attack Scenario 3 · Global Repair Abuse',
          title: 'DODAG Version Number Attack',
          quote: '“I just bumped DODAGVersionNumber from v1 to v2—everybody tear down your routes and rebuild right now!”',
          quoteColor: '#F43F5E',
          points: [
            {
              title: 'Root-Only Privilege Violated',
              body: 'In RFC 6550, only the <strong>DODAG Root</strong> is supposed to increment <code>DODAGVersionNumber</code>—yet standard unauthenticated nodes blindly accept any higher version.'
            },
            {
              title: 'Weaponized Global Repair',
              body: 'A captured internal node <strong>M</strong> broadcasts forged <code>DIO</code>s with incremented versions (<code>v2, v3, v4...</code>), forcing the entire vineyard mesh to rebuild from scratch.'
            }
          ]
        }
      },
      {
        act: 2,
        scenario: 1,
        action: 'slide07_versionAttackImpact',
        showKey: true,
        caption: 'Consequences: Trickle timer destruction, control storms, loops, and battery exhaustion.',
        nextLabel: 'Fix: One-Way Hash Chains (VeRA)',
        slide: {
          pillClass: 'pill-attack',
          pillText: 'Denial of Service & Energy Depletion',
          title: 'Why Version Spoofing Is Devastating',
          lead: 'Unlike localized attacks, a single spoofed version byte propagates across every hop of the DODAG:',
          points: [
            {
              title: '1. Global Trickle Timer Reset (Imin Storm)',
              body: 'Every router resets its Trickle interval from deep sleep (<code>64s</code>) down to <code>Imin (0.5s)</code>, flooding the airwaves with redundant <code>DIO</code> and <code>DAO</code> packets.'
            },
            {
              title: '2. Topology Distortion & Loops',
              body: 'When <strong>M</strong> originates the new version first, nearby sensors temporarily treat <strong>M</strong> as closer to the fresh DODAG, causing loops and dropped farm data.'
            },
            {
              title: '3. Rapid Battery Exhaustion',
              body: 'Continuous radio transmissions drain multi-year coin-cell battery budgets in days.'
            }
          ]
        }
      },
      {
        act: 2,
        scenario: 1,
        action: 'slide08_veraFixSlide',
        showKey: true,
        caption: 'Attack 3 Mitigation: <strong>One-Way Hash Chains (VeRA)</strong> make version forgery mathematically impossible.',
        nextLabel: 'Attack 4: DIS Flooding',
        slide: {
          pillClass: 'pill-dao',
          pillText: 'Attack 3 Fix · VeRA Hash Chains',
          title: 'Fix: One-Way Hash Chains (VeRA)',
          quote: '“Because a captured node cannot reverse a one-way hash function, it is mathematically impossible for M to forge a valid v2.”',
          quoteColor: '#34D399',
          points: [
            {
              title: '1. Pre-Deployed Secret Hash Chain at Root',
              body: 'Before deploying the graph, the <strong>Root</strong> generates a secret chain <code>h_n &rarr; ... &rarr; h2 &rarr; h1 &rarr; h0</code> where <code>h0 = H(h1)</code>, and gives nodes anchor <code>h0</code> (<code>v1</code>).'
            },
            {
              title: '2. Authenticated Version Bump (v1 -> v2)',
              body: 'To bump legitimately from <code>v1</code> to <code>v2</code>, the <strong>Root</strong> must include the next hash pre-image <code>h1</code> in its <code>DIO</code>. Nodes verify <code>H(h1) == h0</code> in microseconds.'
            },
            {
              title: '3. One-Way Pre-Image Resistance',
              body: 'Knowing <code>h0</code> reveals nothing about <code>h1</code>. Captured node <strong>M</strong> cannot invert <code>H(&middot;)</code>, so any forged <code>v2</code> fails hash verification instantly!'
            }
          ],
          hashChainBar: true
        }
      }
    ],

    actions: {
      ver01_calmBaselineV1(sim) {
        setCalmVersionV1(sim);
        sim.setCameraTargets({ centerRatio: 0.5, zoom: 1.0, panX: 0, panY: 2, yaw: 0.58, rank: 0 });
      },

      ver02_mSpoofsVersion(sim) {
        setCalmVersionV1(sim);
        sim.setCameraTargets({ centerRatio: 0.5, zoom: 1.02, panX: 0, panY: 4, yaw: 0.58, rank: 0 });
        const m = sim.getNode('M');
        m.customBadge = 'Fake DIO (v2!)';
        m.badgeState = 'attack';

        sim.emitRipple('M', '#F43F5E');
        sim.later(() => sim.emitRipple('M', '#F43F5E'), 280);
        ['R1', 'R2', 'S1', 'S2', 'SNew', 'V1'].forEach((id, i) => {
          sim.spawnPacket('M', id, 'FAKE', 'Fake v2!', 60 + i * 85);
        });
      },

      ver03_globalRebuildStorm(sim) {
        triggerVersionRebuildStorm(sim, 0.54, 0.99, 10, 6);
      },

      ver04_veraInitHashChain(sim) {
        sim.initTopology('attacks');
        sim.setCameraTargets({ centerRatio: 0.54, zoom: 0.99, panX: 10, panY: 6, yaw: 0.58, rank: 0 });
        sim.getNode('Root').customBadge = 'Chain: h2->h1->h0';
        sim.getNode('M').customBadge = 'Knows h0 Only';

        sim.emitRipple('Root', '#34D399');
        ['R1', 'R2'].forEach((rid, idx) => {
          sim.spawnPacket('Root', rid, 'CHECK', 'Anchor h0 (v1)', 80 + idx * 120, () => {
            sim.getNode(rid).customBadge = 'Stored h0 ✓';
            ['S1', 'S2', 'SNew', 'V1'].forEach((cid) => {
              const c = sim.getNode(cid);
              if (c.prefParent === rid) {
                sim.spawnPacket(rid, cid, 'CHECK', 'Anchor h0', 60, () => {
                  c.customBadge = 'Stored h0 ✓';
                });
              }
            });
          });
        });
      },

      ver05_veraBlocksMAllowsRoot(sim) {
        runVeRAVerificationDemo(sim, 0.5, 1.0, 0, 2);
      },

      slide06_versionAttackHow(sim) {
        triggerVersionRebuildStorm(sim, 0.285, 0.74, 22, 4);
      },

      slide07_versionAttackImpact(sim) {
        triggerVersionRebuildStorm(sim, 0.285, 0.74, 22, 4);
      },

      slide08_veraFixSlide(sim) {
        runVeRAVerificationDemo(sim, 0.285, 0.74, 22, 4);
      },

      slide09_versionSummary(sim) {
        sim.initTopology('attacks');
        for (const n of sim.nodes) {
          if (n.id === 'M') {
            n.quarantined = true;
            n.prefParent = null;
            n.customBadge = 'Forgery Blocked ✗';
          } else {
            n.customBadge = 'v2 · VeRA ✓';
          }
        }
        sim.setCameraTargets({ centerRatio: 0.285, zoom: 0.74, panX: 22, panY: 4, yaw: 0.6, rank: 0 });
      }
    }
  });
})();
