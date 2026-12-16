import ExpoModulesCore
import AVFoundation
import Darwin
import Speech

// An iOS process UUID is deliberately narrower than a boot UUID. On relaunch
// we cannot prove clock continuity, so require physical and elapsed-time review.
private let clockDomain = "ios-process-" + UUID().uuidString

public final class FilmClockModule: Module {
  private var tokens = [NSObjectProtocol]()

  private func route() -> String {
    let session = AVAudioSession.sharedInstance()
    let outputs = session.currentRoute.outputs.map { $0.portType.rawValue }
    return (outputs.isEmpty ? "输出未知" : outputs.joined(separator: " / ")) +
      " · 系统音量 " + String(Int(session.outputVolume * 100)) + "%"
  }

  public func definition() -> ModuleDefinition {
    Name("FilmClock")
    Events("onAudio")
    Function("reading") { () -> [String: Any] in
      var info = mach_timebase_info_data_t()
      mach_timebase_info(&info)
      let millis = Double(mach_continuous_time()) * Double(info.numer) / Double(info.denom) / 1e6
      return ["origin": clockDomain, "mono": millis]
    }
    Function("route") { self.route() }
    Function("mandarinAvailable") { () -> Bool in
      guard let engine = SFSpeechRecognizer(locale: Locale(identifier: "zh-CN")) else { return false }
      return engine.isAvailable && engine.supportsOnDeviceRecognition
    }
    OnStartObserving {
      let center = NotificationCenter.default
      self.tokens.append(center.addObserver(forName: AVAudioSession.routeChangeNotification, object: nil, queue: .main) { [weak self] note in
        guard let self, let reason = note.userInfo?[AVAudioSessionRouteChangeReasonKey] as? UInt,
          [AVAudioSession.RouteChangeReason.oldDeviceUnavailable.rawValue,
           AVAudioSession.RouteChangeReason.newDeviceAvailable.rawValue,
           AVAudioSession.RouteChangeReason.override.rawValue].contains(reason) else { return }
        self.sendEvent("onAudio", ["event": "route", "route": self.route()])
      })
      self.tokens.append(center.addObserver(forName: AVAudioSession.interruptionNotification, object: nil, queue: .main) { [weak self] note in
        guard let self, let raw = note.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt else { return }
        self.sendEvent("onAudio", ["event": raw == AVAudioSession.InterruptionType.began.rawValue ? "interrupted" : "resumed", "route": self.route()])
      })
    }
    OnStopObserving { self.stop() }
    OnDestroy { self.stop() }
  }

  private func stop() {
    for token in tokens { NotificationCenter.default.removeObserver(token) }
    tokens.removeAll()
  }
}
