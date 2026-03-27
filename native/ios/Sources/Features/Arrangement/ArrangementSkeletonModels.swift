import SwiftUI

enum LaneInstrumentOption: String, CaseIterable, Identifiable {
    case drums
    case bass
    case keys
    case sampler
    case voice
    case utility

    var id: String { rawValue }

    var shortName: String {
        switch self {
        case .drums: "DRM"
        case .bass: "BASS"
        case .keys: "KEYS"
        case .sampler: "SMP"
        case .voice: "VOX"
        case .utility: "AUX"
        }
    }

    var title: String {
        switch self {
        case .drums: "Drums"
        case .bass: "Bass"
        case .keys: "Keys"
        case .sampler: "Sampler"
        case .voice: "Voice"
        case .utility: "Toolkit"
        }
    }

    var icon: String {
        switch self {
        case .drums: "waveform.path.ecg"
        case .bass: "waveform"
        case .keys: "pianokeys"
        case .sampler: "square.stack.3d.up.fill"
        case .voice: "mic.fill"
        case .utility: "slider.horizontal.3"
        }
    }

    var tint: Color {
        switch self {
        case .drums: Color(red: 0.33, green: 0.54, blue: 0.98)
        case .bass: Color(red: 0.24, green: 0.70, blue: 0.74)
        case .keys: Color(red: 0.66, green: 0.53, blue: 0.98)
        case .sampler: Color(red: 0.47, green: 0.54, blue: 0.68)
        case .voice: Color(red: 0.92, green: 0.48, blue: 0.54)
        case .utility: Color(red: 0.83, green: 0.66, blue: 0.34)
        }
    }
}

struct ArrangementLane: Identifiable {
    let id: String
    let slotIndex: Int
    let assignedInstrument: LaneInstrumentOption?
}

struct LaneControlMetric {
    let title: String
    let value: String
}

struct LaneControlSliderSpec {
    let title: String
    let valueLabel: String
    let progress: CGFloat
    let tint: Color
}

struct LaneEQBand: Identifiable {
    let id: String
    let label: String
    let level: CGFloat
}

struct LaneControlPreset {
    let headerTitle: String
    let subtitle: String
    let metrics: [LaneControlMetric]
    let sliders: [LaneControlSliderSpec]
    let fxChips: [String]
    let activeFXChip: String
    let eqBands: [LaneEQBand]
}

enum ArrangementSelection {
    case lane(String)
    case section(laneID: String, barID: Int)
}

enum ArrangementEditorRoute: String, Identifiable {
    case drums

    var id: String { rawValue }
}

enum DrumEditorOverlay: String, Identifiable {
    case kits
    case piecePicker

    var id: String { rawValue }
}

enum GlobalControlPane: String, CaseIterable, Identifiable {
    case master
    case tempo
    case cpu
    case save

    var id: String { rawValue }

    var symbolName: String {
        switch self {
        case .master: "speaker.wave.3.fill"
        case .tempo: "metronome.fill"
        case .cpu: "gauge.with.needle.fill"
        case .save: "square.and.arrow.down.fill"
        }
    }
}

struct ArrangementSkeletonState {
    let barCount: Int
    let maxBarCount: Int
    let lanes: [ArrangementLane]
    let selection: ArrangementSelection?
    let activeEditor: ArrangementEditorRoute?
    let activePane: GlobalControlPane?
    let activeLanePaneID: String?
    let pickerLaneID: String?
    let barScrollUnits: CGFloat
    let laneScrollUnits: CGFloat
    let visibleLaneCount: Int
    let activeDrumOverlay: DrumEditorOverlay?
    let activeDrumLaneID: String?
    let activeDrumSlotIndex: Int?

    init(
        barCount: Int,
        maxBarCount: Int,
        lanes: [ArrangementLane],
        selection: ArrangementSelection?,
        activeEditor: ArrangementEditorRoute?,
        activePane: GlobalControlPane?,
        activeLanePaneID: String?,
        pickerLaneID: String?,
        barScrollUnits: CGFloat,
        laneScrollUnits: CGFloat,
        visibleLaneCount: Int,
        activeDrumOverlay: DrumEditorOverlay? = nil,
        activeDrumLaneID: String? = nil,
        activeDrumSlotIndex: Int? = nil
    ) {
        self.barCount = barCount
        self.maxBarCount = maxBarCount
        self.lanes = lanes
        self.selection = selection
        self.activeEditor = activeEditor
        self.activePane = activePane
        self.activeLanePaneID = activeLanePaneID
        self.pickerLaneID = pickerLaneID
        self.barScrollUnits = barScrollUnits
        self.laneScrollUnits = laneScrollUnits
        self.visibleLaneCount = visibleLaneCount
        self.activeDrumOverlay = activeDrumOverlay
        self.activeDrumLaneID = activeDrumLaneID
        self.activeDrumSlotIndex = activeDrumSlotIndex
    }
}

enum ArrangementFixtures {
    static let emptyLanes: [ArrangementLane] = (0..<8).map { index in
        ArrangementLane(
            id: "lane-\(index + 1)",
            slotIndex: index + 1,
            assignedInstrument: nil
        )
    }

    static let assignedPreviewLanes: [ArrangementLane] = [
        ArrangementLane(id: "lane-1", slotIndex: 1, assignedInstrument: .drums),
        ArrangementLane(id: "lane-2", slotIndex: 2, assignedInstrument: .bass),
        ArrangementLane(id: "lane-3", slotIndex: 3, assignedInstrument: nil),
        ArrangementLane(id: "lane-4", slotIndex: 4, assignedInstrument: .keys),
        ArrangementLane(id: "lane-5", slotIndex: 5, assignedInstrument: nil),
        ArrangementLane(id: "lane-6", slotIndex: 6, assignedInstrument: .sampler),
        ArrangementLane(id: "lane-7", slotIndex: 7, assignedInstrument: nil),
        ArrangementLane(id: "lane-8", slotIndex: 8, assignedInstrument: .voice),
    ]

    static let `default` = ArrangementSkeletonState(
        barCount: 16,
        maxBarCount: 32,
        lanes: emptyLanes,
        selection: nil,
        activeEditor: nil,
        activePane: nil,
        activeLanePaneID: nil,
        pickerLaneID: nil,
        barScrollUnits: 0,
        laneScrollUnits: 0,
        visibleLaneCount: 4
    )

    static let pickerOpen = ArrangementSkeletonState(
        barCount: 16,
        maxBarCount: 32,
        lanes: emptyLanes,
        selection: .lane("lane-2"),
        activeEditor: nil,
        activePane: nil,
        activeLanePaneID: nil,
        pickerLaneID: "lane-2",
        barScrollUnits: 0,
        laneScrollUnits: 0,
        visibleLaneCount: 4
    )

    static let assignedLanes = ArrangementSkeletonState(
        barCount: 16,
        maxBarCount: 32,
        lanes: [
            ArrangementLane(id: "lane-1", slotIndex: 1, assignedInstrument: .drums),
            ArrangementLane(id: "lane-2", slotIndex: 2, assignedInstrument: .bass),
            ArrangementLane(id: "lane-3", slotIndex: 3, assignedInstrument: nil),
            ArrangementLane(id: "lane-4", slotIndex: 4, assignedInstrument: nil),
            ArrangementLane(id: "lane-5", slotIndex: 5, assignedInstrument: nil),
            ArrangementLane(id: "lane-6", slotIndex: 6, assignedInstrument: nil),
            ArrangementLane(id: "lane-7", slotIndex: 7, assignedInstrument: nil),
            ArrangementLane(id: "lane-8", slotIndex: 8, assignedInstrument: nil),
        ],
        selection: nil,
        activeEditor: nil,
        activePane: nil,
        activeLanePaneID: nil,
        pickerLaneID: nil,
        barScrollUnits: 0,
        laneScrollUnits: 0,
        visibleLaneCount: 4
    )

    static let selectedSection = ArrangementSkeletonState(
        barCount: 16,
        maxBarCount: 32,
        lanes: assignedPreviewLanes,
        selection: .section(laneID: "lane-2", barID: 4),
        activeEditor: nil,
        activePane: nil,
        activeLanePaneID: nil,
        pickerLaneID: nil,
        barScrollUnits: 0,
        laneScrollUnits: 0,
        visibleLaneCount: 4
    )

    static let expandedTempo = ArrangementSkeletonState(
        barCount: 16,
        maxBarCount: 32,
        lanes: emptyLanes,
        selection: nil,
        activeEditor: nil,
        activePane: .tempo,
        activeLanePaneID: nil,
        pickerLaneID: nil,
        barScrollUnits: 0,
        laneScrollUnits: 0,
        visibleLaneCount: 4
    )

    static let expandedMaster = ArrangementSkeletonState(
        barCount: 16,
        maxBarCount: 32,
        lanes: emptyLanes,
        selection: nil,
        activeEditor: nil,
        activePane: .master,
        activeLanePaneID: nil,
        pickerLaneID: nil,
        barScrollUnits: 0,
        laneScrollUnits: 0,
        visibleLaneCount: 4
    )

    static let expandedCPU = ArrangementSkeletonState(
        barCount: 16,
        maxBarCount: 32,
        lanes: emptyLanes,
        selection: nil,
        activeEditor: nil,
        activePane: .cpu,
        activeLanePaneID: nil,
        pickerLaneID: nil,
        barScrollUnits: 0,
        laneScrollUnits: 0,
        visibleLaneCount: 4
    )

    static let expandedSave = ArrangementSkeletonState(
        barCount: 16,
        maxBarCount: 32,
        lanes: emptyLanes,
        selection: nil,
        activeEditor: nil,
        activePane: .save,
        activeLanePaneID: nil,
        pickerLaneID: nil,
        barScrollUnits: 0,
        laneScrollUnits: 0,
        visibleLaneCount: 4
    )

    static let laneControls = ArrangementSkeletonState(
        barCount: 16,
        maxBarCount: 32,
        lanes: assignedPreviewLanes,
        selection: nil,
        activeEditor: nil,
        activePane: nil,
        activeLanePaneID: "lane-2",
        pickerLaneID: nil,
        barScrollUnits: 0,
        laneScrollUnits: 0,
        visibleLaneCount: 4
    )

    static let scrolledRight = ArrangementSkeletonState(
        barCount: 16,
        maxBarCount: 32,
        lanes: emptyLanes,
        selection: nil,
        activeEditor: nil,
        activePane: nil,
        activeLanePaneID: nil,
        pickerLaneID: nil,
        barScrollUnits: 9.55,
        laneScrollUnits: 0,
        visibleLaneCount: 4
    )

    static let scrolledDown = ArrangementSkeletonState(
        barCount: 16,
        maxBarCount: 32,
        lanes: emptyLanes,
        selection: nil,
        activeEditor: nil,
        activePane: nil,
        activeLanePaneID: nil,
        pickerLaneID: nil,
        barScrollUnits: 0,
        laneScrollUnits: 2.35,
        visibleLaneCount: 4
    )

    static let extendedBars = ArrangementSkeletonState(
        barCount: 24,
        maxBarCount: 32,
        lanes: assignedPreviewLanes,
        selection: .section(laneID: "lane-4", barID: 20),
        activeEditor: nil,
        activePane: nil,
        activeLanePaneID: nil,
        pickerLaneID: nil,
        barScrollUnits: 17.95,
        laneScrollUnits: 0.2,
        visibleLaneCount: 4
    )

    static let fullThirtyTwoBars = ArrangementSkeletonState(
        barCount: 32,
        maxBarCount: 32,
        lanes: assignedPreviewLanes,
        selection: .section(laneID: "lane-2", barID: 29),
        activeEditor: nil,
        activePane: nil,
        activeLanePaneID: nil,
        pickerLaneID: nil,
        barScrollUnits: 24.95,
        laneScrollUnits: 0.15,
        visibleLaneCount: 4
    )

    static let drumSequencer = ArrangementSkeletonState(
        barCount: 16,
        maxBarCount: 32,
        lanes: assignedPreviewLanes,
        selection: .section(laneID: "lane-1", barID: 1),
        activeEditor: .drums,
        activePane: nil,
        activeLanePaneID: nil,
        pickerLaneID: nil,
        barScrollUnits: 0,
        laneScrollUnits: 0,
        visibleLaneCount: 4
    )

    static let drumSequencerKits = ArrangementSkeletonState(
        barCount: 16,
        maxBarCount: 32,
        lanes: assignedPreviewLanes,
        selection: .section(laneID: "lane-1", barID: 1),
        activeEditor: .drums,
        activePane: nil,
        activeLanePaneID: nil,
        pickerLaneID: nil,
        barScrollUnits: 0,
        laneScrollUnits: 0,
        visibleLaneCount: 4,
        activeDrumOverlay: .kits
    )

    static let drumSequencerPiecePicker = ArrangementSkeletonState(
        barCount: 16,
        maxBarCount: 32,
        lanes: assignedPreviewLanes,
        selection: .section(laneID: "lane-1", barID: 1),
        activeEditor: .drums,
        activePane: nil,
        activeLanePaneID: nil,
        pickerLaneID: nil,
        barScrollUnits: 0,
        laneScrollUnits: 0,
        visibleLaneCount: 4,
        activeDrumOverlay: .piecePicker,
        activeDrumLaneID: nil,
        activeDrumSlotIndex: 3
    )

    static let drumSequencerLaneControls = ArrangementSkeletonState(
        barCount: 16,
        maxBarCount: 32,
        lanes: assignedPreviewLanes,
        selection: .section(laneID: "lane-1", barID: 1),
        activeEditor: .drums,
        activePane: nil,
        activeLanePaneID: nil,
        pickerLaneID: nil,
        barScrollUnits: 0,
        laneScrollUnits: 0,
        visibleLaneCount: 4,
        activeDrumOverlay: nil,
        activeDrumLaneID: "snare",
        activeDrumSlotIndex: nil
    )
}

extension LaneInstrumentOption {
    var laneControlPreset: LaneControlPreset {
        switch self {
        case .drums:
            LaneControlPreset(
                headerTitle: "Drum Bus",
                subtitle: "Punch-focused lane shaping",
                metrics: [
                    LaneControlMetric(title: "Level", value: "-2 dB"),
                    LaneControlMetric(title: "Drive", value: "12%"),
                    LaneControlMetric(title: "Send", value: "AUX 1")
                ],
                sliders: [
                    LaneControlSliderSpec(title: "Level", valueLabel: "-2 dB", progress: 0.62, tint: tint),
                    LaneControlSliderSpec(title: "Balance", valueLabel: "C", progress: 0.50, tint: Color.white.opacity(0.92)),
                    LaneControlSliderSpec(title: "Comp", valueLabel: "28%", progress: 0.28, tint: Color(red: 0.39, green: 0.78, blue: 0.98))
                ],
                fxChips: ["Gate", "Drive", "Comp"],
                activeFXChip: "Comp",
                eqBands: [
                    LaneEQBand(id: "d-low", label: "Low", level: 0.66),
                    LaneEQBand(id: "d-mid", label: "Mid", level: 0.44),
                    LaneEQBand(id: "d-pres", label: "Presence", level: 0.72),
                    LaneEQBand(id: "d-air", label: "Air", level: 0.38)
                ]
            )
        case .bass:
            LaneControlPreset(
                headerTitle: "Bass Lane",
                subtitle: "Weight, width, and movement",
                metrics: [
                    LaneControlMetric(title: "Level", value: "-4 dB"),
                    LaneControlMetric(title: "Filter", value: "Warm"),
                    LaneControlMetric(title: "Send", value: "Delay")
                ],
                sliders: [
                    LaneControlSliderSpec(title: "Level", valueLabel: "-4 dB", progress: 0.58, tint: tint),
                    LaneControlSliderSpec(title: "Balance", valueLabel: "L2", progress: 0.42, tint: Color(red: 0.86, green: 0.90, blue: 1.0)),
                    LaneControlSliderSpec(title: "Width", valueLabel: "18%", progress: 0.18, tint: Color(red: 0.53, green: 0.82, blue: 0.92))
                ],
                fxChips: ["Drive", "Chorus", "Tape"],
                activeFXChip: "Drive",
                eqBands: [
                    LaneEQBand(id: "b-sub", label: "Sub", level: 0.78),
                    LaneEQBand(id: "b-low", label: "Low", level: 0.70),
                    LaneEQBand(id: "b-mid", label: "Mid", level: 0.32),
                    LaneEQBand(id: "b-top", label: "Top", level: 0.22)
                ]
            )
        case .keys:
            LaneControlPreset(
                headerTitle: "Keys Layer",
                subtitle: "Space and shimmer",
                metrics: [
                    LaneControlMetric(title: "Level", value: "-6 dB"),
                    LaneControlMetric(title: "Motion", value: "Slow"),
                    LaneControlMetric(title: "Send", value: "Hall")
                ],
                sliders: [
                    LaneControlSliderSpec(title: "Level", valueLabel: "-6 dB", progress: 0.52, tint: tint),
                    LaneControlSliderSpec(title: "Balance", valueLabel: "R1", progress: 0.56, tint: Color.white.opacity(0.92)),
                    LaneControlSliderSpec(title: "Depth", valueLabel: "46%", progress: 0.46, tint: Color(red: 0.70, green: 0.62, blue: 0.98))
                ],
                fxChips: ["Hall", "Chorus", "Ducker"],
                activeFXChip: "Hall",
                eqBands: [
                    LaneEQBand(id: "k-low", label: "Low", level: 0.26),
                    LaneEQBand(id: "k-body", label: "Body", level: 0.42),
                    LaneEQBand(id: "k-pres", label: "Presence", level: 0.62),
                    LaneEQBand(id: "k-air", label: "Air", level: 0.74)
                ]
            )
        case .sampler:
            LaneControlPreset(
                headerTitle: "Sampler Lane",
                subtitle: "Shape and resample",
                metrics: [
                    LaneControlMetric(title: "Level", value: "-3 dB"),
                    LaneControlMetric(title: "Mode", value: "Slice"),
                    LaneControlMetric(title: "Send", value: "Grain")
                ],
                sliders: [
                    LaneControlSliderSpec(title: "Level", valueLabel: "-3 dB", progress: 0.60, tint: tint),
                    LaneControlSliderSpec(title: "Balance", valueLabel: "C", progress: 0.50, tint: Color.white.opacity(0.92)),
                    LaneControlSliderSpec(title: "Crunch", valueLabel: "34%", progress: 0.34, tint: Color(red: 0.61, green: 0.68, blue: 0.80))
                ],
                fxChips: ["Bits", "Grain", "Width"],
                activeFXChip: "Grain",
                eqBands: [
                    LaneEQBand(id: "s-low", label: "Low", level: 0.40),
                    LaneEQBand(id: "s-mid", label: "Mid", level: 0.56),
                    LaneEQBand(id: "s-high", label: "High", level: 0.64),
                    LaneEQBand(id: "s-air", label: "Air", level: 0.48)
                ]
            )
        case .voice:
            LaneControlPreset(
                headerTitle: "Voice Lane",
                subtitle: "Presence and body",
                metrics: [
                    LaneControlMetric(title: "Level", value: "-5 dB"),
                    LaneControlMetric(title: "Tune", value: "Soft"),
                    LaneControlMetric(title: "Send", value: "Plate")
                ],
                sliders: [
                    LaneControlSliderSpec(title: "Level", valueLabel: "-5 dB", progress: 0.54, tint: tint),
                    LaneControlSliderSpec(title: "Balance", valueLabel: "C", progress: 0.50, tint: Color.white.opacity(0.92)),
                    LaneControlSliderSpec(title: "Air", valueLabel: "42%", progress: 0.42, tint: Color(red: 0.98, green: 0.66, blue: 0.72))
                ],
                fxChips: ["Plate", "Doubler", "Tune"],
                activeFXChip: "Plate",
                eqBands: [
                    LaneEQBand(id: "v-low", label: "Low", level: 0.22),
                    LaneEQBand(id: "v-mid", label: "Mid", level: 0.48),
                    LaneEQBand(id: "v-pres", label: "Presence", level: 0.70),
                    LaneEQBand(id: "v-air", label: "Air", level: 0.76)
                ]
            )
        case .utility:
            LaneControlPreset(
                headerTitle: "Aux Lane",
                subtitle: "Routing and cleanup",
                metrics: [
                    LaneControlMetric(title: "Level", value: "-8 dB"),
                    LaneControlMetric(title: "Mode", value: "Return"),
                    LaneControlMetric(title: "Send", value: "Post")
                ],
                sliders: [
                    LaneControlSliderSpec(title: "Level", valueLabel: "-8 dB", progress: 0.44, tint: tint),
                    LaneControlSliderSpec(title: "Balance", valueLabel: "C", progress: 0.50, tint: Color.white.opacity(0.92)),
                    LaneControlSliderSpec(title: "Width", valueLabel: "64%", progress: 0.64, tint: Color(red: 0.90, green: 0.78, blue: 0.44))
                ],
                fxChips: ["LPF", "Mute", "Width"],
                activeFXChip: "Width",
                eqBands: [
                    LaneEQBand(id: "u-low", label: "Low", level: 0.18),
                    LaneEQBand(id: "u-mid", label: "Mid", level: 0.40),
                    LaneEQBand(id: "u-high", label: "High", level: 0.52),
                    LaneEQBand(id: "u-air", label: "Air", level: 0.60)
                ]
            )
        }
    }
}
