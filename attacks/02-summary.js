/* ==========================================================================
   attacks/02-summary.js
   Interactive Q&A Summary Slide for Attacks 1 & 2 (Step 14 on attacks.html)
   ========================================================================== */
window.RPLRegistry.register({
  steps: [
    {
      act: 2,
      scenario: 2,
      action: 'slide14_allAttacksSummary',
      showKey: true,
      caption: 'Attacks 1 &amp; 2 complete — click any tile to replay live, or click <strong>Next: Version Attack</strong>!',
      nextLabel: 'Restart',
      slide: {
        pillClass: 'pill-info',
        pillText: 'Attacks 1 & 2 Q&A Board',
        title: 'Rank, Sinkhole & Blackhole Recap',
        lead: 'Click any tile below to trigger its live 2.5D simulation, or press Enter to advance to Attack 3 (DODAG Version Number Attack):',
        summaryTiles: [
          {
            code: 'Decreased Rank',
            color: '#FB7185',
            demo: 'slide07_rankAttacksSlide',
            desc: 'Spoofs Fake Rank 280 to lure neighbors toward a Sinkhole.'
          },
          {
            code: 'Increased Rank',
            color: '#F97316',
            demo: 'atk05_increasedRankLoop',
            desc: 'Inflates Rank (1250) to induce closed routing loops & battery drain.'
          },
          {
            code: 'Fix: Consistency Checks',
            color: '#34D399',
            demo: 'slide08_consistencyChecksFix',
            desc: 'Parent-Child Consistency Checks verify Rank bounds & isolate M.'
          },
          {
            code: 'Sinkhole (Intercept)',
            color: '#FBBF24',
            demo: 'atk09_sinkholeIntercept',
            desc: 'Attracts valley traffic through M to eavesdrop while forwarding.'
          },
          {
            code: 'Blackhole (100% Drop)',
            color: '#F43F5E',
            demo: 'slide12_sinkholeBlackholeSlide',
            desc: 'Swallows all incoming sensor data into a void, blinding the Root.'
          },
          {
            code: 'Fix: Watchdog & Trust',
            color: '#2DD4BF',
            demo: 'slide13_blackholeSolutionSlide',
            desc: 'Watchdog + End-to-End ACKs blacklist M & route via disjoint parents.'
          }
        ]
      }
    }
  ],

  actions: {
    slide14_allAttacksSummary(sim) {
      sim.initTopology('attacks');
      const m = sim.getNode('M');
      m.quarantined = true;
      m.prefParent = null;
      m.customBadge = 'Isolated ✓';
      sim.setCameraTargets({ centerRatio: 0.285, zoom: 0.74, panX: 22, panY: 4, yaw: 0.6, rank: 0 });
    }
  }
});
