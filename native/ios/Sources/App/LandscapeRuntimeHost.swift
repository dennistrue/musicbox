import SwiftUI
#if os(iOS)
import UIKit

final class LandscapeHostingController<Content: View>: UIHostingController<Content> {
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask {
        .landscape
    }

    override var preferredInterfaceOrientationForPresentation: UIInterfaceOrientation {
        .landscapeRight
    }

    override var shouldAutorotate: Bool {
        true
    }

    override var prefersStatusBarHidden: Bool {
        true
    }

    override var prefersHomeIndicatorAutoHidden: Bool {
        true
    }

    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        requestLandscapeGeometryUpdateIfNeeded()
    }

    func requestLandscapeGeometryUpdateIfNeeded() {
        guard let windowScene = view.window?.windowScene else { return }
        if #available(iOS 16.0, *) {
            windowScene.requestGeometryUpdate(
                .iOS(interfaceOrientations: .landscape)
            ) { error in
                #if DEBUG
                print("Landscape geometry update failed: \(error.localizedDescription)")
                #endif
            }
        }
        setNeedsUpdateOfSupportedInterfaceOrientations()
    }
}
#endif
