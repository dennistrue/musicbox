import SwiftUI

struct MusicboxRuntimeRootView: View {
    private var usesProbeMode: Bool {
        ProcessInfo.processInfo.arguments.contains("--runtime-probe")
    }

    private var arrangementFixture: ArrangementSkeletonState? {
        let prefix = "--arrangement-fixture="
        guard let argument = ProcessInfo.processInfo.arguments.first(where: { $0.hasPrefix(prefix) }) else {
            return nil
        }

        switch String(argument.dropFirst(prefix.count)) {
        case "lane-controls":
            return ArrangementFixtures.laneControls
        case "assigned-lanes":
            return ArrangementFixtures.assignedLanes
        case "drum-sequencer":
            return ArrangementFixtures.drumSequencer
        case "drum-kits":
            return ArrangementFixtures.drumSequencerKits
        case "drum-piece-picker":
            return ArrangementFixtures.drumSequencerPiecePicker
        case "drum-lane-controls":
            return ArrangementFixtures.drumSequencerLaneControls
        case "selected-section":
            return ArrangementFixtures.selectedSection
        default:
            return nil
        }
    }

    var body: some View {
        ZStack {
            Color.black
                .ignoresSafeArea()

            Group {
                if usesProbeMode {
                    RuntimeProbeView()
                } else {
                    ArrangementShellScreen(
                        initialState: arrangementFixture ?? ArrangementFixtures.default,
                        layoutMode: .runtime
                    )
                }
            }
        }
        .ignoresSafeArea()
    }
}

private struct RuntimeProbeView: View {
    var body: some View {
        GeometryReader { geometry in
            let size = geometry.size
            let orientationLabel = size.width > size.height ? "Landscape" : "Portrait"

            ZStack(alignment: .topLeading) {
                LinearGradient(
                    colors: [
                        Color(red: 0.13, green: 0.17, blue: 0.27),
                        Color(red: 0.19, green: 0.37, blue: 0.63)
                    ],
                    startPoint: .topLeading,
                    endPoint: .bottomTrailing
                )

                RoundedRectangle(cornerRadius: 28, style: .continuous)
                    .fill(Color.white.opacity(0.12))
                    .overlay(
                        RoundedRectangle(cornerRadius: 28, style: .continuous)
                            .stroke(Color.white.opacity(0.28), lineWidth: 1)
                    )
                    .padding(24)

                VStack(alignment: .leading, spacing: 14) {
                    Text("Runtime Probe")
                        .font(.system(size: 32, weight: .bold, design: .rounded))
                        .foregroundStyle(.white)

                    Text("This is the clean runtime baseline, before the arrangement shell.")
                        .font(.system(size: 15, weight: .medium))
                        .foregroundStyle(Color.white.opacity(0.78))

                    probeRow("Orientation", orientationLabel)
                    probeRow("Viewport", "\(Int(size.width)) x \(Int(size.height))")
                    probeRow(
                        "Safe Area",
                        "\(Int(geometry.safeAreaInsets.top)) / \(Int(geometry.safeAreaInsets.leading)) / \(Int(geometry.safeAreaInsets.bottom)) / \(Int(geometry.safeAreaInsets.trailing))"
                    )
                }
                .padding(44)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        }
    }

    private func probeRow(_ title: String, _ value: String) -> some View {
        HStack(spacing: 12) {
            Text(title)
                .font(.system(size: 14, weight: .semibold, design: .rounded))
                .foregroundStyle(Color.white.opacity(0.62))
                .frame(width: 110, alignment: .leading)

            Text(value)
                .font(.system(size: 18, weight: .semibold, design: .rounded))
                .foregroundStyle(.white)
        }
    }
}
