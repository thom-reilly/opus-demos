// Opens a page in Safari's engine (its own process, behind all windows) and prints how much memory it takes over time.
// swift safari.swift URL SECONDS
import Cocoa
import WebKit
let url = CommandLine.arguments[1], secs = Double(CommandLine.arguments[2])!
let app = NSApplication.shared; app.setActivationPolicy(.accessory)
let win = NSWindow(contentRect: NSRect(x: 40, y: 40, width: 1440, height: 800), styleMask: [.titled], backing: .buffered, defer: false)
let cfg = WKWebViewConfiguration(); cfg.websiteDataStore = .nonPersistent()
let web = WKWebView(frame: NSRect(x: 0, y: 0, width: 1440, height: 800), configuration: cfg)
let sel = NSSelectorFromString("_setWindowOcclusionDetectionEnabled:")
if web.responds(to: sel) { typealias F = @convention(c) (AnyObject, Selector, Bool) -> Void; unsafeBitCast(web.method(for: sel), to: F.self)(web, sel, false) }
class D: NSObject, WKNavigationDelegate { func webViewWebContentProcessDidTerminate(_ w: WKWebView) { print("PAGE PROCESS KILLED at", Date().timeIntervalSince(t0)); w.reload() } }
let t0 = Date(), del = D(); web.navigationDelegate = del
win.contentView = web; win.orderBack(nil); web.load(URLRequest(url: URL(string: url)!))
func mem(_ pid: Int32) -> String { let p = Process(), o = Pipe(); p.executableURL = URL(fileURLWithPath: "/usr/bin/top"); p.arguments = ["-l", "1", "-pid", "\(pid)", "-stats", "mem"]; p.standardOutput = o; try? p.run(); let d = o.fileHandleForReading.readDataToEndOfFile(); return String(data: d, encoding: .utf8)!.split(separator: "\n").last.map(String.init) ?? "?" }
func pid(_ k: String) -> Int32 { web.responds(to: NSSelectorFromString(k)) ? (web.value(forKey: k) as? Int32 ?? 0) : 0 }
let steps = ["", "__t.open('strokes',0)", "__t.open('strokes',3)", "__t.open('whole',0);__t.lift(1)", "__t.open('valves',0)", "__t.open('water',1)", "__t.open('whole',0)"]
var n = 0
Timer.scheduledTimer(withTimeInterval: secs / 7, repeats: true) { t in
  web.evaluateJavaScript("[window.__drawn||0,window.__t&&__t.V?__t.V.cv.width+'x'+__t.V.cv.height:'',document.body.className].join(' ')") { r, _ in
    print(String(format: "%4.0f s", Date().timeIntervalSince(t0)), "page", mem(pid("_webProcessIdentifier")), "gpu", mem(pid("_gpuProcessIdentifier")), "| frames, size:", r ?? "none"); fflush(stdout)
    n += 1; if n >= steps.count { exit(0) }; web.evaluateJavaScript("window.__t&&__t.V&&(()=>{\(steps[n])})()") } }
app.run()
