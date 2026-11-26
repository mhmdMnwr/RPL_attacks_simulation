/* ==========================================================================
   attacks/05-wormhole-attack.js
   Attack Scenario 5 (Steps 01–06 on wormhole-sybil.html):
     - Wormhole Attack (Colluding W2 & W1 Out-of-Band Tunnel & Topology Bypass)
     - Fix: Packet Leashes (Temporal RTT Bounding & Geographical Leashes)
   ========================================================================== */
(function () {
  'use strict';

  const LOWER_VICTIMS = ['S1', 'S2', 'SNew', 'V1'];

  function setupWormholeBaseline(sim) {
    sim.initTopology('wormhole');
    sim.wormholeTunnel = { fromId: 'W2', toId: 'W1', state: 'active' };

    const w2 = sim.getNode('W2');
    w2.prefParent = null;
    w2.customBadge = 'Eavesdrop Root';
    w2.badgeState = 'attack';

    const w1 = sim.getNode('W1');
    w1.prefParent = null;
    w1.customBadge = 'Tunnel Exit';
    w1.badgeState = 'attack';
  }

  function runWormholeHijackLoop(sim, centerRatio, zoom, panX, panY) {
    setupWormholeBaseline(sim);
    sim.setCameraTargets({ centerRatio, zoom, panX, panY, yaw: 0.58, rank: 0 });

    const w2 = sim.getNode('W2');
    const w1 = sim.getNode('W1');
    w2.customBadge = 'Sniffing Root';
    w1.customBadge = 'Fake 1-Hop Root';

    // Lower-field nodes lured into W1, bypassing Relay A and Relay B!
    LOWER_VICTIMS.forEach((id) => {
      const v = sim.getNode(id);
      v.prefParent = 'W1';
      v.backupParent = null;
      v.linkStyle = 'hijack';
      v.linkGrow = 1;
      v.customBadge = 'Via Wormhole!';
      v.badgeState = 'warn';
    });

    sim.getNode('R1').customBadge = 'Bypassed!';
    sim.getNode('R1').badgeState = 'warn';
    sim.getNode('R2').customBadge = 'Bypassed!';
    sim.getNode('R2').badgeState = 'warn';

    const fireWormholeCycle = () => {
      // 1. Root DIO tunneled W2 ===> W1
      sim.spawnPacket('Root', 'W2', 'DIO', 'DIO (256)', 0, () => {
        sim.spawnPacket('W2', 'W1', 'TUNNEL', 'Tunnel DIO!', 40, () => {
          sim.emitRipple('W1', '#E879F9');
        });
      });

      // 2. Victim sensor data sucked into W1 ===> W2 (intercepted / dropped)
      ['S2', 'SNew', 'V1'].forEach((id, idx) => {
        sim.spawnPacket(id, 'W1', 'DATA', 'Sensor Data', 520 + idx * 140, () => {
          sim.spawnPacket('W1', 'W2', 'SPY', 'Intercepted!', 40);
        });
      });
    };

    fireWormholeCycle();
    sim.every(fireWormholeCycle, 2400);
  }

  function runPacketLeashDefense(sim, centerRatio, zoom, panX, panY) {
    setupWormholeBaseline(sim);
    sim.setCameraTargets({ centerRatio, zoom, panX, panY, yaw: 0.59, rank: 0 });

    const w1 = sim.getNode('W1');
    const w2 = sim.getNode('W2');
    w1.customBadge = 'Replays DIO';
    w2.customBadge = 'Tunneling';

    sim.later(() => {
      // W2 tunnels Root DIO to W1, W1 broadcasts to S2 & V1
      sim.spawnPacket('W2', 'W1', 'TUNNEL', 'Tunnel DIO', 0, () => {
        ['S2', 'SNew', 'V1'].forEach((id, idx) => {
          sim.spawnPacket('W1', id, 'FAKE', 'Root DIO (t0)', idx * 80, () => {
            const s = sim.getNode(id);
            s.customBadge = 'Δt=18ms > Max!';
            s.badgeState = 'ok';

            // Sensor challenges & rejects wormhole via Temporal / Geo Leash!
            sim.spawnPacket(id, 'W1', 'CHECK', 'Leash Expired ✗', 65, () => {
              sim.wormholeTunnel = { fromId: 'W2', toId: 'W1', state: 'blocked' };
              w1.quarantined = true;
              w2.quarantined = true;
              w1.customBadge = 'Quarantined ✗';
              w2.customBadge = 'Tunnel Cut ✗';
              sim.emitRipple('W1', '#34D399');
              sim.emitRipple('W2', '#34D399');

              // Honest 2-hop DODAG verified
              sim.getNode('R1').customBadge = 'RTT 1.1ms ✓';
              sim.getNode('R2').customBadge = 'RTT 1.2ms ✓';
              LOWER_VICTIMS.forEach((vid) => {
                const vn = sim.getNode(vid);
                vn.linkStyle = 'valid';
                vn.customBadge = 'Leash OK ✓';
                vn.badgeState = 'ok';
              });
            });
          });
        });
      });
    }, 180);
  }

  window.RPLRegistry.register({
    topology: 'wormhole',

    steps: [
      /* ================= ACT I: PURE 2.5D WORMHOLE & PACKET LEASHES ================= */
      {
        act: 1,
        scenario: 1,
        action: 'worm01_colludingTunnelSetup',
        showKey: true,
        caption: 'Attack 5 — <strong>Wormhole Attack:</strong> Colluding nodes <strong>W2</strong> (near Root) and <strong>W1</strong> (lower field) open a high-speed out-of-band tunnel.',
        nextLabel: 'Tunnel Root DIO'
      },
      {
        act: 1,
        scenario: 1,
        action: 'worm02_tunnelRootDIO',
        showKey: true,
        caption: '<strong>Out-of-Band Replay:</strong> <strong>W2</strong> captures Root’s authentic <code>DIO (Rank 256)</code> and warps it through the private tunnel to <strong>W1</strong>!',
        nextLabel: 'Watch Topology Hijack'
      },
      {
        act: 1,
        scenario: 1,
        action: 'worm03_topologyDistortion',
        showKey: true,
        banner: {
          kind: 'attack',
          tag: 'Topology Distortion & Bypass',
          title: 'Relays Bypassed via Fake 1-Hop Root Shortcut',
          text: 'Lower sensors hear unmodified Root DIOs from W1 and think the Border Router is 1 hop away—bypassing Relays A & B and funneling all traffic into the wormhole!'
        },
        caption: '<strong>Impact:</strong> Sensors bypass <strong>Solar Relays A &amp; B</strong>, routing all farm data into the wormhole (<code>W1 &rarr; W2</code>) for spying or dropping!',
        nextLabel: 'Apply Packet Leashes Fix'
      },
      {
        act: 1,
        scenario: 1,
        action: 'worm04_packetLeashesFix25D',
        showKey: true,
        banner: {
          kind: 'defense',
          tag: 'Attack 5 Solution',
          title: 'Solution: Packet Leashes & RTT Distance Bounding',
          text: 'Temporal Leashes (RTT time-of-flight Δt > 2ms max) and Geographical Leashes (distance > 802.15.4 range) expose the impossible shortcut and sever the wormhole!'
        },
        caption: '<strong>Solution Applied:</strong> <strong>Packet Leashes &amp; RTT Bounding</strong> catch excessive tunnel delay (<code>&Delta;t = 18ms</code>), quarantine <strong>W1/W2</strong>, and restore honest relays!',
        nextLabel: 'Wormhole Slides'
      },

      /* ================= ACT II: SPLIT-STAGE SLIDES + LIVE 2.5D ================= */
      {
        act: 2,
        scenario: 1,
        action: 'slide05_wormholeHow',
        showKey: true,
        caption: 'Attack 5 Explained: How two colluding nodes warp RPL’s sense of distance without breaking cryptography.',
        nextLabel: 'Wormhole Solution Slide',
        slide: {
          pillClass: 'pill-purple',
          pillText: 'Attack Scenario 5 · Out-of-Band Collusion',
          title: 'Wormhole Attack',
          quote: '“Why forge a packet when W2 can record the Root’s real signed DIO on the ridge and beam it straight down to W1 over Wi-Fi?”',
          quoteColor: '#C084FC',
          points: [
            {
              title: '1. Two Colluding Endpoints (W2 & W1)',
              body: 'Two attackers connect distant zones of the vineyard using a fast <strong>out-of-band link</strong> (wired Ethernet, Wi-Fi, or high-gain directional RF).'
            },
            {
              title: '2. Transparent Replay (Defeats Standard Crypto)',
              body: '<strong>W2</strong> records legitimate, unaltered <code>DIO (Rank 256)</code> frames near the <strong>Root</strong> and tunnels them to <strong>W1</strong>—so standard signatures and VeRA hashes still verify!'
            },
            {
              title: '3. DODAG Collapse & Sinkhole Control',
              body: 'Far-away sensors believe they are 1 hop from the Root, abandoning <code>Relay A</code> &amp; <code>Relay B</code> so the attackers can eavesdrop, selectively drop, or sever routes at will.'
            }
          ]
        }
      },
      {
        act: 2,
        scenario: 1,
        action: 'slide06_wormholeSolution',
        showKey: true,
        caption: 'Attack 5 Mitigation: <strong>Packet Leashes (Temporal &amp; Geographical) &amp; RTT Distance Bounding</strong>.',
        nextLabel: 'Attack 6: Sybil Attack',
        slide: {
          pillClass: 'pill-dao',
          pillText: 'Attack 5 Fix · Time & Space Verification',
          title: 'Fix: Packet Leashes & RTT Bounding',
          quote: '“A wormhole can replay valid cryptographic bits, but it cannot beat time-of-flight physics or fake physical coordinates.”',
          quoteColor: '#34D399',
          points: [
            {
              title: '1. Temporal Leashes & RTT Distance Bounding',
              body: 'Frames carry tight timestamps (<code>t_sent</code>) or trigger hardware <strong>Round-Trip Time (RTT)</strong> challenges. Tunneling delay (<code>&Delta;t = 18ms &gt; 2ms</code>) immediately flags a wormhole.'
            },
            {
              title: '2. Geographical Leashes (Location Bounds)',
              body: 'Signed <code>DIO</code>s include sender coordinates <code>(x, y)</code>; lower-field nodes reject frames claiming 1-hop arrival from a Root outside 802.15.4 radio range (<code>d &gt; R_max</code>).'
            },
            {
              title: '3. RSSI & Neighbor Witness Checks',
              body: 'Verifies physical signal attenuation and mutual 1-hop neighbor tables before switching Preferred Parents.'
            }
          ],
          leashBar: true
        }
      }
    ],

    actions: {
      worm01_colludingTunnelSetup(sim) {
        setupWormholeBaseline(sim);
        sim.setCameraTargets({ centerRatio: 0.5, zoom: 1.0, panX: 0, panY: 2, yaw: 0.58, rank: 0 });
        sim.emitRipple('W2', '#C084FC');
        sim.later(() => sim.emitRipple('W1', '#C084FC'), 320);
      },

      worm02_tunnelRootDIO(sim) {
        setupWormholeBaseline(sim);
        sim.setCameraTargets({ centerRatio: 0.5, zoom: 1.01, panX: 0, panY: 4, yaw: 0.58, rank: 0 });

        const replayOnce = () => {
          sim.emitRipple('Root', '#38BDF8');
          sim.spawnPacket('Root', 'W2', 'DIO', 'Root DIO (256)', 0, () => {
            sim.getNode('W2').customBadge = 'Tunneling DIO!';
            sim.spawnPacket('W2', 'W1', 'TUNNEL', 'Wormhole Replay', 50, () => {
              sim.getNode('W1').customBadge = 'Replays Rank 256!';
              sim.emitRipple('W1', '#E879F9');
              LOWER_VICTIMS.forEach((id, i) => {
                sim.spawnPacket('W1', id, 'FAKE', 'Root DIO (256)', i * 75);
              });
            });
          });
        };

        replayOnce();
        sim.every(replayOnce, 2550);
      },

      worm03_topologyDistortion(sim) {
        runWormholeHijackLoop(sim, 0.54, 0.99, 10, 6);
      },

      worm04_packetLeashesFix25D(sim) {
        runPacketLeashDefense(sim, 0.54, 0.99, 10, 6);
      },

      slide05_wormholeHow(sim) {
        runWormholeHijackLoop(sim, 0.275, 0.72, 16, 4);
      },

      slide06_wormholeSolution(sim) {
        runPacketLeashDefense(sim, 0.275, 0.72, 16, 4);
      }
    }
  });
})();
