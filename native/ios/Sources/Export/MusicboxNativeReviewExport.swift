import AppKit
import SwiftUI

@main
struct MusicboxNativeReviewExport {
    static func main() async {
        do {
            try await MainActor.run {
                try ReviewExportRunner().run(arguments: CommandLine.arguments)
            }
        } catch {
            fputs("native review export failed: \(error)\n", stderr)
            exit(1)
        }
    }
}

@MainActor
private struct ReviewExportRunner {
    private let fileManager = FileManager.default

    func run(arguments: [String]) throws {
        _ = NSApplication.shared

        let outputDirectory = outputURL(from: arguments)
        try resetDirectory(at: outputDirectory)

        for reviewCase in ArrangementReviewFixtures.cases {
            let pngURL = outputDirectory.appendingPathComponent(reviewCase.exportFilename).appendingPathExtension("png")
            try render(
                ArrangementShellScreen(
                    initialState: reviewCase.state,
                    layoutMode: .reviewBaseline
                ),
                size: reviewCase.size,
                to: pngURL
            )
        }

        try writeIndexHTML(to: outputDirectory)
        try writeREADME(to: outputDirectory)

        print("Exported \(ArrangementReviewFixtures.cases.count) review screens to \(outputDirectory.path)")
    }

    private func outputURL(from arguments: [String]) -> URL {
        if arguments.count > 1 {
            return URL(fileURLWithPath: arguments[1], isDirectory: true)
        }

        return URL(fileURLWithPath: fileManager.currentDirectoryPath, isDirectory: true)
            .appendingPathComponent("docs", isDirectory: true)
            .appendingPathComponent("native-review-exports", isDirectory: true)
            .appendingPathComponent("latest", isDirectory: true)
    }

    private func resetDirectory(at url: URL) throws {
        if fileManager.fileExists(atPath: url.path) {
            try fileManager.removeItem(at: url)
        }

        try fileManager.createDirectory(at: url, withIntermediateDirectories: true)
    }

    private func render<V: View>(_ view: V, size: CGSize, to url: URL) throws {
        let renderer = ImageRenderer(
            content: view
                .frame(width: size.width, height: size.height)
                .environment(\.colorScheme, .light)
        )

        renderer.proposedSize = ProposedViewSize(size)
        renderer.scale = 2
        renderer.isOpaque = true

        guard let image = renderer.nsImage else {
            throw ReviewExportError.renderFailed(url.path)
        }

        guard let tiffData = image.tiffRepresentation,
              let bitmap = NSBitmapImageRep(data: tiffData),
              let pngData = bitmap.representation(using: .png, properties: [:]) else {
            throw ReviewExportError.pngEncodingFailed(url.path)
        }

        try pngData.write(to: url)
    }

    private func writeIndexHTML(to outputDirectory: URL) throws {
        let cards = ArrangementReviewFixtures.cases.map { reviewCase in
            """
            <section class="card">
              <h2>\(reviewCase.title)</h2>
              <p>\(reviewCase.subtitle)</p>
              <img src="\(reviewCase.exportFilename).png" alt="\(reviewCase.title)">
            </section>
            """
        }.joined(separator: "\n")

        let html = """
        <!doctype html>
        <html lang="en">
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <title>Musicbox Native Review Export</title>
          <style>
            :root {
              color-scheme: light;
              font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif;
            }
            body {
              margin: 0;
              padding: 32px;
              background: #eef2f7;
              color: #18222f;
            }
            h1 {
              margin: 0 0 8px;
              font-size: 30px;
            }
            .intro {
              margin: 0 0 24px;
              color: #5b6676;
              font-size: 15px;
            }
            .grid {
              display: grid;
              gap: 20px;
            }
            .card {
              padding: 18px;
              border-radius: 24px;
              background: rgba(255, 255, 255, 0.86);
              box-shadow: 0 18px 40px rgba(30, 51, 84, 0.08);
            }
            .card h2 {
              margin: 0 0 4px;
              font-size: 20px;
            }
            .card p {
              margin: 0 0 12px;
              color: #5b6676;
              font-size: 14px;
            }
            img {
              width: 100%;
              height: auto;
              display: block;
              border-radius: 20px;
              border: 1px solid rgba(255, 255, 255, 0.9);
            }
          </style>
        </head>
        <body>
          <h1>Musicbox Native Review Export</h1>
          <p class="intro">Generated from the SwiftUI arrangement review cases. Open the PNGs directly or use this page for quick comparison.</p>
          <main class="grid">
            \(cards)
          </main>
        </body>
        </html>
        """

        try html.write(
            to: outputDirectory.appendingPathComponent("index.html"),
            atomically: true,
            encoding: .utf8
        )
    }

    private func writeREADME(to outputDirectory: URL) throws {
        let lines = ArrangementReviewFixtures.cases.map { reviewCase in
            "- `\(reviewCase.exportFilename).png`: \(reviewCase.title)"
        }.joined(separator: "\n")

        let readme = """
        # Native Review Export

        This folder is generated by `scripts/export-native-review.sh`.

        Files:
        \(lines)

        Open `index.html` in a browser or inspect the PNGs directly.
        """

        try readme.write(
            to: outputDirectory.appendingPathComponent("README.md"),
            atomically: true,
            encoding: .utf8
        )
    }
}

private enum ReviewExportError: LocalizedError {
    case renderFailed(String)
    case pngEncodingFailed(String)

    var errorDescription: String? {
        switch self {
        case .renderFailed(let path):
            return "Failed to render review image for \(path)"
        case .pngEncodingFailed(let path):
            return "Failed to encode PNG data for \(path)"
        }
    }
}
