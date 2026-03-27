import SwiftUI
#if os(iOS)
import UIKit
#endif

#if os(iOS)
@MainActor
private func resolvedDrumEditorSafeAreaInsets() -> EdgeInsets {
    let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
    let preferredScene =
        scenes.first(where: { $0.activationState == .foregroundActive }) ??
        scenes.first(where: { $0.activationState == .foregroundInactive }) ??
        scenes.first

    guard let window = preferredScene?.windows.first(where: { $0.isKeyWindow }) ?? preferredScene?.windows.first else {
        return EdgeInsets()
    }

    let insets = window.safeAreaInsets
    return EdgeInsets(top: insets.top, leading: insets.left, bottom: insets.bottom, trailing: insets.right)
}
#else
private func resolvedDrumEditorSafeAreaInsets() -> EdgeInsets {
    EdgeInsets()
}
#endif

private struct DrumSequencerRow: Identifiable {
    let id: String
    let shortCode: String
    let title: String
    let icon: String
    let tint: Color
    let activeSteps: Set<Int>
}

private struct DrumKitPreset: Identifiable {
    let id: String
    let title: String
    let subtitle: String
    let badge: String
    let tint: Color
}

private struct DrumLaneControlMetric {
    let title: String
    let value: String
}

private struct DrumLaneControlSlider {
    let title: String
    let valueLabel: String
    let progress: CGFloat
    let tint: Color
}

private struct DrumLaneControlBand: Identifiable {
    let id: String
    let label: String
    let level: CGFloat
}

private struct DrumLaneControlPreset {
    let headerTitle: String
    let subtitle: String
    let metrics: [DrumLaneControlMetric]
    let sliders: [DrumLaneControlSlider]
    let fxChips: [String]
    let activeFXChip: String
    let eqBands: [DrumLaneControlBand]
}

private struct DrumPaintSession {
    let rowID: String
    let targetState: Bool
    var visitedSteps: Set<Int>
}

private struct DrumSlotFrameKey: PreferenceKey {
    static let defaultValue: [Int: CGRect] = [:]

    static func reduce(value: inout [Int: CGRect], nextValue: () -> [Int: CGRect]) {
        value.merge(nextValue(), uniquingKeysWith: { _, new in new })
    }
}

private struct DrumScrollViewportFrameKey: PreferenceKey {
    static let defaultValue: CGRect = .zero

    static func reduce(value: inout CGRect, nextValue: () -> CGRect) {
        value = nextValue()
    }
}

private struct DrumEditorLayoutMetrics {
    let leadingPadding: CGFloat
    let trailingPadding: CGFloat
    let contentWidth: CGFloat
    let editorWidth: CGFloat
    let gridWidth: CGFloat
    let rowStackHeight: CGFloat
    let scrollBottomClearance: CGFloat
    let kitsPaneWidth: CGFloat
    let kitsPaneHeight: CGFloat
    let piecePickerPaneHeight: CGFloat
    let lanePaneWidth: CGFloat
    let lanePaneHeight: CGFloat

    init(
        geometry: GeometryProxy,
        runtimeInsets: EdgeInsets,
        scale: CGFloat,
        toolbarHeight: CGFloat,
        rowHeight: CGFloat,
        metaWidth: CGFloat,
        rowContentSpacing: CGFloat,
        outerHorizontalPadding: CGFloat,
        railWidth: CGFloat,
        railGap: CGFloat,
        scrollViewportRows: CGFloat,
        totalSlots: Int
    ) {
        let resolvedLeadingInset = max(geometry.safeAreaInsets.leading, runtimeInsets.leading)
        let resolvedTrailingInset = max(geometry.safeAreaInsets.trailing, runtimeInsets.trailing)
        let resolvedBottomInset = max(geometry.safeAreaInsets.bottom, runtimeInsets.bottom)
        let unsafeEdgeIsLeading = resolvedLeadingInset > resolvedTrailingInset

        leadingPadding = outerHorizontalPadding + (unsafeEdgeIsLeading ? max(14, resolvedLeadingInset + 6) : 0)
        trailingPadding = outerHorizontalPadding
        contentWidth = max(320, geometry.size.width - leadingPadding - trailingPadding)
        editorWidth = max(260, contentWidth - railWidth - railGap)
        gridWidth = max(180, editorWidth - metaWidth - rowContentSpacing)
        rowStackHeight = min(
            CGFloat(totalSlots) * rowHeight + CGFloat(max(0, totalSlots - 1)) * (10 * scale),
            rowHeight * scrollViewportRows + (10 * scale * (scrollViewportRows - 1))
        )
        scrollBottomClearance = rowHeight + max(28, resolvedBottomInset + (18 * scale))
        kitsPaneWidth = min(max(220, editorWidth * 0.34), max(232, 270 * scale))
        kitsPaneHeight = min(
            max(208, rowStackHeight + (8 * scale)),
            max(220, geometry.size.height - toolbarHeight - (44 * scale))
        )
        piecePickerPaneHeight = min(
            max(208, rowHeight * 3.3),
            max(224, geometry.size.height - toolbarHeight - max(78, resolvedBottomInset + (52 * scale)))
        )
        lanePaneWidth = min(max(206, editorWidth * 0.32), max(220, 250 * scale))
        lanePaneHeight = min(
            max(224, rowStackHeight + (8 * scale)),
            max(236, geometry.size.height - toolbarHeight - (44 * scale))
        )
    }
}

private struct DrumEditorInteractionState {
    var dragPaintSession: DrumPaintSession?
    var draggedRowID: String?
    var reorderArmedRowID: String?
    var reorderArmGeneration: Int = 0
    var draggedRowTranslationY: CGFloat = 0
    var dragInsertionIndex: Int?
    var dragExactSlotIndex: Int?
    var slotFrames: [Int: CGRect] = [:]
    var scrollViewportFrame: CGRect = .zero
    var autoScrollDirection: Int = 0
    var autoScrollAnchorIndex: Int?
}

private struct DrumLaneListSection<RowContent: View, EmptyContent: View>: View {
    let usesStaticReviewLayout: Bool
    let slotDescriptors: [(index: Int, row: DrumSequencerRow?)]
    let editorWidth: CGFloat
    let gridWidth: CGFloat
    let rowStackHeight: CGFloat
    let scrollBottomClearance: CGFloat
    let slotID: (Int) -> String
    let rowContent: (DrumSequencerRow, Int, CGFloat) -> RowContent
    let emptyContent: (Int, CGFloat) -> EmptyContent

    var body: some View {
        Group {
            if usesStaticReviewLayout {
                VStack(spacing: 10) {
                    slotList
                }
                .frame(width: editorWidth, alignment: .topLeading)
            } else {
                ScrollView(.vertical, showsIndicators: false) {
                    VStack(spacing: 10) {
                        slotList
                    }
                    .padding(.bottom, scrollBottomClearance)
                }
                .background(
                    GeometryReader { proxy in
                        Color.clear.preference(key: DrumScrollViewportFrameKey.self, value: proxy.frame(in: .global))
                    }
                )
                .frame(width: editorWidth, height: rowStackHeight, alignment: .topLeading)
            }
        }
    }

    @ViewBuilder
    private var slotList: some View {
        ForEach(slotDescriptors, id: \.index) { slot in
            if let row = slot.row {
                rowContent(row, slot.index, gridWidth)
                    .id(slotID(slot.index))
            } else {
                emptyContent(slot.index, gridWidth)
                    .id(slotID(slot.index))
            }
        }
    }
}

private struct DrumOverlayPane<Content: View>: View {
    let width: CGFloat
    let height: CGFloat
    let scale: CGFloat
    let content: Content

    init(width: CGFloat, height: CGFloat, scale: CGFloat, @ViewBuilder content: () -> Content) {
        self.width = width
        self.height = height
        self.scale = scale
        self.content = content()
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 12 * scale) {
            content
        }
        .padding(14 * scale)
        .frame(width: width, height: height, alignment: .topLeading)
        .background(
            RoundedRectangle(cornerRadius: 24 * scale, style: .continuous)
                .fill(Color.white.opacity(0.84))
                .overlay(
                    RoundedRectangle(cornerRadius: 24 * scale, style: .continuous)
                        .stroke(Color.white.opacity(0.76), lineWidth: 1)
                )
        )
        .shadow(color: Color.black.opacity(0.10), radius: 24 * scale, x: 0, y: 14 * scale)
    }
}

private struct DrumPaneDismissButton: View {
    let scale: CGFloat
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            Image(systemName: "xmark")
                .font(.system(size: max(9, 10 * scale), weight: .bold))
                .foregroundStyle(Color(red: 0.26, green: 0.31, blue: 0.42))
                .frame(width: max(24, 28 * scale), height: max(24, 28 * scale))
                .background(
                    Circle()
                        .fill(Color.white.opacity(0.82))
                        .overlay(
                            Circle()
                                .stroke(Color.white.opacity(0.72), lineWidth: 1)
                        )
                )
        }
        .buttonStyle(.plain)
    }
}

private struct DrumControlChip: View {
    let title: String
    let active: Bool
    let scale: CGFloat

    var body: some View {
        Text(title)
            .font(.system(size: max(9, 10 * scale), weight: .semibold))
            .foregroundStyle(active ? .white : Color.white.opacity(0.84))
            .padding(.horizontal, 9 * scale)
            .padding(.vertical, 6 * scale)
            .background(
                Capsule(style: .continuous)
                    .fill(active ? Color.white.opacity(0.16) : Color.white.opacity(0.08))
                    .overlay(
                        Capsule(style: .continuous)
                            .stroke(Color.white.opacity(active ? 0.14 : 0.06), lineWidth: 1)
                    )
            )
    }
}

private struct DrumToolbarChip: View {
    let title: String
    let icon: String
    let active: Bool
    let scale: CGFloat

    var body: some View {
        HStack(spacing: 7 * scale) {
            Image(systemName: icon)
                .font(.system(size: max(10, 11 * scale), weight: .semibold))
            Text(title)
                .font(.system(size: max(10, 11 * scale), weight: .semibold))
        }
        .foregroundStyle(active ? .white : Color(red: 0.22, green: 0.27, blue: 0.38))
        .padding(.horizontal, 12 * scale)
        .padding(.vertical, 9 * scale)
        .background(
            Capsule(style: .continuous)
                .fill(active ? Color(red: 0.22, green: 0.27, blue: 0.38) : Color.white.opacity(0.78))
                .overlay(
                    Capsule(style: .continuous)
                        .stroke(Color.white.opacity(active ? 0.10 : 0.60), lineWidth: 1)
                )
        )
    }
}

private struct DrumEditorToolbarView: View {
    let scale: CGFloat
    let height: CGFloat
    let selectedKitTitle: String
    let kitsActive: Bool
    let onClose: () -> Void
    let onToggleKits: () -> Void
    let onClear: () -> Void

    var body: some View {
        ZStack {
            HStack(spacing: 10 * scale) {
                Button(action: onClose) {
                    DrumToolbarChip(title: "Arrangement", icon: "chevron.left", active: true, scale: scale)
                }
                .buttonStyle(.plain)

#if os(iOS)
                Menu {
                    Button(action: onToggleKits) {
                        Label("Kits", systemImage: "square.stack.3d.up.fill")
                    }

                    Button(role: .destructive, action: onClear) {
                        Label("Clear", systemImage: "trash")
                    }
                } label: {
                    DrumToolbarChip(title: "Settings", icon: "slider.horizontal.3", active: kitsActive, scale: scale)
                }
#else
                Button(action: onToggleKits) {
                    DrumToolbarChip(title: "Settings", icon: "slider.horizontal.3", active: kitsActive, scale: scale)
                }
                .buttonStyle(.plain)
#endif

                Spacer(minLength: 0)
            }

            VStack(alignment: .center, spacing: 2 * scale) {
                Text("Loop 1")
                    .font(.system(size: max(16, 18 * scale), weight: .semibold, design: .rounded))
                    .foregroundStyle(Color(red: 0.18, green: 0.22, blue: 0.31))
                Text(selectedKitTitle)
                    .font(.system(size: max(10, 11 * scale), weight: .medium))
                    .foregroundStyle(Color(red: 0.32, green: 0.38, blue: 0.50).opacity(0.72))
            }
        }
        .frame(height: height)
    }
}

private struct DrumDarkDismissButton: View {
    let scale: CGFloat
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            Image(systemName: "xmark")
                .font(.system(size: max(9, 10 * scale), weight: .bold))
                .foregroundStyle(Color.white.opacity(0.82))
                .frame(width: max(24, 28 * scale), height: max(24, 28 * scale))
                .background(
                    Circle()
                        .fill(Color.white.opacity(0.10))
                        .overlay(
                            Circle()
                                .stroke(Color.white.opacity(0.10), lineWidth: 1)
                        )
                )
        }
        .buttonStyle(.plain)
    }
}

private struct DrumLaneControlsHeader: View {
    let row: DrumSequencerRow
    let preset: DrumLaneControlPreset
    let scale: CGFloat
    let onClose: () -> Void

    var body: some View {
        HStack(alignment: .center, spacing: 10 * scale) {
            ZStack {
                Circle()
                    .fill(row.tint.opacity(0.20))
                    .frame(width: max(28, 34 * scale), height: max(28, 34 * scale))
                Image(systemName: row.icon)
                    .font(.system(size: max(11, 13 * scale), weight: .semibold))
                    .foregroundStyle(row.tint)
            }

            VStack(alignment: .leading, spacing: 2 * scale) {
                Text(preset.headerTitle)
                    .font(.system(size: max(13, 14 * scale), weight: .semibold, design: .rounded))
                    .foregroundStyle(.white)
                Text(preset.subtitle)
                    .font(.system(size: max(9, 10 * scale), weight: .medium))
                    .foregroundStyle(Color.white.opacity(0.58))
                    .lineLimit(2)
            }

            Spacer(minLength: 0)

            DrumDarkDismissButton(scale: scale, action: onClose)
        }
    }
}

private enum DrumSequencerFixtures {
    static let defaultRows: [DrumSequencerRow] = [
        DrumSequencerRow(
            id: "kick",
            shortCode: "K",
            title: "Kick",
            icon: "waveform.path.ecg",
            tint: Color(red: 0.34, green: 0.56, blue: 1.0),
            activeSteps: [1, 5, 9, 13]
        ),
        DrumSequencerRow(
            id: "snare",
            shortCode: "S",
            title: "Snare",
            icon: "waveform",
            tint: Color(red: 0.42, green: 0.82, blue: 0.90),
            activeSteps: [5, 13]
        ),
        DrumSequencerRow(
            id: "hat",
            shortCode: "H",
            title: "Hi-Hat",
            icon: "smallcircle.filled.circle",
            tint: Color(red: 0.76, green: 0.63, blue: 1.0),
            activeSteps: [1, 3, 5, 7, 9, 11, 13, 15]
        )
    ]

    static let extraRows: [DrumSequencerRow] = [
        DrumSequencerRow(
            id: "clap",
            shortCode: "C",
            title: "Clap",
            icon: "hands.clap",
            tint: Color(red: 1.0, green: 0.70, blue: 0.44),
            activeSteps: [5, 13]
        ),
        DrumSequencerRow(
            id: "tom",
            shortCode: "T",
            title: "Tom",
            icon: "circle.grid.2x1.fill",
            tint: Color(red: 0.48, green: 0.83, blue: 0.64),
            activeSteps: [4, 12]
        ),
        DrumSequencerRow(
            id: "perc",
            shortCode: "P",
            title: "Perc",
            icon: "sparkles",
            tint: Color(red: 1.0, green: 0.60, blue: 0.76),
            activeSteps: [2, 6, 10, 14]
        ),
        DrumSequencerRow(
            id: "ride",
            shortCode: "R",
            title: "Ride",
            icon: "circle.hexagongrid.fill",
            tint: Color(red: 0.98, green: 0.82, blue: 0.44),
            activeSteps: [4, 8, 12, 16]
        ),
        DrumSequencerRow(
            id: "rim",
            shortCode: "RM",
            title: "Rim",
            icon: "smallcircle.circle.fill",
            tint: Color(red: 0.54, green: 0.74, blue: 1.0),
            activeSteps: [3, 7, 11, 15]
        )
    ]
}

private enum DrumKitFixtures {
    static let presets: [DrumKitPreset] = [
        DrumKitPreset(
            id: "studio-909",
            title: "Studio 909",
            subtitle: "Punchy house backbone with tight transient bite.",
            badge: "Punch",
            tint: Color(red: 0.34, green: 0.56, blue: 1.0)
        ),
        DrumKitPreset(
            id: "velvet-breaks",
            title: "Velvet Breaks",
            subtitle: "Dusty breakbeat kit with softened hats and roomy snares.",
            badge: "Dust",
            tint: Color(red: 0.96, green: 0.68, blue: 0.49)
        ),
        DrumKitPreset(
            id: "neon-trap",
            title: "Neon Trap",
            subtitle: "Bright transient hats with clipped low-end knock.",
            badge: "Sharp",
            tint: Color(red: 0.79, green: 0.59, blue: 0.98)
        ),
        DrumKitPreset(
            id: "deep-house",
            title: "Deep House",
            subtitle: "Round kick, short clap, and restrained top shimmer.",
            badge: "Warm",
            tint: Color(red: 0.42, green: 0.82, blue: 0.90)
        ),
        DrumKitPreset(
            id: "percussion-lab",
            title: "Percussion Lab",
            subtitle: "Hybrid kit built around toms, rims, and tonal hits.",
            badge: "Hybrid",
            tint: Color(red: 0.56, green: 0.79, blue: 0.58)
        )
    ]
}

private extension DrumSequencerRow {
    var laneControlPreset: DrumLaneControlPreset {
        switch id {
        case "kick":
            DrumLaneControlPreset(
                headerTitle: "Kick Lane",
                subtitle: "Low-end punch shaping and bus glue.",
                metrics: [
                    DrumLaneControlMetric(title: "Level", value: "-1 dB"),
                    DrumLaneControlMetric(title: "Tune", value: "-3 st"),
                    DrumLaneControlMetric(title: "Send", value: "Drum Bus")
                ],
                sliders: [
                    DrumLaneControlSlider(title: "Level", valueLabel: "-1 dB", progress: 0.68, tint: tint),
                    DrumLaneControlSlider(title: "Drive", valueLabel: "18%", progress: 0.18, tint: Color(red: 0.53, green: 0.83, blue: 0.98)),
                    DrumLaneControlSlider(title: "Decay", valueLabel: "44%", progress: 0.44, tint: Color.white.opacity(0.94))
                ],
                fxChips: ["Comp", "Drive", "Sub"],
                activeFXChip: "Comp",
                eqBands: [
                    DrumLaneControlBand(id: "low", label: "Low", level: 0.88),
                    DrumLaneControlBand(id: "mid", label: "Punch", level: 0.52),
                    DrumLaneControlBand(id: "air", label: "Air", level: 0.18)
                ]
            )
        case "snare":
            DrumLaneControlPreset(
                headerTitle: "Snare Lane",
                subtitle: "Body, snap, and top-end emphasis.",
                metrics: [
                    DrumLaneControlMetric(title: "Level", value: "-3 dB"),
                    DrumLaneControlMetric(title: "Tone", value: "Bright"),
                    DrumLaneControlMetric(title: "Send", value: "Plate")
                ],
                sliders: [
                    DrumLaneControlSlider(title: "Level", valueLabel: "-3 dB", progress: 0.58, tint: tint),
                    DrumLaneControlSlider(title: "Snap", valueLabel: "36%", progress: 0.36, tint: Color(red: 0.96, green: 0.72, blue: 0.54)),
                    DrumLaneControlSlider(title: "Verb", valueLabel: "22%", progress: 0.22, tint: Color.white.opacity(0.94))
                ],
                fxChips: ["Plate", "Clip", "Width"],
                activeFXChip: "Plate",
                eqBands: [
                    DrumLaneControlBand(id: "low", label: "Body", level: 0.42),
                    DrumLaneControlBand(id: "mid", label: "Crack", level: 0.82),
                    DrumLaneControlBand(id: "air", label: "Air", level: 0.46)
                ]
            )
        case "hat":
            DrumLaneControlPreset(
                headerTitle: "Hi-Hat Lane",
                subtitle: "Transient bite, width, and shimmer.",
                metrics: [
                    DrumLaneControlMetric(title: "Level", value: "-5 dB"),
                    DrumLaneControlMetric(title: "Tone", value: "Tight"),
                    DrumLaneControlMetric(title: "Send", value: "Delay")
                ],
                sliders: [
                    DrumLaneControlSlider(title: "Level", valueLabel: "-5 dB", progress: 0.46, tint: tint),
                    DrumLaneControlSlider(title: "Width", valueLabel: "62%", progress: 0.62, tint: Color(red: 0.72, green: 0.64, blue: 0.98)),
                    DrumLaneControlSlider(title: "Air", valueLabel: "54%", progress: 0.54, tint: Color.white.opacity(0.94))
                ],
                fxChips: ["Delay", "Air", "Gate"],
                activeFXChip: "Air",
                eqBands: [
                    DrumLaneControlBand(id: "low", label: "Low", level: 0.12),
                    DrumLaneControlBand(id: "mid", label: "Edge", level: 0.54),
                    DrumLaneControlBand(id: "air", label: "Shine", level: 0.92)
                ]
            )
        default:
            DrumLaneControlPreset(
                headerTitle: "\(title) Lane",
                subtitle: "Lane shaping and send treatment.",
                metrics: [
                    DrumLaneControlMetric(title: "Level", value: "-4 dB"),
                    DrumLaneControlMetric(title: "Tone", value: "Neutral"),
                    DrumLaneControlMetric(title: "Send", value: "Aux")
                ],
                sliders: [
                    DrumLaneControlSlider(title: "Level", valueLabel: "-4 dB", progress: 0.52, tint: tint),
                    DrumLaneControlSlider(title: "Drive", valueLabel: "24%", progress: 0.24, tint: Color(red: 0.95, green: 0.72, blue: 0.52)),
                    DrumLaneControlSlider(title: "Width", valueLabel: "34%", progress: 0.34, tint: Color.white.opacity(0.94))
                ],
                fxChips: ["Drive", "Plate", "Width"],
                activeFXChip: "Drive",
                eqBands: [
                    DrumLaneControlBand(id: "low", label: "Low", level: 0.38),
                    DrumLaneControlBand(id: "mid", label: "Mid", level: 0.62),
                    DrumLaneControlBand(id: "air", label: "Air", level: 0.34)
                ]
            )
        }
    }
}

struct DrumSequencerEditorView: View {
    let scale: CGFloat
    let usesStaticReviewLayout: Bool
    let initialOverlay: DrumEditorOverlay?
    let initialLaneControlID: String?
    let initialSlotIndex: Int?
    let onClose: () -> Void

    @State private var slotRowIDs: [String?]
    @State private var activeOverlay: DrumEditorOverlay?
    @State private var activeLaneControlID: String?
    @State private var activeSlotIndex: Int?
    @State private var selectedKitID: String
    @State private var rowStepMap: [String: Set<Int>]
    @State private var playheadStep: Int
    @State private var interactionState: DrumEditorInteractionState

    private static func initialStepMap() -> [String: Set<Int>] {
        let rows = DrumSequencerFixtures.defaultRows + DrumSequencerFixtures.extraRows
        return Dictionary(uniqueKeysWithValues: rows.map { ($0.id, $0.activeSteps) })
    }

    private static func initialSlotRowIDs() -> [String?] {
        ["kick", "snare", "hat", nil, nil, nil, nil, nil]
    }

    private var rowHeight: CGFloat { max(72, 84 * scale) }
    private var stepHeight: CGFloat { max(24, 28 * scale) }
    private var stepSpacing: CGFloat { max(5, 6 * scale) }
    private var metaWidth: CGFloat { max(110, 126 * scale) }
    private var toolbarHeight: CGFloat { max(40, 46 * scale) }
    private var rowContentSpacing: CGFloat { 10 * scale }
    private var outerHorizontalPadding: CGFloat { 18 * scale }
    private var railWidth: CGFloat { max(122, 140 * scale) }
    private var railGap: CGFloat { rowContentSpacing * 0.5 }
    private var scrollViewportRows: CGFloat { 4.35 }
    private let totalSlots = 8

    private var allRows: [DrumSequencerRow] {
        DrumSequencerFixtures.defaultRows + DrumSequencerFixtures.extraRows
    }

    private var rowsByID: [String: DrumSequencerRow] {
        Dictionary(uniqueKeysWithValues: allRows.map { ($0.id, $0) })
    }

    private var occupiedRowIDs: [String] {
        slotRowIDs.compactMap { $0 }
    }

    private var slotDescriptors: [(index: Int, row: DrumSequencerRow?)] {
        slotRowIDs.enumerated().map { index, rowID in
            (index, rowID.flatMap { rowsByID[$0] })
        }
    }

    private var selectedKit: DrumKitPreset {
        DrumKitFixtures.presets.first(where: { $0.id == selectedKitID }) ?? DrumKitFixtures.presets[0]
    }

    private var activeLaneRow: DrumSequencerRow? {
        activeLaneControlID.flatMap { rowsByID[$0] }
    }

    private func activeSteps(for rowID: String) -> Set<Int> {
        rowStepMap[rowID] ?? []
    }

    private func slotIndex(for rowID: String) -> Int? {
        slotRowIDs.firstIndex(of: rowID)
    }

    private var availablePieceRows: [DrumSequencerRow] {
        let protectedRowID = activeSlotIndex.flatMap { slotRowIDs[$0] }
        let assignedElsewhere = Set(occupiedRowIDs.filter { $0 != protectedRowID })
        return allRows.filter { !assignedElsewhere.contains($0.id) }
    }

    init(
        scale: CGFloat,
        usesStaticReviewLayout: Bool = false,
        initialOverlay: DrumEditorOverlay? = nil,
        initialLaneControlID: String? = nil,
        initialSlotIndex: Int? = nil,
        onClose: @escaping () -> Void
    ) {
        self.scale = scale
        self.usesStaticReviewLayout = usesStaticReviewLayout
        self.initialOverlay = initialOverlay
        self.initialLaneControlID = initialLaneControlID
        self.initialSlotIndex = initialSlotIndex
        self.onClose = onClose
        _slotRowIDs = State(initialValue: Self.initialSlotRowIDs())
        _activeOverlay = State(initialValue: initialOverlay)
        _activeLaneControlID = State(initialValue: initialLaneControlID)
        _activeSlotIndex = State(initialValue: initialSlotIndex)
        _selectedKitID = State(initialValue: DrumKitFixtures.presets[0].id)
        _rowStepMap = State(initialValue: Self.initialStepMap())
        _playheadStep = State(initialValue: 5)
        _interactionState = State(initialValue: DrumEditorInteractionState())
    }

    var body: some View {
        ScrollViewReader { scrollProxy in
            GeometryReader { geometry in
                let runtimeInsets = resolvedDrumEditorSafeAreaInsets()
                let metrics = DrumEditorLayoutMetrics(
                    geometry: geometry,
                    runtimeInsets: runtimeInsets,
                    scale: scale,
                    toolbarHeight: toolbarHeight,
                    rowHeight: rowHeight,
                    metaWidth: metaWidth,
                    rowContentSpacing: rowContentSpacing,
                    outerHorizontalPadding: outerHorizontalPadding,
                    railWidth: railWidth,
                    railGap: railGap,
                    scrollViewportRows: scrollViewportRows,
                    totalSlots: totalSlots
                )

                editorCanvas(metrics: metrics)
            .animation(.spring(response: 0.34, dampingFraction: 0.86), value: activeOverlay)
            .animation(.spring(response: 0.34, dampingFraction: 0.86), value: activeLaneControlID)
            .onPreferenceChange(DrumSlotFrameKey.self) { interactionState.slotFrames = $0 }
            .onPreferenceChange(DrumScrollViewportFrameKey.self) { interactionState.scrollViewportFrame = $0 }
            .onReceive(Timer.publish(every: 0.42, on: .main, in: .common).autoconnect()) { _ in
                guard !usesStaticReviewLayout else { return }
                playheadStep = playheadStep == 16 ? 1 : playheadStep + 1
            }
            .onReceive(Timer.publish(every: 0.12, on: .main, in: .common).autoconnect()) { _ in
                guard !usesStaticReviewLayout else { return }
                handleLaneDragTick(with: scrollProxy)
            }
            }
        }
    }

    private func editorCanvas(metrics: DrumEditorLayoutMetrics) -> some View {
        ZStack(alignment: .topLeading) {
            VStack(alignment: .leading, spacing: 12 * scale) {
                toolbar

                stepHeader(gridWidth: metrics.gridWidth)

                DrumLaneListSection(
                    usesStaticReviewLayout: usesStaticReviewLayout,
                    slotDescriptors: slotDescriptors,
                    editorWidth: metrics.editorWidth,
                    gridWidth: metrics.gridWidth,
                    rowStackHeight: metrics.rowStackHeight,
                    scrollBottomClearance: metrics.scrollBottomClearance,
                    slotID: slotScrollID(for:),
                    rowContent: { row, slotIndex, gridWidth in
                        sequencerRow(row, slotIndex: slotIndex, gridWidth: gridWidth)
                    },
                    emptyContent: { slotIndex, gridWidth in
                        emptySlotRow(slotIndex: slotIndex, gridWidth: gridWidth)
                    }
                )
            }
            .padding(.leading, metrics.leadingPadding)
            .padding(.trailing, metrics.trailingPadding)
            .padding(.top, 14 * scale)
            .padding(.bottom, 16 * scale)
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)

            overlayHost(metrics: metrics)
        }
    }

    @ViewBuilder
    private func overlayHost(metrics: DrumEditorLayoutMetrics) -> some View {
        if activeOverlay == .kits {
            paneDismissLayer {
                kitsPane(width: metrics.kitsPaneWidth, height: metrics.kitsPaneHeight)
                    .padding(.leading, metrics.leadingPadding)
                    .padding(.top, toolbarHeight + (22 * scale))
            }
            .transition(.move(edge: .leading).combined(with: .opacity))
        } else if activeOverlay == .piecePicker, let activeSlotIndex {
            paneDismissLayer {
                piecePickerPane(for: activeSlotIndex, width: metrics.kitsPaneWidth, height: metrics.piecePickerPaneHeight)
                    .padding(.leading, metrics.leadingPadding)
                    .padding(.top, toolbarHeight + (22 * scale))
            }
            .transition(.move(edge: .leading).combined(with: .opacity))
        } else if let activeLaneRow, let laneSlotIndex = slotIndex(for: activeLaneRow.id) {
            paneDismissLayer {
                laneControlsPane(for: activeLaneRow, slotIndex: laneSlotIndex, width: metrics.lanePaneWidth, height: metrics.lanePaneHeight)
                    .padding(.leading, metrics.leadingPadding)
                    .padding(.top, toolbarHeight + (22 * scale))
            }
            .transition(.move(edge: .leading).combined(with: .opacity))
        }
    }

    private func paneDismissLayer<Pane: View>(@ViewBuilder pane: () -> Pane) -> some View {
        Color.black.opacity(0.001)
            .contentShape(Rectangle())
            .onTapGesture(perform: dismissTransientPane)
            .overlay(alignment: .topLeading) {
                pane()
            }
    }

    private var toolbar: some View {
        DrumEditorToolbarView(
            scale: scale,
            height: toolbarHeight,
            selectedKitTitle: selectedKit.title,
            kitsActive: activeOverlay == .kits,
            onClose: onClose,
            onToggleKits: { toggleOverlay(.kits) },
            onClear: clearPattern
        )
    }

    private func kitsPane(width: CGFloat, height: CGFloat) -> some View {
        DrumOverlayPane(width: width, height: height, scale: scale) {
            HStack(alignment: .top) {
                VStack(alignment: .leading, spacing: 3 * scale) {
                    Text("Drum Kits")
                        .font(.system(size: max(15, 17 * scale), weight: .semibold, design: .rounded))
                        .foregroundStyle(Color(red: 0.18, green: 0.22, blue: 0.31))
                    Text("Swap the loop palette without leaving the sequencer.")
                        .font(.system(size: max(10, 11 * scale), weight: .medium))
                        .foregroundStyle(Color(red: 0.35, green: 0.40, blue: 0.51).opacity(0.82))
                }

                Spacer(minLength: 0)

                DrumPaneDismissButton(scale: scale) { activeOverlay = nil }
            }

            if usesStaticReviewLayout {
                VStack(spacing: 10 * scale) {
                    ForEach(DrumKitFixtures.presets) { kit in
                        Button {
                            selectedKitID = kit.id
                            activeOverlay = nil
                        } label: {
                            kitRow(kit)
                        }
                        .buttonStyle(.plain)
                    }
                }
                .padding(.bottom, 8 * scale)
            } else {
                ScrollView(.vertical, showsIndicators: false) {
                    VStack(spacing: 10 * scale) {
                        ForEach(DrumKitFixtures.presets) { kit in
                            Button {
                                selectedKitID = kit.id
                                activeOverlay = nil
                            } label: {
                                kitRow(kit)
                            }
                            .buttonStyle(.plain)
                        }
                    }
                    .padding(.bottom, 8 * scale)
                }
            }
        }
    }

    private func piecePickerPane(for slotIndex: Int, width: CGFloat, height: CGFloat) -> some View {
        DrumOverlayPane(width: width, height: height, scale: scale) {
            HStack(alignment: .top) {
                VStack(alignment: .leading, spacing: 3 * scale) {
                    Text(slotRowIDs[slotIndex] == nil ? "Add Piece" : "Replace Piece")
                        .font(.system(size: max(15, 17 * scale), weight: .semibold, design: .rounded))
                        .foregroundStyle(Color(red: 0.18, green: 0.22, blue: 0.31))
                    Text("Pick the drum voice that should live in this slot.")
                        .font(.system(size: max(10, 11 * scale), weight: .medium))
                        .foregroundStyle(Color(red: 0.35, green: 0.40, blue: 0.51).opacity(0.82))
                }

                Spacer(minLength: 0)

                DrumPaneDismissButton(scale: scale, action: closePiecePicker)
            }

            Group {
                if usesStaticReviewLayout {
                    piecePickerList(for: slotIndex)
                } else {
                    ScrollView(.vertical, showsIndicators: false) {
                        piecePickerList(for: slotIndex)
                            .padding(.bottom, 18 * scale)
                    }
                }
            }
        }
    }

    private func laneControlsPane(for row: DrumSequencerRow, slotIndex: Int, width: CGFloat, height: CGFloat) -> some View {
        let preset = row.laneControlPreset

        return VStack(alignment: .leading, spacing: 12 * scale) {
            DrumLaneControlsHeader(
                row: row,
                preset: preset,
                scale: scale,
                onClose: { activeLaneControlID = nil }
            )

            HStack(spacing: 8 * scale) {
                ForEach(preset.metrics, id: \.title) { metric in
                    laneMetricCard(metric)
                }
            }

            Group {
                if usesStaticReviewLayout {
                    laneControlsContent(preset, row: row, slotIndex: slotIndex)
                } else {
                    ScrollView(.vertical, showsIndicators: false) {
                        laneControlsContent(preset, row: row, slotIndex: slotIndex)
                            .padding(.bottom, 8 * scale)
                    }
                }
            }
        }
        .padding(14 * scale)
        .frame(width: width, height: height, alignment: .topLeading)
        .background(lanePaneBackground(tint: row.tint))
        .shadow(color: row.tint.opacity(0.16), radius: 20 * scale, x: 0, y: 12 * scale)
    }

    private func laneControlsContent(_ preset: DrumLaneControlPreset, row: DrumSequencerRow, slotIndex: Int) -> some View {
        VStack(alignment: .leading, spacing: 12 * scale) {
            laneManagementRow(row: row, slotIndex: slotIndex)

            ForEach(preset.sliders, id: \.title) { slider in
                laneSlider(slider)
            }

            VStack(alignment: .leading, spacing: 8 * scale) {
                Text("FX")
                    .font(.system(size: max(10, 11 * scale), weight: .semibold))
                    .foregroundStyle(Color.white.opacity(0.60))

                HStack(spacing: 8 * scale) {
                    ForEach(preset.fxChips, id: \.self) { chip in
                        laneChip(chip, active: chip == preset.activeFXChip)
                    }
                }
            }

            laneEQ(preset.eqBands, tint: preset.sliders.first?.tint ?? Color.white)
        }
    }

    private func kitRow(_ kit: DrumKitPreset) -> some View {
        let isSelected = kit.id == selectedKitID

        return HStack(spacing: 10 * scale) {
            RoundedRectangle(cornerRadius: 12 * scale, style: .continuous)
                .fill(
                    LinearGradient(
                        colors: [kit.tint.opacity(0.94), kit.tint.opacity(0.54)],
                        startPoint: .topLeading,
                        endPoint: .bottomTrailing
                    )
                )
                .frame(width: max(34, 42 * scale), height: max(42, 52 * scale))
                .overlay(
                    Text(kit.badge)
                        .font(.system(size: max(8, 9 * scale), weight: .bold, design: .rounded))
                        .foregroundStyle(Color.white.opacity(0.92))
                )

            VStack(alignment: .leading, spacing: 3 * scale) {
                HStack(spacing: 6 * scale) {
                    Text(kit.title)
                        .font(.system(size: max(12, 14 * scale), weight: .semibold, design: .rounded))
                        .foregroundStyle(Color(red: 0.18, green: 0.22, blue: 0.31))

                    Text(kit.badge.uppercased())
                        .font(.system(size: max(8, 9 * scale), weight: .bold, design: .rounded))
                        .foregroundStyle(kit.tint.opacity(0.96))
                        .padding(.horizontal, 6 * scale)
                        .padding(.vertical, 3 * scale)
                        .background(
                            Capsule(style: .continuous)
                                .fill(kit.tint.opacity(0.12))
                        )
                }

                Text(kit.subtitle)
                    .font(.system(size: max(10, 11 * scale), weight: .medium))
                    .foregroundStyle(Color(red: 0.36, green: 0.41, blue: 0.52).opacity(0.86))
                    .lineLimit(2)
            }

            Spacer(minLength: 0)

            if isSelected {
                Image(systemName: "checkmark.circle.fill")
                    .font(.system(size: max(15, 18 * scale), weight: .semibold))
                    .foregroundStyle(kit.tint)
            }
        }
        .padding(.horizontal, 12 * scale)
        .padding(.vertical, 10 * scale)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(
            RoundedRectangle(cornerRadius: 18 * scale, style: .continuous)
                .fill(isSelected ? kit.tint.opacity(0.12) : Color.white.opacity(0.68))
                .overlay(
                    RoundedRectangle(cornerRadius: 18 * scale, style: .continuous)
                        .stroke(isSelected ? kit.tint.opacity(0.48) : Color.white.opacity(0.54), lineWidth: 1)
                )
        )
    }

    private func piecePickerList(for slotIndex: Int) -> some View {
        VStack(spacing: 10 * scale) {
            ForEach(availablePieceRows) { row in
                Button {
                    assignRow(row.id, to: slotIndex)
                } label: {
                    piecePickerRow(row, selected: slotRowIDs[slotIndex] == row.id)
                }
                .buttonStyle(.plain)
            }
        }
    }

    private func piecePickerRow(_ row: DrumSequencerRow, selected: Bool) -> some View {
        HStack(spacing: 10 * scale) {
            ZStack {
                RoundedRectangle(cornerRadius: 12 * scale, style: .continuous)
                    .fill(
                        LinearGradient(
                            colors: [row.tint.opacity(0.94), row.tint.opacity(0.52)],
                            startPoint: .topLeading,
                            endPoint: .bottomTrailing
                        )
                    )
                    .frame(width: max(34, 42 * scale), height: max(42, 52 * scale))

                Image(systemName: row.icon)
                    .font(.system(size: max(11, 13 * scale), weight: .semibold))
                    .foregroundStyle(Color.white.opacity(0.92))
            }

            VStack(alignment: .leading, spacing: 3 * scale) {
                HStack(spacing: 6 * scale) {
                    Text(row.title)
                        .font(.system(size: max(12, 14 * scale), weight: .semibold, design: .rounded))
                        .foregroundStyle(Color(red: 0.18, green: 0.22, blue: 0.31))

                    Text(row.shortCode)
                        .font(.system(size: max(8, 9 * scale), weight: .bold, design: .rounded))
                        .foregroundStyle(row.tint.opacity(0.96))
                        .padding(.horizontal, 6 * scale)
                        .padding(.vertical, 3 * scale)
                        .background(
                            Capsule(style: .continuous)
                                .fill(row.tint.opacity(0.12))
                        )
                }

                Text("Place \(row.title.lowercased()) on its own editable step lane.")
                    .font(.system(size: max(10, 11 * scale), weight: .medium))
                    .foregroundStyle(Color(red: 0.36, green: 0.41, blue: 0.52).opacity(0.86))
                    .lineLimit(2)
            }

            Spacer(minLength: 0)

            if selected {
                Image(systemName: "checkmark.circle.fill")
                    .font(.system(size: max(15, 18 * scale), weight: .semibold))
                    .foregroundStyle(row.tint)
            }
        }
        .padding(.horizontal, 12 * scale)
        .padding(.vertical, 10 * scale)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(
            RoundedRectangle(cornerRadius: 18 * scale, style: .continuous)
                .fill(selected ? row.tint.opacity(0.12) : Color.white.opacity(0.68))
                .overlay(
                    RoundedRectangle(cornerRadius: 18 * scale, style: .continuous)
                        .stroke(selected ? row.tint.opacity(0.48) : Color.white.opacity(0.54), lineWidth: 1)
                )
        )
    }

    private func stepHeader(gridWidth: CGFloat) -> some View {
        HStack(spacing: rowContentSpacing) {
            Color.clear
                .frame(width: metaWidth, height: max(16, 18 * scale))

            ZStack(alignment: .leading) {
                playheadMarker(
                    slotWidth: stepSlotWidth(for: gridWidth, horizontalInset: 0),
                    horizontalInset: 0,
                    markerWidth: max(14, stepSlotWidth(for: gridWidth, horizontalInset: 0) * 0.62),
                    markerHeight: max(18, 24 * scale),
                    color: Color(red: 0.27, green: 0.48, blue: 0.93).opacity(0.14)
                )

                HStack(spacing: stepSpacing) {
                    ForEach(1...16, id: \.self) { step in
                        Text("\(step)")
                            .font(.system(size: max(8, 9 * scale), weight: .semibold, design: .rounded))
                            .foregroundStyle(step > 12 ? Color.secondary.opacity(0.45) : Color.secondary.opacity(playheadStep == step ? 0.95 : 0.75))
                            .frame(maxWidth: .infinity, alignment: .center)
                    }
                }
            }
            .frame(width: gridWidth)
        }
    }

    private func sequencerRow(_ row: DrumSequencerRow, slotIndex: Int, gridWidth: CGFloat) -> some View {
        sequencerRowBody(row, slotIndex: slotIndex, gridWidth: gridWidth)
    }

    private func emptySlotRow(slotIndex: Int, gridWidth: CGFloat) -> some View {
        emptySlotRowBody(slotIndex: slotIndex, gridWidth: gridWidth)
    }

    private func sequencerRowBody(_ row: DrumSequencerRow, slotIndex: Int, gridWidth: CGFloat) -> some View {
        HStack(spacing: rowContentSpacing) {
            rowMetaCard(row)

            ZStack {
                HStack(spacing: stepSpacing) {
                    ForEach(1...16, id: \.self) { step in
                        stepCell(step, row: row)
                    }
                }
            }
            .padding(.horizontal, 10 * scale)
            .frame(width: gridWidth, height: rowHeight)
            .frame(height: rowHeight)
            .contentShape(Rectangle())
            .simultaneousGesture(stepTapGesture(for: row, gridWidth: gridWidth))
            .simultaneousGesture(stepPaintGesture(for: row, gridWidth: gridWidth))
            .background(
                RoundedRectangle(cornerRadius: 22 * scale, style: .continuous)
                    .fill(row.tint.opacity(0.12))
                    .overlay(
                        RoundedRectangle(cornerRadius: 22 * scale, style: .continuous)
                            .stroke(row.tint.opacity(0.20), lineWidth: 1)
                    )
            )
        }
        .overlay(alignment: .top) {
            if interactionState.dragInsertionIndex == slotIndex {
                insertionGuideLine()
                    .offset(y: -2 * scale)
            }
        }
        .overlay(alignment: .bottom) {
            if interactionState.dragInsertionIndex == slotIndex + 1 {
                insertionGuideLine()
                    .offset(y: 2 * scale)
            }
        }
        .background(slotFrameReporter(slotIndex: slotIndex))
    }

    private func emptySlotRowBody(slotIndex: Int, gridWidth: CGFloat) -> some View {
        HStack(spacing: rowContentSpacing) {
            Button {
                openPiecePicker(for: slotIndex)
            } label: {
                placeholderMeta(
                    title: "Kit",
                    icon: "plus",
                    active: true
                )
            }
            .buttonStyle(.plain)

            HStack {
                Text("Reserved kit-piece slot.")
                    .font(.system(size: max(12, 13 * scale), weight: .medium))
                    .foregroundStyle(Color(red: 0.34, green: 0.39, blue: 0.50).opacity(0.86))
                    .padding(.horizontal, 14 * scale)
                Spacer(minLength: 0)
            }
            .frame(width: gridWidth, height: rowHeight)
            .background(
                RoundedRectangle(cornerRadius: 22 * scale, style: .continuous)
                    .fill(Color.white.opacity(0.24))
                    .overlay(
                        RoundedRectangle(cornerRadius: 22 * scale, style: .continuous)
                            .stroke(
                                Color.white.opacity(0.34),
                                style: StrokeStyle(lineWidth: 1, dash: [6, 4])
                            )
                    )
            )
        }
        .overlay(alignment: .top) {
            if interactionState.dragInsertionIndex == slotIndex {
                insertionGuideLine()
                    .offset(y: -2 * scale)
            }
        }
        .background(slotFrameReporter(slotIndex: slotIndex))
    }

    private func placeholderMeta(title: String, icon: String, active: Bool) -> some View {
        HStack(spacing: 10 * scale) {
            ZStack {
                Circle()
                    .fill(Color.white.opacity(active ? 0.82 : 0.56))
                    .frame(width: max(28, 34 * scale), height: max(28, 34 * scale))
                Image(systemName: icon)
                    .font(.system(size: max(11, 13 * scale), weight: .bold))
                    .foregroundStyle(Color(red: 0.31, green: 0.39, blue: 0.55).opacity(active ? 1.0 : 0.72))
            }

            VStack(alignment: .leading, spacing: 2 * scale) {
                Text("KIT")
                    .font(.system(size: max(9, 10 * scale), weight: .bold, design: .rounded))
                    .foregroundStyle(Color(red: 0.30, green: 0.36, blue: 0.48).opacity(0.78))
                Text(title)
                    .font(.system(size: max(13, 15 * scale), weight: .semibold, design: .rounded))
                    .foregroundStyle(Color(red: 0.18, green: 0.22, blue: 0.31).opacity(active ? 1.0 : 0.72))
            }

            Spacer(minLength: 0)
        }
        .padding(.horizontal, 12 * scale)
        .frame(width: metaWidth, height: rowHeight)
        .background(
            RoundedRectangle(cornerRadius: 22 * scale, style: .continuous)
                .fill(Color.white.opacity(active ? 0.74 : 0.40))
                .overlay(
                    RoundedRectangle(cornerRadius: 22 * scale, style: .continuous)
                        .stroke(
                            Color.white.opacity(active ? 0.82 : 0.42),
                            style: StrokeStyle(lineWidth: 1, dash: active ? [6, 4] : [4, 4])
                        )
                )
        )
    }

    private func rowMeta(_ row: DrumSequencerRow, active: Bool) -> some View {
        HStack(spacing: 10 * scale) {
            ZStack {
                Circle()
                    .fill(row.tint.opacity(0.18))
                    .frame(width: max(28, 34 * scale), height: max(28, 34 * scale))
                Image(systemName: row.icon)
                    .font(.system(size: max(11, 13 * scale), weight: .semibold))
                    .foregroundStyle(row.tint)
            }
            .overlay {
                if interactionState.reorderArmedRowID == row.id || interactionState.draggedRowID == row.id {
                    Circle()
                        .stroke(row.tint.opacity(0.94), lineWidth: max(2, 2.5 * scale))
                        .padding(-4 * scale)
                        .shadow(color: row.tint.opacity(0.24), radius: 8 * scale, x: 0, y: 0)
                }
            }

            VStack(alignment: .leading, spacing: 2 * scale) {
                Text(row.shortCode)
                    .font(.system(size: max(9, 10 * scale), weight: .bold, design: .rounded))
                    .foregroundStyle(Color(red: 0.30, green: 0.36, blue: 0.48).opacity(0.78))
                Text(row.title)
                    .font(.system(size: max(13, 15 * scale), weight: .semibold, design: .rounded))
                    .foregroundStyle(Color(red: 0.18, green: 0.22, blue: 0.31))
            }

            Spacer(minLength: 0)
        }
        .padding(.horizontal, 12 * scale)
        .frame(width: metaWidth, height: rowHeight)
        .background(
            RoundedRectangle(cornerRadius: 22 * scale, style: .continuous)
                .fill(active ? row.tint.opacity(0.18) : Color.white.opacity(0.82))
                .overlay(
                    RoundedRectangle(cornerRadius: 22 * scale, style: .continuous)
                        .stroke(active ? row.tint.opacity(0.40) : Color.white.opacity(0.68), lineWidth: 1)
                )
        )
    }

    @ViewBuilder
    private func rowMetaCard(_ row: DrumSequencerRow) -> some View {
        if usesStaticReviewLayout {
            rowMeta(row, active: activeLaneControlID == row.id)
                .contentShape(Rectangle())
                .onTapGesture {
                    toggleLaneControls(for: row.id)
                }
        } else {
            rowMeta(row, active: activeLaneControlID == row.id)
                .opacity(interactionState.draggedRowID == row.id ? 0.72 : 1.0)
                .scaleEffect(interactionState.draggedRowID == row.id ? 1.01 : 1.0)
                .contentShape(Rectangle())
                .onTapGesture {
                    guard interactionState.draggedRowID == nil, interactionState.reorderArmedRowID == nil else { return }
                    toggleLaneControls(for: row.id)
                }
                .simultaneousGesture(reorderArmGesture(for: row.id))
                .simultaneousGesture(reorderDragGesture(for: row.id))
        }
    }

    private func reorderArmGesture(for rowID: String) -> some Gesture {
        LongPressGesture(minimumDuration: 0.24)
            .onEnded { _ in
                armLaneReorder(for: rowID)
            }
    }

    private func reorderDragGesture(for rowID: String) -> some Gesture {
        DragGesture(minimumDistance: max(2, 4 * scale), coordinateSpace: .local)
            .onChanged { value in
                guard interactionState.reorderArmedRowID == rowID else { return }
                handleLaneDragChange(rowID: rowID, translationHeight: value.translation.height)
            }
            .onEnded { value in
                guard interactionState.reorderArmedRowID == rowID else {
                    clearLaneDragState()
                    return
                }
                handleLaneDragChange(rowID: rowID, translationHeight: value.translation.height)
                if abs(value.translation.height) > max(6, 8 * scale) {
                    finishLaneDrag(rowID: rowID)
                } else {
                    clearLaneDragState()
                }
            }
    }

    private func insertionGuideLine() -> some View {
        Capsule(style: .continuous)
            .fill(Color(red: 0.27, green: 0.48, blue: 0.93).opacity(0.96))
            .frame(height: max(3, 4 * scale))
            .padding(.horizontal, 8 * scale)
            .shadow(color: Color(red: 0.27, green: 0.48, blue: 0.93).opacity(0.22), radius: 8 * scale, x: 0, y: 0)
    }

    private func slotFrameReporter(slotIndex: Int) -> some View {
        GeometryReader { proxy in
            Color.clear.preference(key: DrumSlotFrameKey.self, value: [slotIndex: proxy.frame(in: .global)])
        }
    }

    private func stepCell(_ step: Int, row: DrumSequencerRow) -> some View {
        let isActive = activeSteps(for: row.id).contains(step)
        let isDisabled = step > 12
        let isPlayhead = playheadStep == step
        let baseFill: Color = {
            if isDisabled {
                return Color.white.opacity(0.24)
            }
            if isActive {
                return row.tint.opacity(0.92)
            }
            return Color.white.opacity(0.72)
        }()

        let labelColor: Color = {
            if isDisabled {
                return Color.secondary.opacity(0.36)
            }
            return isActive ? Color.white.opacity(0.94) : Color.secondary.opacity(0.72)
        }()

        return ZStack {
            if isPlayhead {
                RoundedRectangle(cornerRadius: 16 * scale, style: .continuous)
                    .fill(row.tint.opacity(isDisabled ? 0.18 : 0.22))
                    .overlay(
                        RoundedRectangle(cornerRadius: 16 * scale, style: .continuous)
                            .stroke(row.tint.opacity(isDisabled ? 0.40 : 0.58), lineWidth: 1.2)
                    )
                    .shadow(color: row.tint.opacity(0.20), radius: 8 * scale, x: 0, y: 0)
                    .padding(.horizontal, -5 * scale)
                    .padding(.vertical, -5 * scale)
            }

            RoundedRectangle(cornerRadius: 12 * scale, style: .continuous)
                .fill(baseFill)
                .overlay(
                    RoundedRectangle(cornerRadius: 12 * scale, style: .continuous)
                        .stroke(
                            isDisabled ? Color.white.opacity(0.18) : (isActive ? row.tint.opacity(0.98) : Color.white.opacity(0.74)),
                            style: StrokeStyle(lineWidth: 1, dash: isActive || isDisabled ? [] : [4, 3])
                        )
                )
                .overlay(
                    Text("\(step)")
                        .font(.system(size: max(9, 10 * scale), weight: .semibold, design: .rounded))
                        .foregroundStyle(labelColor)
                )
        }
        .frame(maxWidth: .infinity)
        .frame(height: stepHeight)
    }

    private func stepSlotWidth(for gridWidth: CGFloat, horizontalInset: CGFloat) -> CGFloat {
        let innerWidth = max(80, gridWidth - (horizontalInset * 2))
        let totalSpacing = stepSpacing * 15
        return max(14, (innerWidth - totalSpacing) / 16)
    }

    private func playheadMarker(
        slotWidth: CGFloat,
        horizontalInset: CGFloat,
        markerWidth: CGFloat,
        markerHeight: CGFloat,
        color: Color
    ) -> some View {
        let offset = horizontalInset + CGFloat(playheadStep - 1) * (slotWidth + stepSpacing) + ((slotWidth - markerWidth) * 0.5)

        return RoundedRectangle(cornerRadius: 12 * scale, style: .continuous)
            .fill(color)
            .frame(width: markerWidth, height: markerHeight)
            .offset(x: offset)
    }

    private func stepTapGesture(for row: DrumSequencerRow, gridWidth: CGFloat) -> some Gesture {
        SpatialTapGesture()
            .onEnded { value in
                handlePaintTap(rowID: row.id, locationX: value.location.x, gridWidth: gridWidth)
            }
    }

    private func stepPaintGesture(for row: DrumSequencerRow, gridWidth: CGFloat) -> some Gesture {
        DragGesture(minimumDistance: max(14, 18 * scale), coordinateSpace: .local)
            .onChanged { value in
                guard isPrimarilyHorizontalDrag(value.translation) else {
                    interactionState.dragPaintSession = nil
                    return
                }
                handlePaintChange(rowID: row.id, locationX: value.location.x, gridWidth: gridWidth)
            }
            .onEnded { _ in
                interactionState.dragPaintSession = nil
            }
    }

    private func handlePaintTap(rowID: String, locationX: CGFloat, gridWidth: CGFloat) {
        guard let step = resolvedStep(at: locationX, gridWidth: gridWidth), step <= 12 else { return }
        setStep(rowID: rowID, step: step, isActive: !activeSteps(for: rowID).contains(step))
    }

    private func isPrimarilyHorizontalDrag(_ translation: CGSize) -> Bool {
        abs(translation.width) > max(abs(translation.height) * 1.15, 10)
    }

    private func handlePaintChange(rowID: String, locationX: CGFloat, gridWidth: CGFloat) {
        guard let step = resolvedStep(at: locationX, gridWidth: gridWidth), step <= 12 else { return }

        if interactionState.dragPaintSession?.rowID != rowID || interactionState.dragPaintSession == nil {
            let targetState = !activeSteps(for: rowID).contains(step)
            interactionState.dragPaintSession = DrumPaintSession(rowID: rowID, targetState: targetState, visitedSteps: [])
        }

        guard var session = interactionState.dragPaintSession, session.rowID == rowID else { return }
        guard !session.visitedSteps.contains(step) else { return }

        session.visitedSteps.insert(step)
        interactionState.dragPaintSession = session
        setStep(rowID: rowID, step: step, isActive: session.targetState)
    }

    private func resolvedStep(at locationX: CGFloat, gridWidth: CGFloat) -> Int? {
        let innerOrigin = 10 * scale
        let innerWidth = max(80, gridWidth - (20 * scale))
        let localX = min(max(locationX - innerOrigin, 0), innerWidth)
        let stride = stepSlotWidth(for: gridWidth, horizontalInset: innerOrigin) + stepSpacing
        guard stride > 0 else { return nil }
        let rawIndex = Int(floor(localX / stride))
        let step = rawIndex + 1
        guard (1...16).contains(step) else { return nil }
        return step
    }

    private func setStep(rowID: String, step: Int, isActive: Bool) {
        var next = activeSteps(for: rowID)
        if isActive {
            next.insert(step)
        } else {
            next.remove(step)
        }
        rowStepMap[rowID] = next
    }

    private func clearPattern() {
        slotRowIDs = Self.initialSlotRowIDs()
        rowStepMap = Self.initialStepMap()
        dismissTransientPane()
        clearLaneDragState()
    }

    private func toggleOverlay(_ overlay: DrumEditorOverlay) {
        clearLaneDragState()
        activeOverlay = activeOverlay == overlay ? nil : overlay
        activeSlotIndex = nil
        if activeOverlay != nil {
            activeLaneControlID = nil
        }
    }

    private func openPiecePicker(for slotIndex: Int) {
        clearLaneDragState()
        activeSlotIndex = slotIndex
        activeOverlay = .piecePicker
        activeLaneControlID = nil
    }

    private func closePiecePicker() {
        clearLaneDragState()
        activeOverlay = nil
        activeSlotIndex = nil
    }

    private func dismissTransientPane() {
        clearLaneDragState()
        activeOverlay = nil
        activeSlotIndex = nil
        activeLaneControlID = nil
    }

    private func toggleLaneControls(for rowID: String) {
        clearLaneDragState()
        activeOverlay = nil
        activeSlotIndex = nil
        activeLaneControlID = activeLaneControlID == rowID ? nil : rowID
    }

    private func assignRow(_ rowID: String, to slotIndex: Int) {
        let sourceSlotIndex = self.slotIndex(for: rowID)
        var next = slotRowIDs
        if let sourceSlotIndex, sourceSlotIndex != slotIndex {
            next[sourceSlotIndex] = nil
        }
        next[slotIndex] = rowID
        slotRowIDs = next
        activeOverlay = nil
        activeSlotIndex = nil
        activeLaneControlID = rowID
        clearLaneDragState()
    }

    private func armLaneReorder(for rowID: String) {
        interactionState.reorderArmedRowID = rowID
        interactionState.reorderArmGeneration += 1
        let generation = interactionState.reorderArmGeneration

        Task { @MainActor in
            try? await Task.sleep(for: .milliseconds(700))
            guard interactionState.reorderArmGeneration == generation,
                  interactionState.reorderArmedRowID == rowID,
                  interactionState.draggedRowID == nil else {
                return
            }
            clearLaneDragState()
        }
    }

    @discardableResult
    private func reorderRow(_ rowID: String, to insertionIndex: Int) -> Bool {
        guard let sourceSlotIndex = slotRowIDs.firstIndex(of: rowID) else { return false }
        let clampedInsertionIndex = min(max(insertionIndex, 0), totalSlots)
        guard !(clampedInsertionIndex == sourceSlotIndex || clampedInsertionIndex == sourceSlotIndex + 1) else { return false }

        var next = slotRowIDs
        let movingRowID = rowID

        if let exactSlotIndex = interactionState.dragExactSlotIndex,
           exactSlotIndex != sourceSlotIndex,
           slotRowIDs[exactSlotIndex] == nil
        {
            next[sourceSlotIndex] = nil
            next[exactSlotIndex] = movingRowID
            slotRowIDs = next
            return true
        }

        next[sourceSlotIndex] = nil

        if clampedInsertionIndex <= sourceSlotIndex {
            for index in stride(from: sourceSlotIndex, to: clampedInsertionIndex, by: -1) {
                next[index] = next[index - 1]
            }
            next[clampedInsertionIndex] = movingRowID
        } else {
            let destinationIndex = min(max(clampedInsertionIndex - 1, 0), totalSlots - 1)
            for index in sourceSlotIndex..<destinationIndex {
                next[index] = next[index + 1]
            }
            next[destinationIndex] = movingRowID
        }

        slotRowIDs = next
        return true
    }

    private func removeRow(from slotIndex: Int) {
        guard slotRowIDs[slotIndex] != nil else { return }
        var next = slotRowIDs
        next[slotIndex] = nil
        slotRowIDs = next
        activeLaneControlID = nil
        clearLaneDragState()
    }

    private func slotScrollID(for slotIndex: Int) -> String {
        "drum-slot-\(slotIndex)"
    }

    private func clearLaneDragState() {
        interactionState.reorderArmGeneration += 1
        interactionState.draggedRowID = nil
        interactionState.reorderArmedRowID = nil
        interactionState.draggedRowTranslationY = 0
        interactionState.dragInsertionIndex = nil
        interactionState.dragExactSlotIndex = nil
        interactionState.autoScrollDirection = 0
        interactionState.autoScrollAnchorIndex = nil
    }

    private func handleLaneDragChange(rowID: String, translationHeight: CGFloat) {
        guard let sourceSlotIndex = slotIndex(for: rowID), let sourceFrame = interactionState.slotFrames[sourceSlotIndex] else { return }

        interactionState.draggedRowID = rowID
        interactionState.draggedRowTranslationY = translationHeight

        let dragY = sourceFrame.midY + translationHeight
        let target = resolvedDropTarget(for: rowID, dragY: dragY)
        interactionState.dragInsertionIndex = target.guideIndex
        interactionState.dragExactSlotIndex = target.exactSlotIndex
        interactionState.autoScrollAnchorIndex = interactionState.dragInsertionIndex ?? sourceSlotIndex
        updateAutoscrollDirection(for: dragY)
    }

    private func finishLaneDrag(rowID: String) {
        defer { clearLaneDragState() }
        guard interactionState.draggedRowID == rowID else { return }
        guard let dragInsertionIndex = interactionState.dragInsertionIndex else { return }
        _ = reorderRow(rowID, to: dragInsertionIndex)
    }

    private func handleLaneDragTick(with scrollProxy: ScrollViewProxy) {
        guard let draggedRowID = interactionState.draggedRowID else { return }

        if interactionState.autoScrollDirection != 0, let autoScrollAnchorIndex = interactionState.autoScrollAnchorIndex {
            let nextIndex = min(max(autoScrollAnchorIndex + interactionState.autoScrollDirection, 0), totalSlots - 1)
            if nextIndex != autoScrollAnchorIndex {
                interactionState.autoScrollAnchorIndex = nextIndex
                withAnimation(.linear(duration: 0.12)) {
                    scrollProxy.scrollTo(
                        slotScrollID(for: nextIndex),
                        anchor: interactionState.autoScrollDirection > 0 ? .bottom : .top
                    )
                }
            }
        }

        handleLaneDragChange(rowID: draggedRowID, translationHeight: interactionState.draggedRowTranslationY)
    }

    private func updateAutoscrollDirection(for dragY: CGFloat) {
        guard interactionState.scrollViewportFrame != .zero else {
            interactionState.autoScrollDirection = 0
            return
        }

        let threshold = min(max(42, rowHeight * 0.55), max(48, interactionState.scrollViewportFrame.height * 0.22))
        if dragY > interactionState.scrollViewportFrame.maxY - threshold {
            interactionState.autoScrollDirection = 1
        } else if dragY < interactionState.scrollViewportFrame.minY + threshold {
            interactionState.autoScrollDirection = -1
        } else {
            interactionState.autoScrollDirection = 0
        }
    }

    private func resolvedDropTarget(for rowID: String, dragY: CGFloat) -> (guideIndex: Int?, exactSlotIndex: Int?) {
        let sortedSlots = slotDescriptors.sorted { $0.index < $1.index }

        for slot in sortedSlots {
            guard let frame = interactionState.slotFrames[slot.index] else { continue }
            guard dragY >= frame.minY && dragY <= frame.maxY else { continue }

            if slot.row == nil {
                return (slot.index, slot.index)
            }

            if slot.row?.id == rowID {
                return (dragY < frame.midY ? slot.index : min(slot.index + 1, totalSlots), nil)
            }

            return (dragY < frame.midY ? slot.index : min(slot.index + 1, totalSlots), nil)
        }

        if let firstFrame = interactionState.slotFrames[0], dragY < firstFrame.minY {
            return (0, nil)
        }

        if let lastFrame = interactionState.slotFrames[totalSlots - 1], dragY > lastFrame.maxY {
            let exactSlotIndex = slotRowIDs[totalSlots - 1] == nil ? totalSlots - 1 : nil
            return (totalSlots, exactSlotIndex)
        }

        return (nil, nil)
    }

    private func laneMetricCard(_ metric: DrumLaneControlMetric) -> some View {
        VStack(alignment: .leading, spacing: 5 * scale) {
            Text(metric.title)
                .font(.system(size: max(9, 10 * scale), weight: .medium))
                .foregroundStyle(Color.white.opacity(0.54))
                .lineLimit(1)
            Text(metric.value)
                .font(.system(size: max(11, 12 * scale), weight: .semibold))
                .foregroundStyle(.white)
                .lineLimit(1)
        }
        .padding(.horizontal, 10 * scale)
        .padding(.vertical, 8 * scale)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(
            RoundedRectangle(cornerRadius: 16 * scale, style: .continuous)
                .fill(Color.white.opacity(0.08))
        )
    }

    private func laneSlider(_ slider: DrumLaneControlSlider) -> some View {
        VStack(alignment: .leading, spacing: 5 * scale) {
            HStack {
                Text(slider.title)
                    .font(.system(size: max(9, 10 * scale), weight: .semibold))
                    .foregroundStyle(Color.white.opacity(0.58))
                Spacer()
                Text(slider.valueLabel)
                    .font(.system(size: max(10, 11 * scale), weight: .semibold))
                    .foregroundStyle(.white.opacity(0.92))
            }

            ZStack(alignment: .leading) {
                Capsule(style: .continuous)
                    .fill(Color.white.opacity(0.10))
                    .frame(height: max(8, 9 * scale))

                Capsule(style: .continuous)
                    .fill(
                        LinearGradient(
                            colors: [slider.tint.opacity(0.96), slider.tint.opacity(0.68)],
                            startPoint: .leading,
                            endPoint: .trailing
                        )
                    )
                    .frame(width: max(12, slider.progress * max(72, 94 * scale)), height: max(8, 9 * scale))

                Circle()
                    .fill(Color.white.opacity(0.96))
                    .frame(width: max(10, 12 * scale), height: max(10, 12 * scale))
                    .offset(x: max(0, slider.progress * max(72, 94 * scale) - max(5, 6 * scale)))
            }
        }
    }

    private func laneChip(_ title: String, active: Bool) -> some View {
        DrumControlChip(title: title, active: active, scale: scale)
    }

    private func laneEQ(_ bands: [DrumLaneControlBand], tint: Color) -> some View {
        VStack(alignment: .leading, spacing: 6 * scale) {
            HStack {
                Text("EQ")
                    .font(.system(size: max(10, 11 * scale), weight: .semibold))
                    .foregroundStyle(Color.white.opacity(0.60))
                Spacer()
                Text("Low · Mid · Air")
                    .font(.system(size: max(8, 9 * scale), weight: .medium))
                    .foregroundStyle(Color.white.opacity(0.42))
            }

            HStack(alignment: .bottom, spacing: 8 * scale) {
                ForEach(bands) { band in
                    VStack(spacing: 4 * scale) {
                        RoundedRectangle(cornerRadius: 4 * scale, style: .continuous)
                            .fill(tint.opacity(0.90))
                            .frame(width: max(10, 12 * scale), height: max(24, 38 * scale) * band.level)

                        Text(band.label)
                            .font(.system(size: max(7, 8 * scale), weight: .semibold))
                            .foregroundStyle(Color.white.opacity(0.48))
                    }
                }
            }
            .frame(height: max(42, 56 * scale), alignment: .bottom)
        }
    }

    private func laneManagementRow(row: DrumSequencerRow, slotIndex: Int) -> some View {
        VStack(alignment: .leading, spacing: 8 * scale) {
            HStack {
                Text("Lane")
                    .font(.system(size: max(10, 11 * scale), weight: .semibold))
                    .foregroundStyle(Color.white.opacity(0.60))
                Spacer()
                Text("Slot \(slotIndex + 1)")
                    .font(.system(size: max(8, 9 * scale), weight: .medium))
                    .foregroundStyle(Color.white.opacity(0.42))
            }

            HStack(spacing: 8 * scale) {
                Button {
                    openPiecePicker(for: slotIndex)
                } label: {
                    laneManagementChip("Replace", icon: "arrow.triangle.2.circlepath", active: true)
                }
                .buttonStyle(.plain)

                Button(role: .destructive) {
                    removeRow(from: slotIndex)
                } label: {
                    laneManagementChip("Remove", icon: "trash", active: false)
                }
                .buttonStyle(.plain)
            }

            Text("Drag the lane card itself to reorder the occupied kit stack.")
                .font(.system(size: max(8, 9 * scale), weight: .medium))
                .foregroundStyle(Color.white.opacity(0.42))
        }
    }

    private func laneManagementChip(_ title: String, icon: String, active: Bool) -> some View {
        HStack(spacing: 6 * scale) {
            Image(systemName: icon)
                .font(.system(size: max(8, 9 * scale), weight: .semibold))
            Text(title)
                .font(.system(size: max(9, 10 * scale), weight: .semibold))
        }
        .foregroundStyle(.white.opacity(active ? 0.94 : 0.86))
        .padding(.horizontal, 10 * scale)
        .padding(.vertical, 7 * scale)
        .background(
            Capsule(style: .continuous)
                .fill(Color.white.opacity(active ? 0.14 : 0.08))
                .overlay(
                    Capsule(style: .continuous)
                        .stroke(Color.white.opacity(active ? 0.18 : 0.10), lineWidth: 1)
                )
        )
    }

    private func lanePaneBackground(tint: Color) -> some View {
        RoundedRectangle(cornerRadius: 24 * scale, style: .continuous)
            .fill(
                LinearGradient(
                    colors: [
                        Color(red: 0.22, green: 0.25, blue: 0.33).opacity(0.96),
                        Color(red: 0.15, green: 0.17, blue: 0.24).opacity(0.95),
                        tint.opacity(0.24)
                    ],
                    startPoint: .topLeading,
                    endPoint: .bottomTrailing
                )
            )
            .overlay(
                RoundedRectangle(cornerRadius: 24 * scale, style: .continuous)
                    .stroke(Color.white.opacity(0.16), lineWidth: 1)
            )
            .overlay(alignment: .topLeading) {
                LinearGradient(
                    colors: [
                        Color.white.opacity(0.16),
                        Color.clear
                    ],
                    startPoint: .top,
                    endPoint: .bottom
                )
                .clipShape(RoundedRectangle(cornerRadius: 24 * scale, style: .continuous))
            }
    }
}

#if os(iOS)
#Preview("Drum Editor") {
    DrumSequencerEditorView(
        scale: 1,
        usesStaticReviewLayout: true,
        onClose: {}
    )
    .frame(width: 844, height: 390)
}

#Preview("Drum Kits") {
    DrumSequencerEditorView(
        scale: 1,
        usesStaticReviewLayout: true,
        initialOverlay: .kits,
        onClose: {}
    )
    .frame(width: 844, height: 390)
}

#Preview("Drum Piece Picker") {
    DrumSequencerEditorView(
        scale: 1,
        usesStaticReviewLayout: true,
        initialOverlay: .piecePicker,
        initialSlotIndex: 3,
        onClose: {}
    )
    .frame(width: 844, height: 390)
}

#Preview("Drum Lane Controls") {
    DrumSequencerEditorView(
        scale: 1,
        usesStaticReviewLayout: true,
        initialLaneControlID: "snare",
        onClose: {}
    )
    .frame(width: 844, height: 390)
}
#endif
