import SwiftUI
#if os(iOS)
import UIKit
#endif

enum ArrangementShellLayoutMode {
    case runtime
    case reviewBaseline
}

private struct ArrangementShellMetrics {
    let outerPadding: CGFloat
    let topPadding: CGFloat
    let controlsTrailingPadding: CGFloat
    let contentLeadingInset: CGFloat
    let contentTopInset: CGFloat
    let contentBottomInset: CGFloat
    let trailingRunoffInset: CGFloat
    let surfaceSideBleed: CGFloat
    let usesScreenNativeShell: Bool
    let laneMetaWidth: CGFloat
    let laneBandWidth: CGFloat
    let topBandHeight: CGFloat
    let cellWidth: CGFloat
    let cellHeight: CGFloat
    let sectionSpacing: CGFloat
    let rowSpacing: CGFloat
    let rowHeight: CGFloat
    let plusBarWidth: CGFloat
    let visualScale: CGFloat
    let reducedEffects: Bool

    static func reviewBaseline() -> ArrangementShellMetrics {
        ArrangementShellMetrics(
            outerPadding: 12,
            topPadding: 10,
            controlsTrailingPadding: 12,
            contentLeadingInset: 0,
            contentTopInset: 0,
            contentBottomInset: 0,
            trailingRunoffInset: 0,
            surfaceSideBleed: 0,
            usesScreenNativeShell: false,
            laneMetaWidth: 106,
            laneBandWidth: 116,
            topBandHeight: 44,
            cellWidth: 72,
            cellHeight: 60,
            sectionSpacing: 8,
            rowSpacing: 6,
            rowHeight: 72,
            plusBarWidth: 66,
            visualScale: 1,
            reducedEffects: false
        )
    }
}

private func clamp(_ value: CGFloat, min minValue: CGFloat, max maxValue: CGFloat) -> CGFloat {
    min(max(value, minValue), maxValue)
}

#if os(iOS)
@MainActor
private func resolvedRuntimeSafeAreaInsets() -> EdgeInsets {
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
private func resolvedRuntimeSafeAreaInsets() -> EdgeInsets {
    EdgeInsets()
}
#endif

private struct ArrangementSurfaceBackgroundView: View {
    let reducedEffects: Bool
    let usesScreenNativeShell: Bool
    let surfaceSideBleed: CGFloat

    var body: some View {
        let baseSurface = RoundedRectangle(cornerRadius: 34, style: .continuous)
            .fill(
                LinearGradient(
                    colors: reducedEffects
                        ? [
                            Color(red: 0.94, green: 0.96, blue: 0.99).opacity(0.97),
                            Color(red: 0.84, green: 0.88, blue: 0.94).opacity(0.98)
                        ]
                        : [
                            Color.white.opacity(0.94),
                            Color(red: 0.83, green: 0.88, blue: 0.95).opacity(0.88)
                        ],
                    startPoint: .topLeading,
                    endPoint: .bottomTrailing
                )
            )
            .overlay(
                RoundedRectangle(cornerRadius: 34, style: .continuous)
                    .stroke(Color.white.opacity(reducedEffects ? 0.82 : 0.92), lineWidth: 1)
            )
            .overlay(
                RoundedRectangle(cornerRadius: 34, style: .continuous)
                    .stroke(Color.black.opacity(reducedEffects ? 0.10 : 0.08), lineWidth: 1)
                    .padding(1)
            )
            .shadow(
                color: Color.black.opacity(reducedEffects ? 0.10 : 0.12),
                radius: reducedEffects ? 18 : 26,
                y: reducedEffects ? 8 : 12
            )

        Group {
            if usesScreenNativeShell {
                baseSurface
                    .padding(.horizontal, -surfaceSideBleed)
            } else {
                baseSurface
            }
        }
    }
}

private struct ArrangementTopBandView: View {
    let barCount: Int
    let contentWidth: CGFloat
    let visualLaneBandWidth: CGFloat
    let topBandHeight: CGFloat
    let cellWidth: CGFloat
    let sectionSpacing: CGFloat
    let barOffset: CGFloat
    let scale: CGFloat

    var body: some View {
        ZStack(alignment: .bottomLeading) {
            LinearGradient(
                colors: [
                    Color.white.opacity(0.72),
                    Color(red: 0.84, green: 0.89, blue: 0.95).opacity(0.78),
                    Color(red: 0.67, green: 0.74, blue: 0.86).opacity(0.18),
                    Color.clear
                ],
                startPoint: .top,
                endPoint: .bottom
            )
            .overlay(alignment: .leading) {
                LinearGradient(
                    colors: [
                        Color.white.opacity(0.22),
                        Color(red: 0.78, green: 0.84, blue: 0.93).opacity(0.10),
                        Color.clear
                    ],
                    startPoint: .leading,
                    endPoint: .trailing
                )
                .frame(width: visualLaneBandWidth + (26 * scale))
            }

            HStack(spacing: sectionSpacing) {
                ForEach(1...barCount, id: \.self) { bar in
                    Text("\(bar)")
                        .font(.system(size: max(11, 12 * scale), weight: .semibold, design: .rounded))
                        .foregroundStyle(Color(red: 0.25, green: 0.31, blue: 0.40).opacity(0.82))
                        .frame(width: cellWidth, alignment: .center)
                }
            }
            .offset(x: sectionSpacing - barOffset)
            .frame(width: contentWidth, alignment: .leading)
            .clipped()
            .padding(.leading, visualLaneBandWidth)
            .padding(.bottom, 8 * scale)

            LinearGradient(
                colors: [
                    Color.white.opacity(0.54),
                    Color(red: 0.80, green: 0.86, blue: 0.94).opacity(0.18),
                    Color.clear
                ],
                startPoint: .bottom,
                endPoint: .top
            )
            .frame(height: 18 * scale)
            .allowsHitTesting(false)
        }
        .frame(height: topBandHeight)
    }
}

private struct ArrangementLaneMetaButton: View {
    let lane: ArrangementLane
    let scale: CGFloat
    let laneMetaWidth: CGFloat
    let laneBandWidth: CGFloat
    let cellHeight: CGFloat
    let sectionSpacing: CGFloat
    let isSelected: Bool
    let onTap: () -> Void

    private var accentColor: Color {
        lane.assignedInstrument?.tint ?? Color(red: 0.51, green: 0.61, blue: 0.82)
    }

    private var laneSurface: Color {
        lane.assignedInstrument == nil
            ? Color(red: 0.95, green: 0.97, blue: 1.0).opacity(0.82)
            : accentColor.opacity(0.14)
    }

    var body: some View {
        Button(action: onTap) {
            Group {
                if let shortName = lane.assignedInstrument?.shortName {
                    HStack(spacing: 10) {
                        ZStack {
                            Circle()
                                .fill(accentColor.opacity(0.22))
                                .frame(width: 28 * scale, height: 28 * scale)
                            Image(systemName: lane.assignedInstrument?.icon ?? "plus")
                                .font(.system(size: max(11, 12 * scale), weight: .semibold))
                                .foregroundStyle(lane.assignedInstrument?.tint ?? Color.secondary)
                        }

                        Text(shortName)
                            .font(.system(size: max(9, 10 * scale), weight: .bold, design: .rounded))
                            .foregroundStyle(.primary)
                            .lineLimit(1)
                            .minimumScaleFactor(0.8)

                        Spacer(minLength: 0)
                    }
                    .padding(.horizontal, 12 * scale)
                    .frame(width: laneMetaWidth, height: cellHeight, alignment: .leading)
                } else {
                    HStack {
                        Spacer(minLength: 0)
                        ZStack {
                            Circle()
                                .fill(accentColor.opacity(0.16))
                                .frame(width: 28 * scale, height: 28 * scale)
                            Image(systemName: "plus")
                                .font(.system(size: max(11, 12 * scale), weight: .semibold))
                                .foregroundStyle(Color.secondary)
                        }
                        Spacer(minLength: 0)
                    }
                    .frame(width: laneMetaWidth, height: cellHeight)
                }
            }
            .background(
                RoundedRectangle(cornerRadius: 22 * scale, style: .continuous)
                    .fill(laneSurface)
                    .overlay(
                        RoundedRectangle(cornerRadius: 22 * scale, style: .continuous)
                            .stroke(
                                isSelected ? accentColor.opacity(0.88) : Color.white.opacity(0.62),
                                lineWidth: isSelected ? 1.8 : 1
                            )
                    )
                    .shadow(
                        color: accentColor.opacity(isSelected ? 0.18 : 0.06),
                        radius: isSelected ? 12 : 6,
                        y: isSelected ? 5 : 2
                    )
            )
        }
        .buttonStyle(.plain)
        .frame(width: laneBandWidth - sectionSpacing, alignment: .center)
    }
}

private struct ArrangementLeftBandView: View {
    let lanes: [ArrangementLane]
    let laneOffset: CGFloat
    let leadingInset: CGFloat
    let rowSpacing: CGFloat
    let rowHeight: CGFloat
    let visibleHeight: CGFloat
    let visualLaneBandWidth: CGFloat
    let scale: CGFloat
    let laneContent: (ArrangementLane) -> AnyView

    var body: some View {
        ZStack(alignment: .topTrailing) {
            LinearGradient(
                colors: [
                    Color.white.opacity(0.82),
                    Color(red: 0.82, green: 0.87, blue: 0.94).opacity(0.88),
                    Color(red: 0.65, green: 0.72, blue: 0.84).opacity(0.24),
                    Color.clear
                ],
                startPoint: .leading,
                endPoint: .trailing
            )
            .overlay(alignment: .top) {
                LinearGradient(
                    colors: [
                        Color.white.opacity(0.22),
                        Color.clear
                    ],
                    startPoint: .top,
                    endPoint: .bottom
                )
            }

            VStack(spacing: rowSpacing) {
                ForEach(lanes) { lane in
                    laneContent(lane)
                        .frame(height: rowHeight)
                }
            }
            .padding(.leading, leadingInset)
            .offset(y: -laneOffset)
            .frame(height: visibleHeight, alignment: .top)
            .clipped()

            LinearGradient(
                colors: [
                    Color.clear,
                    Color.white.opacity(0.18),
                    Color(red: 0.93, green: 0.96, blue: 1.0).opacity(0.88)
                ],
                startPoint: .leading,
                endPoint: .trailing
            )
            .frame(width: max(14, 20 * scale))
            .allowsHitTesting(false)
        }
        .frame(width: visualLaneBandWidth, height: visibleHeight)
    }
}

private struct ArrangementOverlayHost: View {
    let pickerLane: ArrangementLane?
    let lanePaneLane: ArrangementLane?
    let scale: CGFloat
    let visualLaneBandWidth: CGFloat
    let contentTopInset: CGFloat
    let topBandHeight: CGFloat
    let rowHeight: CGFloat
    let lanePaneLeadingPadding: CGFloat
    let lanePaneTopPadding: CGFloat
    let chooseInstrument: (ArrangementLane, LaneInstrumentOption) -> Void
    let dismissPicker: () -> Void
    let dismissLanePane: () -> Void

    var body: some View {
        Group {
            if let pickerLane {
                Color.black.opacity(0.001)
                    .contentShape(Rectangle())
                    .onTapGesture(perform: dismissPicker)
                    .overlay(alignment: .topLeading) {
                        LanePickerDialog(
                            lane: pickerLane,
                            scale: scale,
                            choose: { option in
                                chooseInstrument(pickerLane, option)
                            }
                        )
                        .padding(.leading, visualLaneBandWidth + (20 * scale))
                        .padding(.top, contentTopInset + topBandHeight + rowHeight + (18 * scale))
                    }
                    .transition(.opacity)
            } else if let lanePaneLane, lanePaneLane.assignedInstrument != nil {
                Color.black.opacity(0.001)
                    .contentShape(Rectangle())
                    .onTapGesture(perform: dismissLanePane)
                    .overlay(alignment: .topLeading) {
                        LaneControlPaneView(
                            lane: lanePaneLane,
                            scale: scale
                        )
                        .padding(.leading, lanePaneLeadingPadding)
                        .padding(.top, lanePaneTopPadding)
                    }
                    .transition(.opacity)
            }
        }
    }
}

struct ArrangementShellScreen: View {
    private static let baselineViewport = CGSize(width: 844, height: 390)

    @State private var activePane: GlobalControlPane?
    @State private var barCount: Int
    @State private var barScrollUnits: CGFloat
    @State private var laneScrollUnits: CGFloat
    @State private var lanes: [ArrangementLane]
    @State private var selection: ArrangementSelection?
    @State private var activeEditor: ArrangementEditorRoute?
    @State private var activeLanePaneID: String?
    @State private var pickerLaneID: String?
    private let initialState: ArrangementSkeletonState
    private let layoutMode: ArrangementShellLayoutMode

    init(
        initialState: ArrangementSkeletonState = ArrangementFixtures.default,
        layoutMode: ArrangementShellLayoutMode = .runtime
    ) {
        self.initialState = initialState
        self.layoutMode = layoutMode
        _activePane = State(initialValue: initialState.activePane)
        _barCount = State(initialValue: initialState.barCount)
        _barScrollUnits = State(initialValue: initialState.barScrollUnits)
        _laneScrollUnits = State(initialValue: initialState.laneScrollUnits)
        _lanes = State(initialValue: initialState.lanes)
        _selection = State(initialValue: initialState.selection)
        _activeEditor = State(initialValue: initialState.activeEditor)
        _activeLanePaneID = State(initialValue: initialState.activeLanePaneID)
        _pickerLaneID = State(initialValue: initialState.pickerLaneID)
    }

    private var state: ArrangementSkeletonState {
        ArrangementSkeletonState(
            barCount: barCount,
            maxBarCount: initialState.maxBarCount,
            lanes: lanes,
            selection: selection,
            activeEditor: activeEditor,
            activePane: activePane,
            activeLanePaneID: activeLanePaneID,
            pickerLaneID: pickerLaneID,
            barScrollUnits: barScrollUnits,
            laneScrollUnits: laneScrollUnits,
            visibleLaneCount: initialState.visibleLaneCount,
            activeDrumOverlay: initialState.activeDrumOverlay,
            activeDrumLaneID: initialState.activeDrumLaneID,
            activeDrumSlotIndex: initialState.activeDrumSlotIndex
        )
    }

    var body: some View {
        GeometryReader { geometry in
            let metrics = layoutMetrics(for: geometry)

            ZStack(alignment: .topLeading) {
                backgroundField(reducedEffects: metrics.reducedEffects)

                Group {
                    if activeEditor == .drums {
                        DrumSequencerEditorView(
                            scale: metrics.visualScale,
                            usesStaticReviewLayout: layoutMode == .reviewBaseline,
                            initialOverlay: state.activeDrumOverlay,
                            initialLaneControlID: state.activeDrumLaneID,
                            initialSlotIndex: state.activeDrumSlotIndex,
                            onClose: {
                                activeEditor = nil
                            }
                        )
                    } else {
                        ArrangementCanvasView(
                            state: state,
                            selection: $selection,
                            activeEditor: $activeEditor,
                            activeLanePaneID: $activeLanePaneID,
                            pickerLaneID: $pickerLaneID,
                            assignLane: assignLane,
                            setScrollPosition: setScrollPosition,
                            extendBars: extendBars,
                            metrics: metrics
                        )
                    }
                }
                .padding(.horizontal, metrics.usesScreenNativeShell ? 0 : metrics.outerPadding)
                .padding(.vertical, metrics.usesScreenNativeShell ? 0 : metrics.topPadding)
            }
            .frame(width: geometry.size.width, height: geometry.size.height, alignment: .topLeading)
            .overlay(alignment: .trailing) {
                VStack {
                    Spacer(minLength: 0)
                    GlobalOverlayControls(
                        activePane: $activePane,
                        activeLanePaneID: $activeLanePaneID,
                        scale: metrics.visualScale
                    )
                    Spacer(minLength: 0)
                }
                .padding(.trailing, metrics.controlsTrailingPadding)
            }
        }
    }

    @MainActor
    private func layoutMetrics(for geometry: GeometryProxy) -> ArrangementShellMetrics {
        switch layoutMode {
        case .reviewBaseline:
            return .reviewBaseline()
        case .runtime:
            // Runtime layout follows the actual viewport. The fixed 844x390 frame is review-only.
            let runtimeInsets = resolvedRuntimeSafeAreaInsets()
            let resolvedLeadingInset = max(geometry.safeAreaInsets.leading, runtimeInsets.leading)
            let resolvedTrailingInset = max(geometry.safeAreaInsets.trailing, runtimeInsets.trailing)
            let resolvedTopInset = max(geometry.safeAreaInsets.top, runtimeInsets.top)
            let resolvedBottomInset = max(geometry.safeAreaInsets.bottom, runtimeInsets.bottom)
            let unsafeEdgeIsTrailing = resolvedTrailingInset > resolvedLeadingInset
            let trailingUnsafeLaneOverride = unsafeEdgeIsTrailing

            // Keep the overall shell feeling screen-native, but give the pinned lane band
            // and floating rail stronger clearance so neither orientation clips real content.
            let safeLeadingInset = trailingUnsafeLaneOverride
                ? CGFloat(-18)
                : max(4, resolvedLeadingInset + 4)
            let stageTrailingInset = max(12, resolvedTrailingInset + 10)
            let railTrailingInset = max(4, resolvedTrailingInset + 4)
            let safeTopInset = max(8, resolvedTopInset + 6)
            let safeBottomInset = max(8, resolvedBottomInset + 6)
            let outerPadding: CGFloat = 0
            let topPadding: CGFloat = 0
            let availableWidth = max(320, geometry.size.width - safeLeadingInset - stageTrailingInset)
            let availableHeight = max(220, geometry.size.height - safeTopInset - safeBottomInset)
            let sectionSpacing = trailingUnsafeLaneOverride ? 2 : clamp(round(availableWidth * 0.005), min: 2, max: 6)
            let rowSpacing = clamp(round(availableHeight * 0.012), min: 3, max: 6)
            let topBandHeight = clamp(round(availableHeight * 0.096), min: 36, max: 42)
            let laneBandWidth = clamp(
                round(availableWidth * (trailingUnsafeLaneOverride ? 0.125 : 0.19)),
                min: trailingUnsafeLaneOverride ? 58 : 92,
                max: trailingUnsafeLaneOverride ? 88 : 120
            )
            let rowHeight = max(64, floor((availableHeight - topBandHeight - (rowSpacing * 3)) / 4))
            let cellHeight = trailingUnsafeLaneOverride
                ? max(52, rowHeight - max(14, round(rowHeight * 0.24)))
                : max(56, rowHeight - max(10, round(rowHeight * 0.18)))
            let gridWidth = max(260, availableWidth - laneBandWidth)
            let cellWidth = trailingUnsafeLaneOverride
                ? max(72, floor((gridWidth - (sectionSpacing * 7)) / 8))
                : max(58, floor((gridWidth - (sectionSpacing * 7)) / 8))
            let plusBarWidth = clamp(round(cellWidth * 0.92), min: 56, max: 74)
            let laneMetaWidth = trailingUnsafeLaneOverride
                ? max(52, laneBandWidth - 4)
                : max(68, laneBandWidth - sectionSpacing - 6)
            let widthScale = availableWidth / Self.baselineViewport.width
            let heightScale = availableHeight / Self.baselineViewport.height
            let visualScale = clamp(min(cellWidth / 72, rowHeight / 72, widthScale, heightScale), min: 0.88, max: 1.02)

            return ArrangementShellMetrics(
                outerPadding: outerPadding,
                topPadding: topPadding,
                controlsTrailingPadding: railTrailingInset,
                contentLeadingInset: safeLeadingInset,
                contentTopInset: safeTopInset,
                contentBottomInset: safeBottomInset,
                trailingRunoffInset: max(stageTrailingInset, resolvedTrailingInset + 12),
                surfaceSideBleed: max(34, safeLeadingInset + stageTrailingInset + 18),
                usesScreenNativeShell: true,
                laneMetaWidth: laneMetaWidth,
                laneBandWidth: laneBandWidth,
                topBandHeight: topBandHeight,
                cellWidth: cellWidth,
                cellHeight: cellHeight,
                sectionSpacing: sectionSpacing,
                rowSpacing: rowSpacing,
                rowHeight: rowHeight,
                plusBarWidth: plusBarWidth,
                visualScale: visualScale,
                reducedEffects: availableWidth < Self.baselineViewport.width || availableHeight < Self.baselineViewport.height
            )
        }
    }

    private func assignLane(_ laneID: String, instrument: LaneInstrumentOption) {
        lanes = lanes.map { lane in
            guard lane.id == laneID else { return lane }
            return ArrangementLane(
                id: lane.id,
                slotIndex: lane.slotIndex,
                assignedInstrument: instrument
            )
        }
    }

    private func setScrollPosition(barUnits: CGFloat, laneUnits: CGFloat) {
        let visibleBars = CGFloat(8)
        let maxBarUnits = max(0, CGFloat(barCount) - visibleBars)
        let maxLaneUnits = max(0, CGFloat(lanes.count - initialState.visibleLaneCount))

        barScrollUnits = min(max(barUnits, 0), maxBarUnits)
        laneScrollUnits = min(max(laneUnits, 0), maxLaneUnits)
    }

    private func extendBars() {
        guard barCount < initialState.maxBarCount else { return }
        barCount = min(barCount + 8, initialState.maxBarCount)
    }

    private func backgroundField(reducedEffects: Bool) -> some View {
        ZStack {
            LinearGradient(
                colors: [
                    Color(red: 0.86, green: 0.91, blue: 0.98),
                    Color(red: 0.79, green: 0.85, blue: 0.95),
                    Color(red: 0.72, green: 0.79, blue: 0.90)
                ],
                startPoint: .topLeading,
                endPoint: .bottomTrailing
            )
            .ignoresSafeArea()

            LinearGradient(
                colors: [
                    Color.white.opacity(0.42),
                    Color.clear,
                    Color(red: 0.34, green: 0.42, blue: 0.57).opacity(0.14)
                ],
                startPoint: .top,
                endPoint: .bottom
            )
            .ignoresSafeArea()

            Circle()
                .fill(Color.white.opacity(0.36))
                .blur(radius: reducedEffects ? 34 : 92)
                .frame(width: 300, height: 300)
                .offset(x: -210, y: -112)

            Circle()
                .fill(Color(red: 0.56, green: 0.70, blue: 0.96).opacity(0.28))
                .blur(radius: reducedEffects ? 54 : 118)
                .frame(width: 360, height: 360)
                .offset(x: 220, y: 148)

            Circle()
                .fill(Color(red: 0.18, green: 0.22, blue: 0.32).opacity(0.12))
                .blur(radius: reducedEffects ? 58 : 126)
                .frame(width: 420, height: 420)
                .offset(x: 84, y: 248)
        }
    }
}

private struct ArrangementCanvasView: View {
    let state: ArrangementSkeletonState
    @Binding var selection: ArrangementSelection?
    @Binding var activeEditor: ArrangementEditorRoute?
    @Binding var activeLanePaneID: String?
    @Binding var pickerLaneID: String?
    let assignLane: (String, LaneInstrumentOption) -> Void
    let setScrollPosition: (CGFloat, CGFloat) -> Void
    let extendBars: () -> Void
    let metrics: ArrangementShellMetrics
    @State private var leftBandDragOriginLaneUnits: CGFloat?

    private var scale: CGFloat { metrics.visualScale }
    private var reducedEffects: Bool { metrics.reducedEffects }
    private var contentLeadingInset: CGFloat { metrics.contentLeadingInset }
    private var contentTopInset: CGFloat { metrics.contentTopInset }
    private var contentBottomInset: CGFloat { metrics.contentBottomInset }
    private var trailingRunoffInset: CGFloat { metrics.trailingRunoffInset }
    private var surfaceSideBleed: CGFloat { metrics.surfaceSideBleed }
    private var usesScreenNativeShell: Bool { metrics.usesScreenNativeShell }
    private var laneMetaWidth: CGFloat { metrics.laneMetaWidth }
    private var laneBandWidth: CGFloat { metrics.laneBandWidth }
    private var topBandHeight: CGFloat { metrics.topBandHeight }
    private var cellWidth: CGFloat { metrics.cellWidth }
    private var cellHeight: CGFloat { metrics.cellHeight }
    private var sectionSpacing: CGFloat { metrics.sectionSpacing }
    private var rowSpacing: CGFloat { metrics.rowSpacing }
    private var rowHeight: CGFloat { metrics.rowHeight }
    private var plusBarWidth: CGFloat { metrics.plusBarWidth }
    private let visibleBarCount: CGFloat = 8
    private var barStride: CGFloat { cellWidth + sectionSpacing }
    private var laneStride: CGFloat { rowHeight + rowSpacing }
    private var totalCellWidth: CGFloat {
        CGFloat(state.barCount) * cellWidth + CGFloat(max(0, state.barCount - 1)) * sectionSpacing
    }
    private var totalContentWidth: CGFloat {
        totalCellWidth + sectionSpacing + (state.barCount < state.maxBarCount ? plusBarWidth : 0)
    }
    private var totalContentHeight: CGFloat {
        CGFloat(state.lanes.count) * rowHeight + CGFloat(max(0, state.lanes.count - 1)) * rowSpacing
    }
    private var visibleHeight: CGFloat {
        (rowHeight * CGFloat(state.visibleLaneCount)) + (rowSpacing * CGFloat(max(0, state.visibleLaneCount - 1)))
    }
    private var visualLaneBandWidth: CGFloat { laneBandWidth + contentLeadingInset }
    private var clampedBarUnits: CGFloat {
        min(max(state.barScrollUnits, 0), max(0, CGFloat(state.barCount) - visibleBarCount))
    }
    private var clampedLaneUnits: CGFloat {
        min(max(state.laneScrollUnits, 0), max(0, CGFloat(state.lanes.count - state.visibleLaneCount)))
    }
    private var contentOffset: CGPoint {
        CGPoint(x: clampedBarUnits * barStride, y: clampedLaneUnits * laneStride)
    }
    private var metricSignature: String {
        [
            laneMetaWidth,
            laneBandWidth,
            contentLeadingInset,
            contentTopInset,
            trailingRunoffInset,
            topBandHeight,
            cellWidth,
            cellHeight,
            sectionSpacing,
            rowSpacing,
            rowHeight,
            plusBarWidth,
            scale
        ].map { "\($0)" }.joined(separator: "|")
    }
    private var scrollContentVersion: String {
        let laneSignature = state.lanes
            .map { "\($0.id):\($0.assignedInstrument?.rawValue ?? "none")" }
            .joined(separator: "|")
        let selectionSignature: String
        switch state.selection {
        case let .lane(laneID):
            selectionSignature = "lane:\(laneID)"
        case let .section(laneID, barID):
            selectionSignature = "section:\(laneID):\(barID)"
        case .none:
            selectionSignature = "none"
        }
        let activeLanePaneSignature = state.activeLanePaneID ?? "none"
        let editorSignature = state.activeEditor?.rawValue ?? "arrangement"
        return "\(state.barCount)|\(laneSignature)|\(selectionSignature)|\(activeLanePaneSignature)|\(editorSignature)|\(metricSignature)"
    }

    var body: some View {
        ZStack(alignment: .topTrailing) {
            arrangerWindow

            ArrangementOverlayHost(
                pickerLane: pickerLane,
                lanePaneLane: activeLanePaneLane,
                scale: scale,
                visualLaneBandWidth: visualLaneBandWidth,
                contentTopInset: contentTopInset,
                topBandHeight: topBandHeight,
                rowHeight: rowHeight,
                lanePaneLeadingPadding: lanePaneLeadingPadding,
                lanePaneTopPadding: activeLanePaneLane.map(lanePaneTopPadding(for:)) ?? 0,
                chooseInstrument: chooseInstrument,
                dismissPicker: dismissPicker,
                dismissLanePane: dismissLanePane
            )
        }
        .animation(.spring(response: 0.34, dampingFraction: 0.86), value: activeLanePaneID)
    }

    private var arrangerWindow: some View {
        GeometryReader { geometry in
            let contentWidth = max(0, geometry.size.width - visualLaneBandWidth)
            let viewportSize = CGSize(width: contentWidth, height: visibleHeight)

            ZStack(alignment: .topLeading) {
                scrollViewport(viewportSize: viewportSize)
                    .padding(.leading, visualLaneBandWidth)
                    .padding(.top, contentTopInset + topBandHeight)

                ArrangementTopBandView(
                    barCount: state.barCount,
                    contentWidth: contentWidth,
                    visualLaneBandWidth: visualLaneBandWidth,
                    topBandHeight: topBandHeight,
                    cellWidth: cellWidth,
                    sectionSpacing: sectionSpacing,
                    barOffset: contentOffset.x,
                    scale: scale
                )

                ArrangementLeftBandView(
                    lanes: state.lanes,
                    laneOffset: contentOffset.y,
                    leadingInset: contentLeadingInset,
                    rowSpacing: rowSpacing,
                    rowHeight: rowHeight,
                    visibleHeight: visibleHeight,
                    visualLaneBandWidth: visualLaneBandWidth,
                    scale: scale,
                    laneContent: { lane in
                        AnyView(
                            laneMeta(for: lane)
                                .frame(width: laneBandWidth, height: rowHeight, alignment: .leading)
                        )
                    }
                )
                    .padding(.top, contentTopInset + topBandHeight)
                    .contentShape(Rectangle())
                    .simultaneousGesture(leftBandVerticalDragGesture)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
            .background(
                ArrangementSurfaceBackgroundView(
                    reducedEffects: reducedEffects,
                    usesScreenNativeShell: usesScreenNativeShell,
                    surfaceSideBleed: surfaceSideBleed
                )
            )
            .overlay(alignment: .trailing) {
                rightOcclusionFade
            }
            .overlay(alignment: .bottom) {
                if clampedLaneUnits > 0 || CGFloat(state.visibleLaneCount) < CGFloat(state.lanes.count) {
                    bottomFade
                        .padding(.bottom, contentBottomInset)
                }
            }
        }
    }

    @ViewBuilder
    private func scrollViewport(viewportSize: CGSize) -> some View {
        #if os(iOS)
        NativeArrangementScrollViewport(
            contentSize: CGSize(width: totalContentWidth, height: totalContentHeight),
            contentOffset: contentOffset,
            contentVersion: scrollContentVersion,
            onOffsetChange: { point in
                setScrollPosition(point.x / barStride, point.y / laneStride)
            }
        ) {
            scrollContent
        }
        .frame(width: viewportSize.width, height: viewportSize.height)
        #else
        StaticArrangementScrollViewport(
            viewportSize: viewportSize,
            contentSize: CGSize(width: totalContentWidth, height: totalContentHeight),
            contentOffset: contentOffset
        ) {
            scrollContent
        }
        #endif
    }

    private var scrollContent: some View {
        ZStack(alignment: .topLeading) {
            VStack(alignment: .leading, spacing: rowSpacing) {
                ForEach(state.lanes) { lane in
                    ArrangementLaneRowCellsView(
                        lane: lane,
                        barCount: state.barCount,
                        selection: $selection,
                        activeEditor: $activeEditor,
                        activeLanePaneID: $activeLanePaneID,
                        pickerLaneID: $pickerLaneID,
                        cellWidth: cellWidth,
                        cellHeight: cellHeight,
                        sectionSpacing: sectionSpacing,
                        scale: scale
                    )
                    .frame(height: rowHeight)
                }
            }
            .padding(.leading, sectionSpacing)

            if state.barCount < state.maxBarCount {
                plusBar
            }
        }
        .frame(width: totalContentWidth, height: totalContentHeight, alignment: .topLeading)
    }

    private func laneMeta(for lane: ArrangementLane) -> some View {
        let isLaneSelected: Bool = {
            if activeLanePaneID == lane.id {
                return true
            }
            if lane.assignedInstrument == nil, case let .lane(laneID) = selection {
                return laneID == lane.id
            }
            return false
        }()

        return ArrangementLaneMetaButton(
            lane: lane,
            scale: scale,
            laneMetaWidth: laneMetaWidth,
            laneBandWidth: laneBandWidth,
            cellHeight: cellHeight,
            sectionSpacing: sectionSpacing,
            isSelected: isLaneSelected,
            onTap: { handleLaneTap(lane) }
        )
    }

    private var lanePaneLeadingPadding: CGFloat {
        max(visualLaneBandWidth + (12 * scale), visualLaneBandWidth + (8 * scale))
    }

    private func lanePaneTopPadding(for lane: ArrangementLane) -> CGFloat {
        let rowIndex = max(0, lane.slotIndex - 1)
        let rawY = CGFloat(rowIndex) * laneStride - contentOffset.y
        let paneHeight = max(180, 198 * scale)
        let clampedY = clamp(rawY, min: 6 * scale, max: max(6 * scale, visibleHeight - paneHeight))
        return contentTopInset + topBandHeight + clampedY
    }

    private var plusBar: some View {
        Button(action: extendBars) {
            RoundedRectangle(cornerRadius: 22 * scale, style: .continuous)
                .fill(
                    LinearGradient(
                        colors: [
                            Color(red: 0.89, green: 0.94, blue: 1.0).opacity(0.98),
                            Color(red: 0.72, green: 0.82, blue: 0.97).opacity(0.92)
                        ],
                        startPoint: .top,
                        endPoint: .bottom
                    )
                )
                .overlay(
                    RoundedRectangle(cornerRadius: 22 * scale, style: .continuous)
                        .stroke(Color.white.opacity(0.74), lineWidth: 1)
                )
                .overlay(
                    RoundedRectangle(cornerRadius: 22 * scale, style: .continuous)
                        .stroke(Color(red: 0.33, green: 0.50, blue: 0.86).opacity(0.16), lineWidth: 1)
                        .padding(1)
                )
                .overlay(
                    Image(systemName: "plus")
                        .font(.system(size: max(17, 20 * scale), weight: .bold))
                        .foregroundStyle(Color(red: 0.25, green: 0.39, blue: 0.72).opacity(0.88))
                )
                .shadow(
                    color: Color(red: 0.29, green: 0.42, blue: 0.72).opacity(reducedEffects ? 0.14 : 0.18),
                    radius: reducedEffects ? 10 : 18,
                    y: reducedEffects ? 4 : 8
                )
                .frame(width: plusBarWidth, height: totalContentHeight - 6)
                .offset(x: totalCellWidth + sectionSpacing, y: 3)
        }
        .buttonStyle(.plain)
    }

    private var rightOcclusionFade: some View {
        LinearGradient(
            colors: [
                Color.clear,
                Color.white.opacity(0.08),
                Color(red: 0.86, green: 0.90, blue: 0.97).opacity(0.42)
            ],
            startPoint: .leading,
            endPoint: .trailing
        )
        .frame(width: max(72, 102 * scale) + trailingRunoffInset)
        .clipShape(RoundedRectangle(cornerRadius: 30 * scale, style: .continuous))
        .allowsHitTesting(false)
    }

    private var bottomFade: some View {
        LinearGradient(
            colors: [
                Color.clear,
                Color.white.opacity(0.10),
                Color(red: 0.86, green: 0.91, blue: 0.98).opacity(0.72)
            ],
            startPoint: .top,
            endPoint: .bottom
        )
        .frame(height: max(24, 34 * scale))
        .clipShape(RoundedRectangle(cornerRadius: 30 * scale, style: .continuous))
        .allowsHitTesting(false)
    }

    private var leftBandVerticalDragGesture: some Gesture {
        DragGesture(minimumDistance: 8)
            .onChanged { value in
                if leftBandDragOriginLaneUnits == nil {
                    leftBandDragOriginLaneUnits = clampedLaneUnits
                }

                let startUnits = leftBandDragOriginLaneUnits ?? clampedLaneUnits
                let laneDelta = value.translation.height / laneStride
                setScrollPosition(clampedBarUnits, startUnits - laneDelta)
            }
            .onEnded { _ in
                leftBandDragOriginLaneUnits = nil
            }
    }

    private var pickerLane: ArrangementLane? {
        guard let pickerLaneID else { return nil }
        return state.lanes.first(where: { $0.id == pickerLaneID })
    }

    private var activeLanePaneLane: ArrangementLane? {
        guard let activeLanePaneID else { return nil }
        return state.lanes.first(where: { $0.id == activeLanePaneID })
    }

    private func chooseInstrument(for lane: ArrangementLane, option: LaneInstrumentOption) {
        assignLane(lane.id, option)
        selection = nil
        activeLanePaneID = lane.id
        pickerLaneID = nil
    }

    private func dismissPicker() {
        pickerLaneID = nil
        activeLanePaneID = nil
    }

    private func dismissLanePane() {
        activeLanePaneID = nil
    }

    private func handleLaneTap(_ lane: ArrangementLane) {
        if lane.assignedInstrument == nil {
            selection = .lane(lane.id)
            activeLanePaneID = nil
            pickerLaneID = lane.id
        } else {
            selection = nil
            pickerLaneID = nil
            activeLanePaneID = activeLanePaneID == lane.id ? nil : lane.id
        }
    }
}

private struct ArrangementLaneRowCellsView: View {
    let lane: ArrangementLane
    let barCount: Int
    @Binding var selection: ArrangementSelection?
    @Binding var activeEditor: ArrangementEditorRoute?
    @Binding var activeLanePaneID: String?
    @Binding var pickerLaneID: String?
    let cellWidth: CGFloat
    let cellHeight: CGFloat
    let sectionSpacing: CGFloat
    let scale: CGFloat
    private var sectionCornerRadius: CGFloat { 18 * scale }

    var body: some View {
        HStack(spacing: sectionSpacing) {
            ForEach(1...barCount, id: \.self) { bar in
                sectionCell(barID: bar)
            }
        }
        .background(
            RoundedRectangle(cornerRadius: sectionCornerRadius, style: .continuous)
                .fill(rowFill)
                .overlay(
                    RoundedRectangle(cornerRadius: sectionCornerRadius, style: .continuous)
                        .stroke(rowStroke, lineWidth: 1)
                )
        )
    }

    private func sectionCell(barID: Int) -> some View {
        let isSelected = {
            if case let .section(laneID, selectedBarID) = selection {
                return laneID == lane.id && selectedBarID == barID
            }
            return false
        }()

        return Button {
            if lane.assignedInstrument == .drums {
                activeEditor = .drums
            } else {
                selection = .section(laneID: lane.id, barID: barID)
            }
            activeLanePaneID = nil
            pickerLaneID = nil
        } label: {
            RoundedRectangle(cornerRadius: sectionCornerRadius, style: .continuous)
                .fill(cellFill)
                .overlay(
                    RoundedRectangle(cornerRadius: sectionCornerRadius, style: .continuous)
                        .stroke(isSelected ? accentColor.opacity(0.95) : cellStroke, style: cellStrokeStyle)
                )
                .overlay(alignment: .center) {
                    if lane.assignedInstrument == nil {
                        Image(systemName: "plus")
                            .font(.system(size: max(11, 13 * scale), weight: .semibold))
                            .foregroundStyle(.secondary.opacity(isSelected ? 0.85 : 0.72))
                    }
                }
                .frame(width: cellWidth, height: cellHeight)
        }
        .buttonStyle(.plain)
    }

    private var accentColor: Color {
        lane.assignedInstrument?.tint ?? Color(red: 0.51, green: 0.61, blue: 0.82)
    }

    private var rowFill: Color {
        lane.assignedInstrument == nil
            ? Color(red: 0.88, green: 0.92, blue: 0.98).opacity(0.50)
            : accentColor.opacity(0.12)
    }

    private var rowStroke: Color {
        lane.assignedInstrument == nil
            ? Color.white.opacity(0.62)
            : accentColor.opacity(0.22)
    }

    private var cellFill: Color {
        lane.assignedInstrument == nil
            ? Color.white.opacity(0.72)
            : accentColor.opacity(0.16)
    }

    private var cellStroke: Color {
        lane.assignedInstrument == nil ? Color.white.opacity(0.84) : accentColor.opacity(0.34)
    }

    private var cellStrokeStyle: StrokeStyle {
        lane.assignedInstrument == nil
            ? StrokeStyle(lineWidth: 1)
            : StrokeStyle(lineWidth: 1, dash: [5, 4])
    }
}

private struct StaticArrangementScrollViewport<Content: View>: View {
    let viewportSize: CGSize
    let contentSize: CGSize
    let contentOffset: CGPoint
    let content: Content

    init(
        viewportSize: CGSize,
        contentSize: CGSize,
        contentOffset: CGPoint,
        @ViewBuilder content: () -> Content
    ) {
        self.viewportSize = viewportSize
        self.contentSize = contentSize
        self.contentOffset = contentOffset
        self.content = content()
    }

    var body: some View {
        content
            .frame(width: contentSize.width, height: contentSize.height, alignment: .topLeading)
            .offset(x: -contentOffset.x, y: -contentOffset.y)
            .frame(width: viewportSize.width, height: viewportSize.height, alignment: .topLeading)
            .clipped()
    }
}

#if os(iOS)
private struct NativeArrangementScrollViewport<Content: View>: UIViewRepresentable {
    let contentSize: CGSize
    let contentOffset: CGPoint
    let contentVersion: String
    let onOffsetChange: (CGPoint) -> Void
    let content: Content

    init(
        contentSize: CGSize,
        contentOffset: CGPoint,
        contentVersion: String,
        onOffsetChange: @escaping (CGPoint) -> Void,
        @ViewBuilder content: () -> Content
    ) {
        self.contentSize = contentSize
        self.contentOffset = contentOffset
        self.contentVersion = contentVersion
        self.onOffsetChange = onOffsetChange
        self.content = content()
    }

    func makeCoordinator() -> Coordinator {
        Coordinator(
            content: content,
            contentVersion: contentVersion,
            onOffsetChange: onOffsetChange
        )
    }

    func makeUIView(context: Context) -> UIScrollView {
        let scrollView = UIScrollView()
        scrollView.delegate = context.coordinator
        scrollView.showsHorizontalScrollIndicator = false
        scrollView.showsVerticalScrollIndicator = false
        scrollView.bounces = false
        scrollView.alwaysBounceHorizontal = false
        scrollView.alwaysBounceVertical = false
        scrollView.delaysContentTouches = false
        scrollView.canCancelContentTouches = true
        scrollView.backgroundColor = .clear
        scrollView.contentInsetAdjustmentBehavior = .never

        let hostedView = context.coordinator.hostingController.view!
        hostedView.backgroundColor = .clear
        hostedView.translatesAutoresizingMaskIntoConstraints = true
        hostedView.frame = CGRect(origin: .zero, size: contentSize)
        scrollView.addSubview(hostedView)
        scrollView.contentSize = contentSize
        context.coordinator.apply(offset: contentOffset, to: scrollView, force: true)
        return scrollView
    }

    func updateUIView(_ scrollView: UIScrollView, context: Context) {
        context.coordinator.onOffsetChange = onOffsetChange

        if context.coordinator.contentVersion != contentVersion {
            context.coordinator.hostingController.rootView = content
            context.coordinator.contentVersion = contentVersion
        }

        if scrollView.contentSize != contentSize {
            scrollView.contentSize = contentSize
            context.coordinator.hostingController.view.frame = CGRect(origin: .zero, size: contentSize)
        }

        context.coordinator.apply(offset: contentOffset, to: scrollView, force: false)
    }

    final class Coordinator: NSObject, UIScrollViewDelegate {
        let hostingController: UIHostingController<Content>
        var contentVersion: String
        var onOffsetChange: (CGPoint) -> Void
        private var isApplyingOffset = false

        init(content: Content, contentVersion: String, onOffsetChange: @escaping (CGPoint) -> Void) {
            self.hostingController = UIHostingController(rootView: content)
            self.contentVersion = contentVersion
            self.onOffsetChange = onOffsetChange
        }

        func scrollViewDidScroll(_ scrollView: UIScrollView) {
            guard !isApplyingOffset else { return }
            onOffsetChange(scrollView.contentOffset)
        }

        func apply(offset: CGPoint, to scrollView: UIScrollView, force: Bool) {
            let maxOffsetX = max(0, scrollView.contentSize.width - scrollView.bounds.width)
            let maxOffsetY = max(0, scrollView.contentSize.height - scrollView.bounds.height)
            let clamped = CGPoint(
                x: min(max(offset.x, 0), maxOffsetX),
                y: min(max(offset.y, 0), maxOffsetY)
            )

            let deltaX = abs(scrollView.contentOffset.x - clamped.x)
            let deltaY = abs(scrollView.contentOffset.y - clamped.y)
            guard force || (!scrollView.isTracking && !scrollView.isDecelerating && (deltaX > 0.5 || deltaY > 0.5)) else {
                return
            }

            isApplyingOffset = true
            scrollView.setContentOffset(clamped, animated: false)
            isApplyingOffset = false
        }
    }
}
#endif

private struct LanePickerDialog: View {
    let lane: ArrangementLane
    let scale: CGFloat
    let choose: (LaneInstrumentOption) -> Void

    private var reducedEffects: Bool { scale < 0.98 }
    private var columns: [GridItem] { [GridItem(.flexible()), GridItem(.flexible())] }

    var body: some View {
        lanePickerContent
            .padding(16 * scale)
            .frame(width: max(220, 270 * scale))
            .background(lanePickerBackground)
            .shadow(color: .black.opacity(0.12), radius: reducedEffects ? 14 : 24, y: reducedEffects ? 6 : 10)
    }

    private var lanePickerContent: some View {
        VStack(alignment: .leading, spacing: 14 * scale) {
            LazyVGrid(columns: columns, spacing: 10) {
                ForEach(LaneInstrumentOption.allCases) { option in
                    LanePickerOptionButton(option: option, scale: scale) {
                        choose(option)
                    }
                }
            }
        }
    }

    private var lanePickerBackground: some View {
        let fillColor = reducedEffects
            ? Color(red: 0.95, green: 0.97, blue: 1.0).opacity(0.97)
            : Color.white.opacity(0.90)

        return RoundedRectangle(cornerRadius: 24 * scale, style: .continuous)
            .fill(fillColor)
            .overlay(
                RoundedRectangle(cornerRadius: 24 * scale, style: .continuous)
                    .stroke(Color.white.opacity(0.92), lineWidth: 1)
            )
            .overlay(
                RoundedRectangle(cornerRadius: 24 * scale, style: .continuous)
                    .stroke(Color.black.opacity(0.08), lineWidth: 1)
                    .padding(1)
            )
    }
}

private struct LanePickerOptionButton: View {
    let option: LaneInstrumentOption
    let scale: CGFloat
    let choose: () -> Void

    var body: some View {
        Button(action: choose) {
            HStack(spacing: 8 * scale) {
                Image(systemName: option.icon)
                    .font(.system(size: max(11, 13 * scale), weight: .semibold))
                    .foregroundStyle(option.tint)
                Text(option.title)
                    .font(.system(size: max(10, 12 * scale), weight: .semibold))
                    .foregroundStyle(.primary)
                    .lineLimit(1)
                    .minimumScaleFactor(0.9)
                Spacer(minLength: 0)
            }
            .padding(.horizontal, 12 * scale)
            .frame(height: max(36, 42 * scale))
            .background(
                RoundedRectangle(cornerRadius: 16 * scale, style: .continuous)
                    .fill(Color.white.opacity(0.80))
            )
        }
        .buttonStyle(.plain)
    }
}

private struct LaneCapsuleChip: View {
    let title: String
    let scale: CGFloat
    let active: Bool
    let inactiveOpacity: Double

    var body: some View {
        let foreground = active ? AnyShapeStyle(.white) : AnyShapeStyle(Color.white.opacity(inactiveOpacity))
        let fill = active ? Color.white.opacity(0.20) : Color.white.opacity(0.10)
        let stroke = Color.white.opacity(active ? 0.16 : 0.08)

        return Text(title)
            .font(.system(size: max(11, 12 * scale), weight: .semibold))
            .foregroundStyle(foreground)
            .lineLimit(1)
            .minimumScaleFactor(0.85)
            .fixedSize(horizontal: true, vertical: false)
            .padding(.horizontal, 10 * scale)
            .padding(.vertical, 8 * scale)
            .background(
                Capsule(style: .continuous)
                    .fill(fill)
                    .overlay(
                        Capsule(style: .continuous)
                            .stroke(stroke, lineWidth: 1)
                    )
            )
    }
}

private struct ArrangementLaneControlHeader: View {
    let instrument: LaneInstrumentOption
    let preset: LaneControlPreset
    let scale: CGFloat

    var body: some View {
        HStack(alignment: .center, spacing: 10 * scale) {
            ZStack {
                Circle()
                    .fill(instrument.tint.opacity(0.22))
                    .frame(width: max(28, 34 * scale), height: max(28, 34 * scale))
                Image(systemName: instrument.icon)
                    .font(.system(size: max(12, 14 * scale), weight: .semibold))
                    .foregroundStyle(instrument.tint)
            }

            VStack(alignment: .leading, spacing: 2 * scale) {
                Text(preset.headerTitle)
                    .font(.system(size: max(12, 13 * scale), weight: .semibold, design: .rounded))
                    .foregroundStyle(.white)
                    .lineLimit(1)
                Text(preset.subtitle)
                    .font(.system(size: max(9, 10 * scale), weight: .medium))
                    .foregroundStyle(Color.white.opacity(0.56))
                    .lineLimit(1)
            }

            Spacer(minLength: 0)
        }
    }
}

private struct LaneControlPaneView: View {
    let lane: ArrangementLane
    let scale: CGFloat

    private var instrument: LaneInstrumentOption? { lane.assignedInstrument }
    private var preset: LaneControlPreset? { instrument?.laneControlPreset }
    private var reducedEffects: Bool { scale < 0.98 }
    private var paneWidth: CGFloat { max(188, 232 * scale) }
    private var paneHeight: CGFloat { max(180, 198 * scale) }

    var body: some View {
        if let instrument, let preset {
            VStack(alignment: .leading, spacing: 12 * scale) {
                ArrangementLaneControlHeader(instrument: instrument, preset: preset, scale: scale)

                HStack(spacing: 10 * scale) {
                    ForEach(preset.metrics, id: \.title) { metric in
                        laneMetricCard(metric)
                    }
                }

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

                laneEQ(preset.eqBands, tint: instrument.tint)
            }
            .padding(16 * scale)
            .frame(width: paneWidth, height: paneHeight, alignment: .topLeading)
            .background(lanePaneBackground(tint: instrument.tint))
            .shadow(color: instrument.tint.opacity(0.16), radius: reducedEffects ? 14 : 22, y: reducedEffects ? 6 : 10)
            .transition(.move(edge: .leading).combined(with: .opacity))
        }
    }

    private func laneMetricCard(_ metric: LaneControlMetric) -> some View {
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

    private func laneSlider(_ slider: LaneControlSliderSpec) -> some View {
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
                    .frame(width: max(12, slider.progress * paneWidth * 0.42), height: max(8, 9 * scale))

                Circle()
                    .fill(Color.white.opacity(0.96))
                    .frame(width: max(10, 12 * scale), height: max(10, 12 * scale))
                    .offset(x: max(0, slider.progress * paneWidth * 0.42 - max(5, 6 * scale)))
            }
        }
    }

    private func laneChip(_ title: String, active: Bool) -> some View {
        LaneCapsuleChip(title: title, scale: scale * 0.84, active: active, inactiveOpacity: 0.84)
    }

    private func laneEQ(_ bands: [LaneEQBand], tint: Color) -> some View {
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

    private func lanePaneBackground(tint: Color) -> some View {
        RoundedRectangle(cornerRadius: 26 * scale, style: .continuous)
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
                RoundedRectangle(cornerRadius: 26 * scale, style: .continuous)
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
                .clipShape(RoundedRectangle(cornerRadius: 26 * scale, style: .continuous))
            }
    }
}

private struct GlobalOverlayControls: View {
    @Binding var activePane: GlobalControlPane?
    @Binding var activeLanePaneID: String?
    let scale: CGFloat

    private var reducedEffects: Bool { scale < 0.98 }
    private var clusterScale: CGFloat { scale * 1.2 }
    private var paneWidth: CGFloat { max(132, (reducedEffects ? 156 : 172) * scale) }
    private var railSpacing: CGFloat { max(10, 10 * clusterScale) }
    private var buttonSize: CGFloat { max(46, (reducedEffects ? 44 : 50) * clusterScale) }
    private var playButtonSize: CGFloat { max(54, (reducedEffects ? 50 : 56) * clusterScale) }
    private var railStackSpacing: CGFloat { max(7, 7 * clusterScale) }
    private var dividerHeight: CGFloat { 1 }
    private var dividerBottomPadding: CGFloat { max(3, 3 * clusterScale) }
    private var railInset: CGFloat { max(9, 8 * clusterScale) }
    private var railContentHeight: CGFloat {
        let utilityButtonCount = CGFloat(GlobalControlPane.allCases.count)
        let stackGapCount = CGFloat(GlobalControlPane.allCases.count + 1)
        return playButtonSize + dividerHeight + dividerBottomPadding + (buttonSize * utilityButtonCount) + (railStackSpacing * stackGapCount)
    }
    private var railHeight: CGFloat { railContentHeight + (railInset * 2) }

    var body: some View {
        HStack(spacing: railSpacing) {
            if let activePane {
                GlobalControlPaneView(activePane: activePane, scale: scale)
                    .frame(width: paneWidth, height: railHeight)
                    .transition(.move(edge: .trailing).combined(with: .opacity))
            }

            GlobalControlRailView(
                activePane: activePane,
                scale: clusterScale,
                buttonSize: buttonSize,
                playButtonSize: playButtonSize,
                railStackSpacing: railStackSpacing,
                dividerBottomPadding: dividerBottomPadding,
                onPaneTap: togglePane
            )
                .padding(.horizontal, railInset)
                .padding(.vertical, railInset)
                .frame(height: railHeight)
                .background(
                    GlobalControlRailBackground(
                        cornerRadius: 30 * clusterScale,
                        reducedEffects: reducedEffects
                    )
                )
                .shadow(color: .black.opacity(0.24), radius: reducedEffects ? 16 : 24, y: reducedEffects ? 7 : 11)
        }
        .animation(.spring(response: 0.36, dampingFraction: 0.86), value: activePane)
    }

    private func togglePane(_ pane: GlobalControlPane) {
        let isActive = activePane == pane
        withAnimation(.spring(response: 0.34, dampingFraction: 0.86)) {
            activeLanePaneID = nil
            activePane = isActive ? nil : pane
        }
    }
}

private struct GlobalControlRailView: View {
    let activePane: GlobalControlPane?
    let scale: CGFloat
    let buttonSize: CGFloat
    let playButtonSize: CGFloat
    let railStackSpacing: CGFloat
    let dividerBottomPadding: CGFloat
    let onPaneTap: (GlobalControlPane) -> Void

    var body: some View {
        VStack(spacing: railStackSpacing) {
            PlayButton(size: playButtonSize, scale: scale)

            Capsule(style: .continuous)
                .fill(
                    LinearGradient(
                        colors: [
                            Color.white.opacity(0.18),
                            Color.white.opacity(0.04)
                        ],
                        startPoint: .top,
                        endPoint: .bottom
                    )
                )
                .frame(width: max(30, 30 * scale), height: 1)
                .padding(.bottom, dividerBottomPadding)

            ForEach(GlobalControlPane.allCases) { pane in
                let isActive = activePane == pane
                Button {
                    onPaneTap(pane)
                } label: {
                    RailPaneButton(
                        symbolName: pane.symbolName,
                        size: buttonSize,
                        scale: scale,
                        isActive: isActive
                    )
                }
                .buttonStyle(.plain)
                .foregroundStyle(isActive ? Color.white : Color.white.opacity(0.88))
            }
        }
    }
}

private struct GlobalControlRailBackground: View {
    let cornerRadius: CGFloat
    let reducedEffects: Bool

    var body: some View {
        RoundedRectangle(cornerRadius: cornerRadius, style: .continuous)
            .fill(
                LinearGradient(
                    colors: [
                        Color(red: 0.22, green: 0.25, blue: 0.33).opacity(reducedEffects ? 0.96 : 0.90),
                        Color(red: 0.15, green: 0.17, blue: 0.24).opacity(reducedEffects ? 0.95 : 0.90),
                        Color(red: 0.08, green: 0.09, blue: 0.13).opacity(reducedEffects ? 0.97 : 0.93)
                    ],
                    startPoint: .topLeading,
                    endPoint: .bottom
                )
            )
            .overlay(
                RoundedRectangle(cornerRadius: cornerRadius, style: .continuous)
                    .stroke(Color.white.opacity(0.16), lineWidth: 1)
            )
            .overlay(
                RoundedRectangle(cornerRadius: cornerRadius, style: .continuous)
                    .stroke(Color.black.opacity(0.18), lineWidth: 1)
                    .padding(1)
            )
    }
}

private struct RailPaneButton: View {
    let symbolName: String
    let size: CGFloat
    let scale: CGFloat
    let isActive: Bool

    private var fillGradient: LinearGradient {
        LinearGradient(
            colors: isActive
                ? [
                    Color.white.opacity(0.24),
                    Color.white.opacity(0.14)
                ]
                : [
                    Color.white.opacity(0.10),
                    Color.white.opacity(0.04)
                ],
            startPoint: .top,
            endPoint: .bottom
        )
    }

    var body: some View {
        Image(systemName: symbolName)
            .font(.system(size: max(16, 18 * scale), weight: .semibold))
            .frame(width: size, height: size)
            .background(
                Circle()
                    .fill(fillGradient)
            )
            .shadow(
                color: isActive ? Color.black.opacity(0.16) : .clear,
                radius: isActive ? 8 : 0,
                y: isActive ? 3 : 0
            )
    }
}

private struct PlayButton: View {
    let size: CGFloat
    let scale: CGFloat

    var body: some View {
        Button(action: {}) {
            Image(systemName: "play.fill")
                .font(.system(size: max(18, 20 * scale), weight: .bold))
                .frame(width: size, height: size)
                .background(
                    Circle()
                        .fill(
                            LinearGradient(
                                colors: [
                                    Color(red: 0.30, green: 0.89, blue: 0.52),
                                    Color(red: 0.14, green: 0.72, blue: 0.38),
                                    Color(red: 0.08, green: 0.55, blue: 0.28)
                                ],
                                startPoint: .topLeading,
                                endPoint: .bottomTrailing
                            )
                        )
                        .overlay(
                            Circle()
                                .stroke(Color.white.opacity(0.26), lineWidth: 1)
                        )
                )
                .overlay(
                    Circle()
                        .stroke(Color.black.opacity(0.10), lineWidth: 1)
                        .padding(1)
                )
        }
        .buttonStyle(.plain)
        .foregroundStyle(.white)
        .shadow(color: Color(red: 0.10, green: 0.48, blue: 0.24).opacity(0.38), radius: 12, y: 6)
    }
}

private struct GlobalControlPaneView: View {
    let activePane: GlobalControlPane
    let scale: CGFloat

    var body: some View {
        ScrollView(.vertical, showsIndicators: false) {
            VStack(alignment: .leading, spacing: 14 * scale) {
                Image(systemName: activePane.symbolName)
                    .font(.system(size: max(14, 16 * scale), weight: .semibold))
                    .foregroundStyle(Color.white.opacity(0.68))

                switch activePane {
                case .master:
                    metric("Output", "84%")
                    slider("Volume", "84%", value: 0.84, tint: Color(red: 0.34, green: 0.56, blue: 1.0))
                    slider("Balance", "C", value: 0.5, tint: Color(red: 0.57, green: 0.68, blue: 0.98))
                    eqSection
                    bars(Color(red: 0.34, green: 0.56, blue: 1.0))
                case .tempo:
                    metric("Tempo", "118")
                    metric("Meter", "4/4")
                    HStack(spacing: 8) {
                        chip("Tap")
                        chip("Metro")
                        chip("4/4", active: true)
                    }
                    slider("Swing", "12%", value: 0.12, tint: Color(red: 0.49, green: 0.84, blue: 0.72))
                case .cpu:
                    metric("Headroom", "82")
                    metric("Status", "Safe")
                    metric("Frame", "11.2 ms")
                    bars(Color(red: 0.47, green: 0.73, blue: 0.98))
                case .save:
                    metric("Project", "Draft")
                    metric("State", "Autosaved")
                    HStack(spacing: 8) {
                        chip("Save", active: true)
                        chip("Load")
                    }
                    slider("Versions", "3", value: 0.64, tint: Color(red: 0.92, green: 0.74, blue: 0.36))
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(16 * scale)
        }
        .frame(maxHeight: .infinity, alignment: .top)
        .background(
            RoundedRectangle(cornerRadius: 28 * scale, style: .continuous)
                .fill(
                    LinearGradient(
                        colors: [
                            Color(red: 0.24, green: 0.27, blue: 0.35).opacity(0.95),
                            Color(red: 0.16, green: 0.18, blue: 0.25).opacity(0.94),
                            Color(red: 0.09, green: 0.10, blue: 0.15).opacity(0.95)
                        ],
                        startPoint: .topLeading,
                        endPoint: .bottomTrailing
                    )
                )
                .overlay(
                    RoundedRectangle(cornerRadius: 28 * scale, style: .continuous)
                        .stroke(Color.white.opacity(0.18), lineWidth: 1)
                )
                .overlay(alignment: .top) {
                    LinearGradient(
                        colors: [
                            Color.white.opacity(0.16),
                            Color.clear
                        ],
                        startPoint: .top,
                        endPoint: .bottom
                    )
                    .clipShape(RoundedRectangle(cornerRadius: 28 * scale, style: .continuous))
                }
        )
    }

    private func metric(_ title: String, _ value: String) -> some View {
        HStack {
            Text(title)
                .font(.system(size: max(11, 12 * scale), weight: .medium))
                .foregroundStyle(Color.white.opacity(0.62))
                .lineLimit(1)
                .minimumScaleFactor(0.9)
            Spacer()
            Text(value)
                .font(.system(size: max(12, 14 * scale), weight: .semibold))
                .foregroundStyle(.white)
                .lineLimit(1)
                .minimumScaleFactor(0.9)
        }
    }

    private func chip(_ title: String, active: Bool = false) -> some View {
        LaneCapsuleChip(title: title, scale: scale, active: active, inactiveOpacity: 0.9)
    }

    private func slider(_ title: String, _ value: String, value progress: CGFloat, tint: Color) -> some View {
        VStack(alignment: .leading, spacing: 6 * scale) {
            HStack {
                Text(title)
                    .font(.system(size: max(10, 11 * scale), weight: .semibold))
                    .foregroundStyle(Color.white.opacity(0.60))
                Spacer()
                Text(value)
                    .font(.system(size: max(11, 12 * scale), weight: .semibold))
                    .foregroundStyle(.white.opacity(0.92))
            }

            ZStack(alignment: .leading) {
                Capsule(style: .continuous)
                    .fill(Color.white.opacity(0.12))
                    .frame(height: max(8, 10 * scale))

                Capsule(style: .continuous)
                    .fill(
                        LinearGradient(
                            colors: [tint.opacity(0.96), tint.opacity(0.68)],
                            startPoint: .leading,
                            endPoint: .trailing
                        )
                    )
                    .frame(width: max(14, progress * max(58, 86 * scale)), height: max(8, 10 * scale))

                Circle()
                    .fill(Color.white.opacity(0.96))
                    .frame(width: max(11, 13 * scale), height: max(11, 13 * scale))
                    .offset(x: max(0, progress * max(58, 86 * scale) - max(6, 7 * scale)))
            }
            .frame(width: max(58, 86 * scale), alignment: .leading)
        }
    }

    private var eqSection: some View {
        VStack(alignment: .leading, spacing: 7 * scale) {
            HStack {
                Text("EQ")
                    .font(.system(size: max(10, 11 * scale), weight: .semibold))
                    .foregroundStyle(Color.white.opacity(0.60))
                Spacer()
                Text("Low · Mid · High")
                    .font(.system(size: max(9, 10 * scale), weight: .medium))
                    .foregroundStyle(Color.white.opacity(0.42))
            }

            HStack(alignment: .bottom, spacing: 6 * scale) {
                ForEach([
                    ("L", 0.34),
                    ("LM", 0.56),
                    ("M", 0.44),
                    ("HM", 0.62),
                    ("H", 0.38)
                ], id: \.0) { band, level in
                    VStack(spacing: 4 * scale) {
                        RoundedRectangle(cornerRadius: 4 * scale, style: .continuous)
                            .fill(Color(red: 0.34, green: 0.56, blue: 1.0).opacity(0.90))
                            .frame(width: max(10, 12 * scale), height: max(28, 40 * scale) * level)

                        Text(band)
                            .font(.system(size: max(8, 9 * scale), weight: .semibold))
                            .foregroundStyle(Color.white.opacity(0.46))
                    }
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
    }

    private func bars(_ tint: Color) -> some View {
        HStack(alignment: .bottom, spacing: 4 * scale) {
            ForEach([0.24, 0.52, 0.32, 0.76, 0.48, 0.68, 0.41, 0.22], id: \.self) { level in
                RoundedRectangle(cornerRadius: 3, style: .continuous)
                    .fill(tint.opacity(0.88))
                    .frame(width: max(8, 10 * scale), height: max(44, 58 * scale) * level)
            }
        }
        .frame(height: max(48, 60 * scale), alignment: .bottom)
    }
}

#if os(iOS)
#Preview("Default") {
    ArrangementShellScreen(initialState: ArrangementFixtures.default, layoutMode: .reviewBaseline)
        .frame(width: 844, height: 390)
}

#Preview("Lane Picker") {
    ArrangementShellScreen(initialState: ArrangementFixtures.pickerOpen, layoutMode: .reviewBaseline)
        .frame(width: 844, height: 390)
}

#Preview("Expanded Tempo") {
    ArrangementShellScreen(initialState: ArrangementFixtures.expandedTempo, layoutMode: .reviewBaseline)
        .frame(width: 844, height: 390)
}

#Preview("Scrolled Right") {
    ArrangementShellScreen(initialState: ArrangementFixtures.scrolledRight, layoutMode: .reviewBaseline)
        .frame(width: 844, height: 390)
}

#Preview("Scrolled Down") {
    ArrangementShellScreen(initialState: ArrangementFixtures.scrolledDown, layoutMode: .reviewBaseline)
        .frame(width: 844, height: 390)
}

#Preview("Extended Bars") {
    ArrangementShellScreen(initialState: ArrangementFixtures.extendedBars, layoutMode: .reviewBaseline)
        .frame(width: 844, height: 390)
}
#endif
