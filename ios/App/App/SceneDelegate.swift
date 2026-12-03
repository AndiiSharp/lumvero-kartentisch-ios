import UIKit
import WebKit
import Capacitor

// Testumgebung: Mit dem Startparameter "-lkTestSeed <Zahl>" (nur per Xcode/simctl/Testwerkzeug setzbar)
// werden neue Partien mit diesem festen Seed gemischt, damit automatisierte Partien reproduzierbar sind.
// Ohne den Parameter wird normal zufällig gemischt.
class MainViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        super.capacitorDidLoad()
        guard let raw = UserDefaults.standard.string(forKey: "lkTestSeed"), let seed = UInt32(raw) else { return }
        let script = WKUserScript(source: "window.__LK_TEST_SEED=\(seed);", injectionTime: .atDocumentStart, forMainFrameOnly: true)
        webView?.configuration.userContentController.addUserScript(script)
    }
}

class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        // Fenster und MainViewController kommen aus Main.storyboard.
        guard scene is UIWindowScene else { return }
        SceneDelegateProxy.shared.scene(scene, willConnectTo: session, options: connectionOptions)
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        SceneDelegateProxy.shared.scene(scene, openURLContexts: URLContexts)
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        SceneDelegateProxy.shared.scene(scene, continue: userActivity)
    }

    // Datenschutz: Beim App-Wechsel deckt eine einfarbige Fläche den Tisch ab, damit der
    // App-Umschalter keine Handkarten zeigt. Zusätzlich verlangt die Web-Oberfläche im
    // Mehrspielermodus danach erneut „Bereit“.
    private var privacyCover: UIView?

    func sceneWillResignActive(_ scene: UIScene) {
        guard privacyCover == nil, let w = window else { return }
        let cover = UIView(frame: w.bounds)
        cover.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        cover.backgroundColor = UIColor(red: 0x1d / 255.0, green: 0x34 / 255.0, blue: 0x46 / 255.0, alpha: 1)
        let label = UILabel()
        label.text = "Lumvero Kartentisch"
        label.textColor = UIColor(white: 0.95, alpha: 1)
        label.font = UIFont.boldSystemFont(ofSize: 22)
        label.translatesAutoresizingMaskIntoConstraints = false
        cover.addSubview(label)
        NSLayoutConstraint.activate([label.centerXAnchor.constraint(equalTo: cover.centerXAnchor), label.centerYAnchor.constraint(equalTo: cover.centerYAnchor)])
        w.addSubview(cover)
        privacyCover = cover
    }

    func sceneDidBecomeActive(_ scene: UIScene) {
        privacyCover?.removeFromSuperview()
        privacyCover = nil
    }
}
