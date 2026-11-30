import AppKit
import CoreGraphics

let root = URL(fileURLWithPath: CommandLine.arguments.dropFirst().first ?? FileManager.default.currentDirectoryPath)
let icons = root.appendingPathComponent("src-tauri/icons")

for disconnected in [false, true] {
    let context = CGContext(
        data: nil, width: 48, height: 48, bitsPerComponent: 8, bytesPerRow: 0,
        space: CGColorSpaceCreateDeviceRGB(),
        bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
    )!
    context.scaleBy(x: 2, y: 2)
    context.setStrokeColor(CGColor(gray: 1, alpha: 1))
    context.setLineWidth(1.7)
    context.setLineCap(.round)
    context.addEllipse(in: CGRect(x: 3, y: 3, width: 18, height: 18))
    context.addEllipse(in: CGRect(x: 8, y: 3, width: 8, height: 18))
    context.move(to: CGPoint(x: 3, y: 12))
    context.addLine(to: CGPoint(x: 21, y: 12))
    context.strokePath()
    if disconnected {
        context.setBlendMode(.clear)
        context.setLineWidth(4.5)
        context.move(to: CGPoint(x: 3, y: 21))
        context.addLine(to: CGPoint(x: 21, y: 3))
        context.strokePath()
        context.setBlendMode(.normal)
        context.setLineWidth(1.8)
        context.move(to: CGPoint(x: 3, y: 21))
        context.addLine(to: CGPoint(x: 21, y: 3))
        context.strokePath()
    }
    let bitmap = NSBitmapImageRep(cgImage: context.makeImage()!)
    let data = bitmap.representation(using: .png, properties: [:])!
    let state = disconnected ? "idle" : "active"
    try data.write(to: icons.appendingPathComponent("tunnelmaster-tray-\(state).png"))
}
