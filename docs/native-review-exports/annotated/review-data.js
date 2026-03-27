window.MUSICBOX_REVIEW_DATA = {
  stateGroups: [
    {
      id: "drum-sequencer-gallery",
      title: "Drum Sequencer",
      subtitle: "The next simulator/export states to inspect for drum lane management",
      feedback: [
        "Vertical scrolling should work naturally across both the loop area and the occupied lane cards again.",
        "Reordering should only arm after a short intentional hold on a filled lane card, and that armed state should be visible with a ring around the lane icon.",
        "Tap-to-open lane controls should keep working while the occupied-to-occupied reorder path stays intact after the hold threshold."
      ],
      cards: [
        {
          title: "Drum Sequencer",
          subtitle: "Centered-title baseline before the kit pane is opened.",
          image: "../latest/14-drum-sequencer.png"
        },
        {
          title: "Drum Kits",
          subtitle: "Settings opens the first sliding kit chooser attached to the editor.",
          image: "../latest/15-drum-kits.png"
        },
        {
          title: "Drum Lane Controls",
          subtitle: "A drum row opens lane FX plus replace and remove actions.",
          image: "../latest/16-drum-lane-controls.png"
        },
        {
          title: "Drum Piece Picker",
          subtitle: "An empty slot opens the new piece picker for add or replace.",
          image: "../latest/17-drum-piece-picker.png"
        }
      ]
    },
    {
      id: "pane-gallery",
      title: "Control Pane Gallery",
      subtitle: "All expanded control variants in one place",
      feedback: [],
      cards: [
        {
          title: "Master",
          subtitle: "Expanded pane with sliders and labeled EQ treatment.",
          image: "../latest/04-expanded-master.png"
        },
        {
          title: "Tempo",
          subtitle: "Tempo controls with chips and slider treatment.",
          image: "../latest/05-expanded-tempo.png"
        },
        {
          title: "CPU",
          subtitle: "Diagnostics pane under the updated shell geometry.",
          image: "../latest/06-expanded-cpu.png"
        },
        {
          title: "Save / Load",
          subtitle: "Save state under the same centered control cluster.",
          image: "../latest/07-expanded-save.png"
        }
      ]
    }
  ],
  views: [
    {
      id: "overview",
      title: "Drum Editor",
      subtitle: "Whole editor structure",
      description: "Use this for whole-screen comments on the drum lane-management pass.",
      feedback: [
        "Focus this round on scroll coverage and armed-state clarity: the list should scroll from the loop area and the occupied lane cards until reorder is intentionally armed.",
        "A short hold on a filled lane card should show a visible armed ring before drag reorder begins.",
        "The rest of the drum-editor layout and existing lane-management surfaces should stay as they are."
      ],
      image: "../latest/17-drum-piece-picker.png",
      naturalWidth: 1688,
      naturalHeight: 780,
      focus: null,
      chips: [
        { id: "TL", name: "Tool Row", note: "Arrangement back action, re-centered loop title, and top-left settings entry.", x: 7.0, y: 7.2, w: 4.6, h: 8.6, tone: "amber" },
        { id: "LP", name: "Piece Picker", note: "Sliding picker used to add a new piece into an empty slot or replace an occupied lane.", x: 13.6, y: 34.4, w: 4.6, h: 8.6, tone: "cyan" },
        { id: "SH", name: "Step Header", note: "Top row of step labels should now line up cleanly with the playhead center.", x: 42.0, y: 20.4, w: 4.6, h: 8.6, tone: "green" },
        { id: "RM", name: "Row Meta", note: "Per-drum lane cards open controls on tap and now act as the drag handle for reordering.", x: 7.0, y: 54.2, w: 4.6, h: 8.6, tone: "orange" },
        { id: "SG", name: "Step Grid", note: "Sixteen visible steps now support direct tap-toggle and drag-paint editing.", x: 44.2, y: 56.2, w: 4.6, h: 8.6, tone: "pink" },
        { id: "PH", name: "Playhead", note: "Playhead treatment should remain intact while lane management gets richer.", x: 57.0, y: 37.0, w: 4.6, h: 8.6, tone: "gold" },
        { id: "DT", name: "Empty Slot", note: "Reserved slots should now open the piece picker instead of behaving like passive placeholders.", x: 77.8, y: 55.6, w: 4.6, h: 8.6, tone: "gold" },
        { id: "RC", name: "Control Cluster", note: "Persistent right-side global rail carried into the editor.", x: 92.0, y: 36.0, w: 4.6, h: 8.6, tone: "cyan" }
      ]
    },
    {
      id: "rail",
      title: "Rail Detail",
      subtitle: "Right-side controls",
      description: "Use this for comments on the rail only.",
      feedback: [],
      image: "../latest/16-drum-lane-controls.png",
      naturalWidth: 1688,
      naturalHeight: 780,
      focus: { x: 1426, y: 28, width: 252, height: 666 },
      chips: [
        { id: "R1", name: "Play Button", note: "Primary transport action at the top of the rail.", x: 70.5, y: 7.0, w: 12.0, h: 10.5, tone: "green" },
        { id: "R2", name: "Rail Divider", note: "Subtle separator between the play button and utility stack.", x: 64.0, y: 21.0, w: 12.0, h: 10.5, tone: "gold" },
        { id: "R3", name: "Utility Buttons", note: "Secondary circular controls below the primary action.", x: 70.5, y: 35.8, w: 12.0, h: 10.5, tone: "cyan" },
        { id: "R4", name: "Rail Body", note: "Graphite pill container and outer stroke.", x: 9.5, y: 72.0, w: 12.0, h: 10.5, tone: "white" }
      ]
    },
    {
      id: "pane",
      title: "Lane Pane Detail",
      subtitle: "Per-row effects and controls",
      description: "Use this for comments on the lane controls pane itself.",
      feedback: [],
      image: "../latest/16-drum-lane-controls.png",
      naturalWidth: 1688,
      naturalHeight: 780,
      focus: { x: 18, y: 20, width: 620, height: 600 },
      chips: [
        { id: "D1", name: "Pane Header", note: "Lane title, subtitle, row icon, and close action.", x: 14.0, y: 12.0, w: 12.0, h: 10.5, tone: "amber" },
        { id: "D2", name: "Metric Cards", note: "Quick values for level, tone, and send.", x: 22.0, y: 32.0, w: 12.0, h: 10.5, tone: "green" },
        { id: "D3", name: "Sliders And FX", note: "Per-lane sliders and compact FX chips for the selected row.", x: 24.0, y: 56.0, w: 12.0, h: 10.5, tone: "pink" },
        { id: "D4", name: "Lane Actions", note: "Replace and remove actions now live at the bottom of the lane pane.", x: 24.0, y: 82.0, w: 12.0, h: 10.5, tone: "gold" }
      ]
    }
  ]
};
