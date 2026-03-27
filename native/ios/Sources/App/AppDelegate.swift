import SwiftUI
import UIKit

@main
final class AppDelegate: UIResponder, UIApplicationDelegate {
    var window: UIWindow?

    func application(
        _ application: UIApplication,
        didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
    ) -> Bool {
        let window = UIWindow(frame: UIScreen.main.bounds)
        let rootController = LandscapeHostingController(
            rootView: MusicboxRuntimeRootView()
        )

        window.rootViewController = rootController
        self.window = window
        window.makeKeyAndVisible()
        rootController.setNeedsStatusBarAppearanceUpdate()
        rootController.requestLandscapeGeometryUpdateIfNeeded()
        return true
    }

    func application(
        _ application: UIApplication,
        supportedInterfaceOrientationsFor window: UIWindow?
    ) -> UIInterfaceOrientationMask {
        .landscape
    }
}
