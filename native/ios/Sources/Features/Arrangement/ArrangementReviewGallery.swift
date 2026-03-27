import SwiftUI

struct ArrangementReviewGallery: View {
    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                header

                ForEach(ArrangementReviewFixtures.cases) { item in
                    ArrangementGalleryCard(item: item)
                }
            }
            .padding(20)
        }
        .background(Color(red: 0.94, green: 0.96, blue: 0.99))
    }

    private var header: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text("Arrangement Review Gallery")
                .font(.system(size: 28, weight: .semibold, design: .rounded))

            Text("Open this file in Xcode and use the canvas to review the native shell without relying on the simulator.")
                .font(.system(size: 14, weight: .medium))
                .foregroundStyle(.secondary)

            HStack(spacing: 8) {
                galleryChip("Fake data")
                galleryChip("Preview-first")
                galleryChip("Step 1 review")
            }
        }
    }

    private func galleryChip(_ title: String) -> some View {
        Text(title)
            .font(.system(size: 12, weight: .semibold))
            .padding(.horizontal, 10)
            .padding(.vertical, 7)
            .background(.regularMaterial, in: Capsule())
    }
}

private struct ArrangementGalleryCard: View {
    let item: ArrangementReviewCase

    private let scale: CGFloat = 0.42

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            VStack(alignment: .leading, spacing: 3) {
                Text(item.title)
                    .font(.system(size: 18, weight: .semibold, design: .rounded))
                Text(item.subtitle)
                    .font(.system(size: 13, weight: .medium))
                    .foregroundStyle(.secondary)
            }

            ArrangementShellScreen(
                initialState: item.state,
                layoutMode: .reviewBaseline
            )
                .frame(width: item.size.width, height: item.size.height)
                .scaleEffect(scale, anchor: .topLeading)
                .frame(
                    width: item.size.width * scale,
                    height: item.size.height * scale,
                    alignment: .topLeading
                )
                .clipShape(RoundedRectangle(cornerRadius: 22, style: .continuous))
                .overlay(
                    RoundedRectangle(cornerRadius: 22, style: .continuous)
                        .stroke(Color.white.opacity(0.95), lineWidth: 1)
                )
        }
        .padding(14)
        .background(
            RoundedRectangle(cornerRadius: 28, style: .continuous)
                .fill(.thinMaterial)
                .overlay(
                    RoundedRectangle(cornerRadius: 28, style: .continuous)
                        .stroke(Color.white.opacity(0.95), lineWidth: 1)
                )
        )
    }
}

#if os(iOS)
#Preview("Arrangement Review Gallery") {
    ArrangementReviewGallery()
        .frame(width: 900, height: 1200)
}
#endif
