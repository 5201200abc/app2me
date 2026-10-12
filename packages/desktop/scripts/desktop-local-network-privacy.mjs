// SSH 的 EHOSTUNREACH 日志对应 macOS 的 LocalNetwork 归属检查，原先 Dev 与正式包
// 均未声明本地网络用途。统一声明 SSH 和 Docker 子进程的用途，让系统能展示授权说明；
// 是否已经授权仍由 macOS 决定，不能仅凭 EHOSTUNREACH 认定用户拒绝了权限。
export function buildDesktopLocalNetworkUsageDescription(productName) {
  return `${productName} needs local network access to connect to SSH hosts and Docker daemons or containers on your network.`;
}
