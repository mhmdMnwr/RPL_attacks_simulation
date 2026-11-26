/* ==========================================================================
   attacks/01-rank-attacks.js
   Attack Scenario 1 (Steps 01–08):
     - Decreased Rank Attack (-> Leads to Sinkhole)
     - Increased Rank Attack (Closed Routing Loop & Trickle Drain)
     - Mitigation: Parent-Child Consistency Checks
   ========================================================================== */
(function () {
  'use strict';

  function applyHijackedSinkhole(sim, label = 'Hijacked') {
    sim.initTopology('attacks');
    const m = sim.getNode('M');
    m.rank = 280;
    m.customBadge = 'Fake Rank 280!';
    m.badgeState = 'attack';

    ['S1', 'S2', 'SNew', 'V1'].forEach((id) => {
      const n = sim.getNode(id);
      n.prefParent = 'M';
      n.backupParent = null;
      n.linkStyle = 'hijack';
      n.customBadge = label;
      n.badgeState = 'warn';
      n.linkGrow = 1;
    });
  }

  function runSpinningLoop(sim) {
    sim.loopEdges = [
      ['S2', 'SNew'],
      ['SNew', 'M'],
      ['M', 'S2']
    ];
    const fireLoop = () => {
      sim.spawnPacket('S2', 'SNew', 'LOOP', 'LOOP DATA', 0, () => {
        sim.spawnPacket('SNew', 'M', 'LOOP', 'LOOP DATA', 40, () => {
          sim.spawnPacket('M', 'S2', 'LOOP', 'TTL-- LOOP', 40);
        });
      });
    };
    fireLoop();
    sim.every(fireLoop, 2150);
  }

  window.RPLRegistry.register({
    topology: 'attacks',

    steps: [
      {
        act: 1,
        scenario: 1,
        action: 'atk01_compromisedAppear',
        showKey: true,
        caption: 'Attack 1 — Healthy vineyard DODAG until <strong>Malicious Node (M)</strong> appears on the mid-terrace (honest <code>Rank 780</code>).',
        nextLabel: 'Launch Decreased Rank'
      },
      {
        act: 1,
        scenario: 1,
        action: 'atk02_decreasedRankDIO',
        showKey: true,
        caption: '<strong>Decreased Rank Attack:</strong> <strong>Malicious Node (M)</strong> falsely lowers its Rank to <code>Fake Rank 280!</code> in forged <code>DIO</code> waves.',
        nextLabel: 'Attract Neighbor Routes'
      },
      {
        act: 1,
        scenario: 1,
        action: 'atk03_decreasedRedirect',
        showKey: true,
        caption: 'Surrounding sensors see <code>280 &lt; 512</code> and switch their Preferred Parent arrows toward <strong>Malicious Node (M)</strong>.',
        nextLabel: 'What This Leads To'
      },
      {
        act: 1,
        scenario: 1,
        action: 'atk04_leadsToSinkhole',
        showKey: true,
        banner: {
          kind: 'attack',
          tag: 'Attack Escalation',
          title: 'This Decreased Rank Attack Leads to a Sinkhole Attack',
          text: 'Once the fake lower Rank lures surrounding nodes into routing through M, M becomes a Sinkhole—funneling local traffic where it can be inspected or dropped.'
        },
        caption: '<strong>Consequence:</strong> Lowering Rank directly enables a <strong>Sinkhole Attack</strong>—all nearby sensor data now funnels into <strong>M</strong>!',
        nextLabel: 'Launch Increased Rank'
      },
      {
        act: 1,
        scenario: 1,
        action: 'atk05_increasedRankLoop',
        showKey: true,
        caption: '<strong>Increased Rank Attack:</strong> Now <strong>M</strong> inflates its Rank to <code>Fake 1250!</code>, forming a closed <strong>Routing Loop</strong> that drains batteries.',
        nextLabel: 'Apply Consistency Fix'
      },
      {
        act: 1,
        scenario: 1,
        action: 'atk06_consistencyFix25D',
        showKey: true,
        banner: {
          kind: 'defense',
          tag: 'Attack 1 Solution',
          title: 'Fix: Parent-Child Consistency Checks',
          text: 'Neighbors cross-check M’s claimed Rank against its upstream parent Solar Relay B (Rank 538), immediately rejecting 280 < 538 and isolating M.'
        },
        caption: '<strong>Fix Applied:</strong> Neighbors run <strong>Parent-Child Consistency Checks</strong>, quarantine <strong>M</strong>, and restore valid DODAG routes!',
        nextLabel: 'Rank Attacks Slides'
      },
      {
        act: 2,
        scenario: 1,
        action: 'slide07_rankAttacksSlide',
        showKey: true,
        caption: 'Attack 1 Summary: Decreased Rank (Sinkhole precursor) vs. Increased Rank (Routing Loops).',
        nextLabel: 'Fix: Consistency Checks',
        slide: {
          pillClass: 'pill-attack',
          pillText: 'Attack Scenario 1 · Rank Manipulation',
          title: 'Decreased vs. Increased Rank',
          lead: 'Manipulating the 16-bit Rank field in DIO packets breaks RPL’s core loop-avoidance and path-selection rules:',
          points: [
            {
              title: 'Decreased Rank Attack (Leads to Sinkhole)',
              body: '<strong>M</strong> advertises a falsely low Rank (<code>280</code> near Root <code>256</code>) to appear high on a fake Rank pillar—attracting surrounding traffic and leading to a <strong>Sinkhole</strong>.'
            },
            {
              title: 'Increased Rank Attack (Routing Loops)',
              body: '<strong>M</strong> artificially inflates its Rank (<code>1250</code>) toward downstream children, creating closed <strong>routing loops</strong>, continuous Trickle resets (<code>Imin</code>), and battery drain.'
            }
          ]
        }
      },
      {
        act: 2,
        scenario: 1,
        action: 'slide08_consistencyChecksFix',
        showKey: true,
        caption: 'Attack 1 Mitigation: <strong>Parent-Child Consistency Checks</strong>.',
        nextLabel: 'Attack 2: Sinkhole & Blackhole',
        slide: {
          pillClass: 'pill-dao',
          pillText: 'Attack 1 Fix · Rank Verification',
          title: 'Fix: Parent-Child Consistency Checks',
          quote: '“Node M claims Rank 280, yet its upstream parent Solar Relay B has Rank 538—impossible! Reject and quarantine M.”',
          quoteColor: '#34D399',
          points: [
            {
              title: 'Parent-Child Rank Cross-Verification',
              body: 'Nodes cross-check advertised Ranks against their actual parent’s Rank and link step: <code>Rank(Child) &ge; Rank(Parent) + MinHopIncrease</code>.'
            },
            {
              title: 'Stops Both Decreased & Increased Rank',
              body: 'Rejects forged low-Rank <code>DIO</code>s (<code>280 &lt; 538</code>) before a sinkhole forms, and verifies sub-DODAG ancestry to block upward-pointing loops.'
            }
          ]
        }
      }
    ],

    actions: {
      atk01_compromisedAppear(sim) {
        sim.initTopology('attacks');
        const m = sim.getNode('M');
        m.appear = 0.01;
        m.nameReveal = 0;
        sim.setCameraTargets({ centerRatio: 0.5, zoom: 1.0, panX: 0, panY: 0, yaw: 0.58, rank: 0 });
        sim.later(() => sim.emitArrivalRing('M', '#F43F5E'), 150);
      },

      atk02_decreasedRankDIO(sim) {
        sim.initTopology('attacks');
        sim.setCameraTargets({ centerRatio: 0.5, zoom: 1.02, panX: 0, panY: 4, yaw: 0.58, rank: 0 });
        const m = sim.getNode('M');
        m.rank = 280;
        m.customBadge = 'Fake Rank 280!';
        m.badgeState = 'attack';

        sim.emitRipple('M', '#F43F5E');
        sim.later(() => sim.emitRipple('M', '#F43F5E'), 280);
        ['S1', 'S2', 'SNew', 'V1'].forEach((id, i) => {
          sim.spawnPacket('M', id, 'FAKE', 'Fake DIO (280)', 70 + i * 95);
        });
      },

      atk03_decreasedRedirect(sim) {
        applyHijackedSinkhole(sim, 'Lured to M');
        sim.setCameraTargets({ centerRatio: 0.5, zoom: 1.0, panX: 0, panY: 2, yaw: 0.58, rank: 0 });
        ['S1', 'S2', 'SNew', 'V1'].forEach((id) => {
          sim.getNode(id).linkGrow = 0.01;
        });
      },

      atk04_leadsToSinkhole(sim) {
        applyHijackedSinkhole(sim, 'Hijacked');
        sim.setCameraTargets({ centerRatio: 0.54, zoom: 1.0, panX: 10, panY: 6, yaw: 0.58, rank: 0 });
        sim.getNode('M').customBadge = 'Sinkhole!';
        sim.emitRipple('M', '#F43F5E');

        const burst = () => {
          ['S1', 'S2', 'SNew', 'V1'].forEach((id, i) => {
            sim.spawnPacket(id, 'M', 'DROP', 'SINKHOLE', i * 160);
          });
        };
        burst();
        sim.every(burst, 1900);
      },

      atk05_increasedRankLoop(sim) {
        sim.initTopology('attacks');
        sim.setCameraTargets({ centerRatio: 0.5, zoom: 1.03, panX: 10, panY: -8, yaw: 0.56, rank: 0 });

        const m = sim.getNode('M');
        m.rank = 1250;
        m.customBadge = 'Fake Rank 1250!';
        m.prefParent = null;
        sim.emitRipple('M', '#F97316');

        ['S2', 'SNew'].forEach((id) => {
          const n = sim.getNode(id);
          n.prefParent = null;
          n.customBadge = 'Loop! I=0.5s';
          n.badgeState = 'warn';
        });

        runSpinningLoop(sim);
      },

      atk06_consistencyFix25D(sim) {
        applyHijackedSinkhole(sim, 'Hijacked');
        sim.setCameraTargets({ centerRatio: 0.54, zoom: 0.99, panX: 12, panY: 6, yaw: 0.58, rank: 0 });

        sim.later(() => {
          sim.spawnPacket('R2', 'M', 'CHECK', 'Check Parent 538', 40);
          sim.spawnPacket('S2', 'M', 'CHECK', 'Verify Rank!', 140, () => {
            const m = sim.getNode('M');
            m.quarantined = true;
            m.prefParent = null;
            m.customBadge = 'Quarantined ✗';
            sim.emitRipple('M', '#34D399');

            [
              ['S1', 'R1', 806],
              ['S2', 'R1', 819],
              ['SNew', 'R2', 858],
              ['V1', 'R2', 845]
            ].forEach(([id, p, rank]) => {
              const n = sim.getNode(id);
              n.prefParent = p;
              n.linkStyle = 'valid';
              n.rank = rank;
              n.customBadge = null;
              n.badgeState = 'ok';
              n.linkGrow = 0.01;
            });
          });
        }, 260);
      },

      slide07_rankAttacksSlide(sim) {
        applyHijackedSinkhole(sim, 'Hijacked');
        sim.setCameraTargets({ centerRatio: 0.285, zoom: 0.73, panX: 22, panY: 14, yaw: 0.62, rank: 1 });
        sim.later(() => {
          sim.emitRipple('M', '#F43F5E');
          sim.spawnPacket('S2', 'M', 'DROP', 'Hijacked', 100);
          sim.spawnPacket('SNew', 'M', 'DROP', 'Hijacked', 260);
        }, 320);
      },

      slide08_consistencyChecksFix(sim) {
        applyHijackedSinkhole(sim, 'Hijacked');
        sim.setCameraTargets({ centerRatio: 0.285, zoom: 0.74, panX: 22, panY: 4, yaw: 0.59, rank: 0 });

        sim.later(() => {
          sim.spawnPacket('R2', 'M', 'CHECK', 'Consistency Check', 60);
          sim.spawnPacket('S2', 'M', 'CHECK', '280 < 538 ✗', 180, () => {
            const m = sim.getNode('M');
            m.quarantined = true;
            m.prefParent = null;
            m.customBadge = 'Quarantined ✗';

            [
              ['S1', 'R1', 806],
              ['S2', 'R1', 819],
              ['SNew', 'R2', 858],
              ['V1', 'R2', 845]
            ].forEach(([id, p, rank]) => {
              const n = sim.getNode(id);
              n.prefParent = p;
              n.linkStyle = 'valid';
              n.rank = rank;
              n.customBadge = null;
              n.badgeState = 'ok';
              n.linkGrow = 0.01;
            });
          });
        }, 300);
      }
    }
  });
})();
