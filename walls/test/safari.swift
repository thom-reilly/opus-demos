// Opens the page in Safari's engine (its own process, behind all windows), plays it, and prints memory, frame rate and errors.
// swiftc -O -o /tmp/fwsafari safari.swift && /tmp/fwsafari URL SECONDS
import Cocoa
import WebKit
let url = CommandLine.arguments[1], secs = Double(CommandLine.arguments[2])!
let app = NSApplication.shared; app.setActivationPolicy(.accessory)
let win = NSWindow(contentRect: NSRect(x: 40, y: 40, width: 1440, height: 800), styleMask: [.titled], backing: .buffered, defer: false)
let cfg = WKWebViewConfiguration(); cfg.websiteDataStore = .nonPersistent()
cfg.userContentController.addUserScript(WKUserScript(source: "window.__err=[];addEventListener('error',e=>__err.push(e.message));const ce=console.error;console.error=(...a)=>{__err.push(a.join(' ').slice(0,300));ce(...a)};let _n=0,_t=performance.now();window.__fps=0;(function r(){requestAnimationFrame(r);_n++;const t=performance.now();if(t-_t>1500){__fps=Math.round(_n*1000/(t-_t));_n=0;_t=t}})()", injectionTime: .atDocumentStart, forMainFrameOnly: true))
let web = WKWebView(frame: NSRect(x: 0, y: 0, width: 1440, height: 800), configuration: cfg)
let sel = NSSelectorFromString("_setWindowOcclusionDetectionEnabled:")
if web.responds(to: sel) { typealias F = @convention(c) (AnyObject, Selector, Bool) -> Void; unsafeBitCast(web.method(for: sel), to: F.self)(web, sel, false) }
class D: NSObject, WKNavigationDelegate { func webViewWebContentProcessDidTerminate(_ w: WKWebView) { print("PAGE PROCESS KILLED at", Date().timeIntervalSince(t0)); w.reload() } }
let t0 = Date(), del = D(); web.navigationDelegate = del
win.contentView = web; win.orderBack(nil); web.load(URLRequest(url: URL(string: url)!))
func mem(_ pid: Int32) -> String { let p = Process(), o = Pipe(); p.executableURL = URL(fileURLWithPath: "/usr/bin/top"); p.arguments = ["-l", "1", "-pid", "\(pid)", "-stats", "mem"]; p.standardOutput = o; try? p.run(); let d = o.fileHandleForReading.readDataToEndOfFile(); return String(data: d, encoding: .utf8)!.split(separator: "\n").last.map(String.init) ?? "?" }
func pid(_ k: String) -> Int32 { web.responds(to: NSSelectorFromString(k)) ? (web.value(forKey: k) as? Int32 ?? 0) : 0 }
let steps = ["", "__h.run('flush')", "", "__h.run('shower')", "", "__h.run('trip')", "__h.run('burst')", "__h.run('clog')", "__h.reset();__h.run('heat');__h.setTherm(true)", "__h.reset()"]
var n = 0
Timer.scheduledTimer(withTimeInterval: secs / Double(steps.count), repeats: true) { t in
  web.evaluateJavaScript("[__fps+' fps',document.getElementById('c').width+'x'+document.getElementById('c').height,'scale '+__h.G.scale.toFixed(2),'errors:',__err.join(' / ')||'none'].join(' ')") { r, e in
    print(String(format: "%4.0f s", Date().timeIntervalSince(t0)), "page", mem(pid("_webProcessIdentifier")), "gpu", mem(pid("_gpuProcessIdentifier")), "|", r ?? e?.localizedDescription ?? "none"); fflush(stdout)
    let c = WKSnapshotConfiguration(); web.takeSnapshot(with: c) { im, _ in if let im = im, let t = im.tiffRepresentation, let b = NSBitmapImageRep(data: t), let j = b.representation(using: .jpeg, properties: [.compressionFactor: 0.8]) { try? j.write(to: URL(fileURLWithPath: "safari_\(n).jpg")) }
      n += 1; if n >= steps.count { exit(0) }; web.evaluateJavaScript("(()=>{\(steps[n])})()") } } }
app.run()
