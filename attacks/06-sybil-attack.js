/* ==========================================================================
   attacks/06-sybil-attack.js
   Attack Scenario 6 (Steps 07–12 on wormhole-sybil.html):
     - Sybil Attack (1 Physical Radio Fabricating Multiple Phantom Identities)
     - Fix: Hardware Cryptographic Identity Binding & RSSI Spatial Fingerprinting
   ========================================================================== */
(function () {
  'use strict';

  const GHOSTS = ['G1', 'G2', 'G3'];

  function setupSybilClonesInstant(sim) {
    sim.initTopology('sybil');
    sim.sybilTethers = [
      ['M', 'G1'],
      ['M', 'G2'],
      ['M', 'G3']
    ];

    const m = sim.getNode('M');
    m.prefParent = 'R2';
    m.customBadge = '1 Radio · 3 Fake IDs';
    m.badgeState = 'attack';

    GHOSTS.forEach((gid, idx) => {
      const g = sim.getNode(gid);
      g.visible = true;
      g.appear = 1;
      g.nameReveal = 1;
      g.prefParent = null;
      g.customBadge = `Fake MAC #${idx + 1}`;
      g.badgeState = 'attack';
    });
  }

  function runSybilPoisonStorm(sim, centerRatio, zoom, panX, panY) {
    setupSybilClonesInstant(sim);
    sim.setCameraTargets({ centerRatio, zoom, panX, panY, yaw: 0.58, rank: 0 });

    // Victims attach to different Sybil ghosts thinking they have diverse parents!
    const s1 = sim.getNode('S1');
    s1.prefParent = 'G1';
    s1.backupParent = 'R1';
    s1.linkStyle = 'hijack';
    s1.customBadge = 'Parent: ID #1';
    s1.badgeState = 'warn';

    const s2 = sim.getNode('S2');
    s2.prefParent = 'G1';
    s2.backupParent = 'G3';
    s2.linkStyle = 'hijack';
    s2.customBadge = 'Bkp: ID #3!';
    s2.badgeState = 'warn';

    const sNew = sim.getNode('SNew');
    sNew.prefParent = 'G3';
    sNew.backupParent = 'S2';
    sNew.linkStyle = 'hijack';
    sNew.customBadge = 'Parent: ID #3';
    sNew.badgeState = 'warn';

    const v1 = sim.getNode('V1');
    v1.prefParent = 'G3';
    v1.backupParent = 'R2';
    v1.linkStyle = 'hijack';
    v1.customBadge = 'Parent: ID #3';
    v1.badgeState = 'warn';

    sim.getNode('R1').customBadge = 'DAO RAM 98%!';
    sim.getNode('R1').badgeState = 'warn';
    sim.getNode('R2').customBadge = 'DAO RAM 99%!';
    sim.getNode('R2').badgeState = 'warn';

    const fireSybilWave = () => {
      sim.emitRipple('M', '#C084FC');

      // Fake DIOs from ghosts down to sensors + Fake DAO flood up to R1/R2/Root
      sim.spawnPacket('G1', 'S1', 'FAKE', 'DIO (ID #1)', 0);
      sim.spawnPacket('G3', 'SNew', 'FAKE', 'DIO (ID #3)', 90);
      sim.spawnPacket('G2', 'R1', 'TUNNEL', 'Fake DAO x20', 160);
      sim.spawnPacket('G2', 'R2', 'TUNNEL', 'Fake DAO x20', 230, () => {
        sim.spawnPacket('R2', 'Root', 'FAKE', 'Table Overflow!', 50);
      });
    };

    fireSybilWave();
    sim.every(fireSybilWave, 2250);
  }

  function runSybilDefenseDemo(sim, centerRatio, zoom, panX, panY) {
    setupSybilClonesInstant(sim);
    sim.setCameraTargets({ centerRatio, zoom, panX, panY, yaw: 0.59, rank: 0 });

    GHOSTS.forEach((gid) => {
      sim.getNode(gid).customBadge = 'RSSI -54dBm';
    });
    sim.getNode('M').customBadge = 'RSSI -54dBm!';

    sim.later(() => {
      // Relays & Root cross-check RSSI spatial fingerprint + Hardware Certificate
      ['R1', 'R2'].forEach((rid, idx) => {
        sim.emitRipple(rid, '#34D399');
        const targetGhost = idx === 0 ? 'G1' : 'G2';
        sim.spawnPacket(rid, targetGhost, 'CHECK', 'Same RSSI / No Cert ✗', idx * 90, () => {
          GHOSTS.forEach((gid) => {
            const g = sim.getNode(gid);
            g.quarantined = true;
            g.customBadge = 'Purged Clone ✗';
          });
        });
      });

      sim.spawnPacket('R2', 'M', 'CHECK', '1 HW Key Limit ✗', 220, () => {
        const m = sim.getNode('M');
        m.quarantined = true;
        m.prefParent = null;
        m.customBadge = 'Quarantined ✗';
        sim.emitRipple('M', '#34D399');

        ['R1', 'R2', 'S1', 'S2', 'SNew', 'V1'].forEach((id) => {
          const n = sim.getNode(id);
          n.linkStyle = 'valid';
          n.badgeState = 'ok';
          n.customBadge = 'HW Cert OK ✓';
        });
      });
    }, 220);
  }

  window.RPLRegistry.register({
    steps: [
      /* ================= ACT I: PURE 2.5D SYBIL ATTACK & DEFENSE ================= */
      {
        act: 1,
        scenario: 2,
        action: 'syb07_spawnPhantomIdentities',
        showKey: true,
        caption: 'Attack 6 — <strong>Sybil Attack:</strong> Single physical <strong>Malicious Node (M)</strong> projects fake identities (<code>Sybil ID #1, #2, #3</code>) from one radio!',
        nextLabel: 'Poison Parents & DAO RAM'
      },
      {
        act: 1,
        scenario: 2,
        action: 'syb08_parentAndDaoPoisoning',
        showKey: true,
        banner: {
          kind: 'attack',
          tag: 'Phantom Diversity & Memory Exhaustion',
          title: 'Parent-Set Poisoning & Storing-Mode DAO Overflow',
          text: 'Sensors pick Ghost #1 & Ghost #3 thinking they have independent backup parents—while fake DAO registrations overflow Relay A & B SRAM tables!'
        },
        caption: '<strong>Impact:</strong> Victims trust phantom clones controlled by <strong>M</strong> while forged <code>DAO</code> floods exhaust router memory!',
        nextLabel: 'Apply RSSI & Crypto ID Fix'
      },
      {
        act: 1,
        scenario: 2,
        action: 'syb09_sybilDefense25D',
        showKey: true,
        banner: {
          kind: 'defense',
          tag: 'Attack 6 Solution',
          title: 'Solution: Hardware Crypto IDs & RSSI Spatial Fingerprinting',
          text: 'Relays detect identical RSSI (-54dBm) from all 3 ghosts and enforce 1 Hardware Secure-Element Certificate per device—purging every Sybil clone!'
        },
        caption: '<strong>Solution Applied:</strong> <strong>RSSI Spatial Fingerprinting + Hardware Certificates</strong> expose co-located clones, purge <code>ID #1–#3</code>, and isolate <strong>M</strong>!',
        nextLabel: 'Sybil Attack Slides'
      },

      /* ================= ACT II: SPLIT-STAGE SLIDES + LIVE 2.5D ================= */
      {
        act: 2,
        scenario: 2,
        action: 'slide10_sybilHow',
        showKey: true,
        caption: 'Attack 6 Explained: How one physical transceiver masquerades as a crowd of routers.',
        nextLabel: 'Sybil IoT Impact Slide',
        slide: {
          pillClass: 'pill-attack',
          pillText: 'Attack Scenario 6 · Identity Multiplication',
          title: 'Sybil Attack',
          quote: '“One captured sensor radio, twenty forged IPv6 & MAC addresses—every neighbor thinks I’m an entire fleet of trustworthy relays!”',
          quoteColor: '#F43F5E',
          points: [
            {
              title: '1. One Physical Radio, Many Logical Personas',
              body: 'A single physical attacker <strong>M</strong> spoofs multiple IEEE 802.15.4 MAC and IPv6 Link-Local addresses (<code>Sybil ID #1, #2, #3...</code>) over the air.'
            },
            {
              title: '2. Illusion of Disjoint Multi-Path Routing',
              body: 'Sensors select <code>Sybil ID #1</code> as Preferred Parent and <code>Sybil ID #3</code> as Backup Parent—believing they have redundancy when every path funnels into <strong>M</strong>.'
            },
            {
              title: '3. Subverting Trust & Voting Systems',
              body: 'Sybil personas vouch for one another to inflate reputation scores and outvote honest watchdog nodes.'
            }
          ]
        }
      },
      {
        act: 2,
        scenario: 2,
        action: 'slide11_sybilImpact',
        showKey: true,
        caption: 'Consequences: Storing-Mode RAM exhaustion, Trickle suppression, and rate-limit evasion.',
        nextLabel: 'Fix: Crypto ID & RSSI Check',
        slide: {
          pillClass: 'pill-attack',
          pillText: 'State Overflow & Evasion',
          title: 'Why Sybil Cripples RPL Networks',
          lead: 'In constrained LLNs with only a few kilobytes of RAM, fake identities break both upward and downward routing:',
          points: [
            {
              title: '1. Storing-Mode DAO Routing Table Overflow',
              body: 'Registering dozens of fake downward <code>DAO</code> prefixes fills parent SRAM tables (<code>DAO RAM 99%!</code>), evicting real sensors and breaking valve actuation.'
            },
            {
              title: '2. Bypassing Per-MAC Rate Limiting',
              body: 'By rotating fresh Sybil MAC addresses, <strong>M</strong> evades per-neighbor <code>DIS</code> flooding throttles and blacklist filters.'
            },
            {
              title: '3. Trickle Redundancy Suppression',
              body: 'Echoing fake consistent <code>DIO</code>s from multiple IDs tricks honest relays into suppressing their own legitimate beacons.'
            }
          ]
        }
      },
      {
        act: 2,
        scenario: 2,
        action: 'slide12_sybilSolution',
        showKey: true,
        caption: 'Attack 6 Mitigation: <strong>Cryptographic Hardware Identity Binding &amp; Physical RSSI Spatial Fingerprinting</strong>.',
        nextLabel: 'Attacks 5 & 6 Summary',
        slide: {
          pillClass: 'pill-dao',
          pillText: 'Attack 6 Fix · Identity & Spatial Proof',
          title: 'Fix: Hardware Crypto ID & RSSI Check',
          quote: '“Software can spoof twenty MAC addresses, but one antenna cannot fake twenty hardware certificates or twenty physical locations.”',
          quoteColor: '#34D399',
          points: [
            {
              title: '1. Hardware Cryptographic Identity (TPM / PUF / 802.1X)',
              body: 'Every mote authenticates at join time using a unique key sealed in a hardware Secure Element / PUF—strictly enforcing <strong>1 chip = 1 RPL identity</strong>.'
            },
            {
              title: '2. Physical RSSI & Radio Fingerprinting',
              body: 'Multiple identities arriving from one antenna share identical <code>RSSI</code> ratios (<code>-54 dBm</code>), angle-of-arrival, and clock skew—exposing co-located Sybil clones.'
            },
            {
              title: '3. Root Allowlist & Per-Link DAO Quotas',
              body: 'The <strong>Border Router</strong> verifies unique join credentials and caps <code>DAO</code> table entries per physical neighbor.'
            }
          ],
          sybilBar: true
        }
      }
    ],

    actions: {
      syb07_spawnPhantomIdentities(sim) {
        sim.initTopology('sybil');
        sim.setCameraTargets({ centerRatio: 0.5, zoom: 1.0, panX: 0, panY: 2, yaw: 0.58, rank: 0 });
        const m = sim.getNode('M');
        m.customBadge = 'Spawning Fake IDs!';
        m.badgeState = 'attack';
        sim.emitRipple('M', '#C084FC');

        GHOSTS.forEach((gid, idx) => {
          sim.later(() => {
            const g = sim.getNode(gid);
            g.visible = true;
            g.appear = 0.01;
            g.nameReveal = 0;
            g.customBadge = `Fake MAC #${idx + 1}`;
            sim.sybilTethers.push(['M', gid]);
            sim.emitArrivalRing(gid, '#C084FC');
            sim.spawnPacket('M', gid, 'TUNNEL', `Clone #${idx + 1}`, 0);
          }, 220 + idx * 340);
        });
      },

      syb08_parentAndDaoPoisoning(sim) {
        runSybilPoisonStorm(sim, 0.54, 0.99, 10, 6);
      },

      syb09_sybilDefense25D(sim) {
        runSybilDefenseDemo(sim, 0.54, 0.99, 10, 6);
      },

      slide10_sybilHow(sim) {
        runSybilPoisonStorm(sim, 0.275, 0.72, 16, 4);
      },

      slide11_sybilImpact(sim) {
        runSybilPoisonStorm(sim, 0.275, 0.72, 16, 4);
      },

      slide12_sybilSolution(sim) {
        runSybilDefenseDemo(sim, 0.275, 0.72, 16, 4);
      }
    }
  });
})();
