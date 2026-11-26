/* ==========================================================================
   attacks/02-sinkhole-blackhole.js
   Attack Scenario 2 (Steps 09–13):
     - Sinkhole Attack (Attract & Eavesdrop)
     - Blackhole Attack (Attract & 100% Silent Drop)
     - Solution: Watchdog, End-to-End ACKs & Trust Multi-Path Routing
   ========================================================================== */
(function () {
  'use strict';

  function setupLuredTopology(sim, mLabel) {
    sim.initTopology('attacks');
    const m = sim.getNode('M');
    m.rank = 280;
    m.customBadge = mLabel;
    m.badgeState = 'attack';

    ['S1', 'S2', 'SNew', 'V1'].forEach((id) => {
      const n = sim.getNode(id);
      n.prefParent = 'M';
      n.backupParent = null;
      n.linkStyle = 'hijack';
      n.customBadge = 'Hijacked';
      n.badgeState = 'warn';
      n.linkGrow = 1;
    });
  }

  window.RPLRegistry.register({
    steps: [
      {
        act: 1,
        scenario: 2,
        action: 'atk09_sinkholeIntercept',
        showKey: true,
        caption: 'Attack 2a — <strong>Sinkhole Attack:</strong> <strong>M</strong> lures all sensors with fake optimal metrics, intercepting &amp; reading packets before forwarding.',
        nextLabel: 'Escalate to Blackhole'
      },
      {
        act: 1,
        scenario: 2,
        action: 'atk10_blackholeDrop',
        showKey: true,
        caption: 'Attack 2b — <strong>Blackhole Attack:</strong> From its Sinkhole position, <strong>M</strong> now silently <strong>drops 100% of data packets</strong>—blinding the Border Router!',
        nextLabel: 'Show Solution'
      },
      {
        act: 1,
        scenario: 2,
        action: 'atk11_blackholeSolution25D',
        showKey: true,
        banner: {
          kind: 'defense',
          tag: 'Attack 2 Solution',
          title: 'Solution: Watchdog, End-to-End ACKs & Trust Multi-Path Routing',
          text: 'Watchdog overhearing and missing End-to-End ACKs detect 0% packet forwarding at M—blacklisting M (Trust = 0) and rerouting via disjoint relays!'
        },
        caption: '<strong>Solution Applied:</strong> <strong>Watchdog + End-to-End ACKs</strong> detect silent drops, blacklist <strong>M</strong>, and reroute over trusted disjoint parents!',
        nextLabel: 'Sinkhole & Blackhole Slides'
      },
      {
        act: 2,
        scenario: 2,
        action: 'slide12_sinkholeBlackholeSlide',
        showKey: true,
        caption: 'Attack 2 Explained: Why <strong>Sinkhole</strong> and <strong>Blackhole</strong> operate as twin phases.',
        nextLabel: 'Solution Slide',
        slide: {
          pillClass: 'pill-attack',
          pillText: 'Attack Scenario 2 · Traffic Interception & DoS',
          title: 'Sinkhole & Blackhole Attacks',
          quote: '“First lure every sensor’s traffic through me (Sinkhole)—then swallow every data packet into silence (Blackhole).”',
          quoteColor: '#F43F5E',
          points: [
            {
              title: '1. Sinkhole Attack (Attract & Eavesdrop)',
              body: '<strong>Malicious Node (M)</strong> advertises forged optimal Rank / <code>ETX</code> metrics so surrounding sensors choose it as Preferred Parent—letting <strong>M</strong> inspect or alter payloads while still forwarding.'
            },
            {
              title: '2. Blackhole Attack (Attract & Drop 100%)',
              body: 'Once positioned as a Sinkhole, <strong>M</strong> silently drops all incoming data packets (<code>0% PDR</code>) while still participating in RPL control beacons so victims stay attached.'
            }
          ]
        }
      },
      {
        act: 2,
        scenario: 2,
        action: 'slide13_blackholeSolutionSlide',
        showKey: true,
        caption: 'Attack 2 Mitigation: <strong>Watchdog Monitoring, End-to-End ACKs &amp; Trust-Based Multi-Path Routing</strong>.',
        nextLabel: 'Complete Attacks Recap',
        slide: {
          pillClass: 'pill-dao',
          pillText: 'Attack 2 Solution · Forwarding Verification',
          title: 'Solution: Watchdog, E2E ACKs & Multi-Path Trust',
          lead: 'Because a Blackhole looks legitimate in control messages, RPL defends against Sinkhole & Blackhole attacks by verifying actual data delivery:',
          points: [
            {
              title: '1. Promiscuous Watchdog & End-to-End ACKs',
              body: 'Neighbors overhear whether <strong>M</strong> forwards packets to the next hop, while the <strong>Border Router</strong> uses End-to-End ACKs / Heartbeats to detect silent packet drops.'
            },
            {
              title: '2. Trust-Based Blacklisting & Disjoint Multi-Path',
              body: 'Nodes penalize <strong>M</strong>’s trust score when forwarding drops, blacklist <strong>M</strong>, and route over <strong>disjoint Backup Parents</strong> (<code>Relay A</code> &amp; <code>Relay B</code>).'
            },
            {
              title: '3. Cryptographic DIO Authentication',
              body: 'RPL Secure Mode (<code>AES-128-CCM</code>) prevents external attackers from injecting forged sinkhole advertisements.'
            }
          ]
        }
      }
    ],

    actions: {
      atk09_sinkholeIntercept(sim) {
        setupLuredTopology(sim, 'Sinkhole (Spying)');
        sim.setCameraTargets({ centerRatio: 0.5, zoom: 1.0, panX: 0, panY: 2, yaw: 0.58, rank: 0 });

        const relayBurst = () => {
          ['S1', 'S2', 'SNew', 'V1'].forEach((id, i) => {
            sim.spawnPacket(id, 'M', 'SPY', 'DATA -> M', i * 170, () => {
              if (i % 2 === 0) {
                sim.spawnPacket('M', 'R2', 'SPY', 'Inspected -> Fwd', 40, () => {
                  sim.spawnPacket('R2', 'Root', 'DATA', 'Delivered', 40);
                });
              }
            });
          });
        };
        relayBurst();
        sim.every(relayBurst, 2400);
      },

      atk10_blackholeDrop(sim) {
        setupLuredTopology(sim, 'Blackhole (Drop!)');
        sim.blackholeMode = true;
        sim.getNode('M').prefParent = null;
        sim.getNode('Root').customBadge = '0% Data (Blind!)';
        sim.getNode('Root').badgeState = 'warn';
        sim.setCameraTargets({ centerRatio: 0.5, zoom: 1.0, panX: 0, panY: 2, yaw: 0.58, rank: 0 });

        const dropBurst = () => {
          ['S1', 'S2', 'SNew', 'V1'].forEach((id, i) => {
            sim.spawnPacket(id, 'M', 'DROP', 'DROPPED ✗', i * 165);
          });
        };
        dropBurst();
        sim.every(dropBurst, 1950);
      },

      atk11_blackholeSolution25D(sim) {
        setupLuredTopology(sim, 'Blackhole');
        sim.blackholeMode = true;
        sim.getNode('M').prefParent = null;
        sim.setCameraTargets({ centerRatio: 0.54, zoom: 0.99, panX: 12, panY: 6, yaw: 0.58, rank: 0 });

        sim.later(() => {
          sim.spawnPacket('Root', 'R2', 'CHECK', 'E2E ACK Check', 30, () => {
            sim.spawnPacket('R2', 'M', 'CHECK', '0% Forwarded ✗', 50);
          });
          sim.spawnPacket('S2', 'M', 'CHECK', 'Watchdog: Drop!', 180, () => {
            sim.blackholeMode = false;
            const m = sim.getNode('M');
            m.quarantined = true;
            m.customBadge = 'Blacklisted ✗';
            sim.emitRipple('M', '#34D399');

            sim.getNode('Root').customBadge = '100% Restored ✓';
            sim.getNode('Root').badgeState = 'ok';

            [
              ['S1', 'R1', 'Via Relay A'],
              ['S2', 'R1', 'Via Relay A'],
              ['SNew', 'R2', 'Via Relay B'],
              ['V1', 'R2', 'Via Relay B']
            ].forEach(([id, p, lbl], idx) => {
              const n = sim.getNode(id);
              n.prefParent = p;
              n.linkStyle = 'valid';
              n.customBadge = lbl;
              n.badgeState = 'ok';
              n.linkGrow = 0.01;
              if (idx % 2 === 0) {
                sim.spawnPacket(id, p, 'DATA', 'DATA ✓', 280, () => {
                  sim.spawnPacket(p, 'Root', 'DATA', 'DATA ✓', 50);
                });
              }
            });
          });
        }, 260);
      },

      slide12_sinkholeBlackholeSlide(sim) {
        setupLuredTopology(sim, 'Blackhole (0%)');
        sim.blackholeMode = true;
        sim.getNode('M').prefParent = null;
        sim.getNode('Root').customBadge = 'No Data!';
        sim.getNode('Root').badgeState = 'warn';
        sim.setCameraTargets({ centerRatio: 0.285, zoom: 0.74, panX: 22, panY: 4, yaw: 0.59, rank: 0 });

        const voidBurst = () => {
          ['S1', 'S2', 'SNew', 'V1'].forEach((id, i) => {
            sim.spawnPacket(id, 'M', 'DROP', 'DROPPED ✗', i * 180);
          });
        };
        voidBurst();
        sim.every(voidBurst, 2100);
      },

      slide13_blackholeSolutionSlide(sim) {
        setupLuredTopology(sim, 'Fake Rank 280!');
        sim.blackholeMode = true;
        sim.getNode('M').prefParent = null;
        sim.setCameraTargets({ centerRatio: 0.285, zoom: 0.74, panX: 22, panY: 4, yaw: 0.59, rank: 0 });

        sim.later(() => {
          sim.spawnPacket('S2', 'M', 'CHECK', 'Watchdog Check', 80);
          sim.spawnPacket('R2', 'M', 'CHECK', 'ACK Timeout ✗', 180, () => {
            sim.blackholeMode = false;
            const m = sim.getNode('M');
            m.quarantined = true;
            m.customBadge = 'Blacklisted ✗';

            [
              ['S1', 'R1', 'Trusted R1'],
              ['S2', 'R1', 'Trusted R1'],
              ['SNew', 'R2', 'Trusted R2'],
              ['V1', 'R2', 'Trusted R2']
            ].forEach(([id, p, lbl], i) => {
              const n = sim.getNode(id);
              n.prefParent = p;
              n.linkStyle = 'valid';
              n.customBadge = lbl;
              n.badgeState = 'ok';
              n.linkGrow = 0.01;
              if (i < 2) {
                sim.spawnPacket(id, p, 'DATA', 'DATA ✓', 240, () => {
                  sim.spawnPacket(p, 'Root', 'DATA', 'DATA ✓', 50);
                });
              }
            });
          });
        }, 280);
      }
    }
  });
})();
