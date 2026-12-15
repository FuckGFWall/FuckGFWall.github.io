import "./common.js";
import { detectLocale, setDocumentMeta } from "./i18n.js";

const SOURCE = {
  apple: "https://github.com/FuckGFWall/trashvpn-ios",
  android: "https://github.com/FuckGFWall/trashvpn-android",
  windows: "https://github.com/FuckGFWall/trashvpn-windows",
  rules: "https://github.com/FuckGFWall/trashvpn-rules",
};

const TOPIC_ICONS = {
  "getting-started": "download",
  optimization: "refresh",
  routing: "layers",
  connection: "globe",
  troubleshooting: "info",
  "source-and-export": "book",
};

const HELP = {
  zh: {
    search: "搜索问题或关键词",
    empty: "没有找到相关内容，请尝试其他关键词。",
    title: "TrashVPN 帮助中心",
    description: "TrashVPN 常见问题与解答，涵盖节点优选、连接协议、路由分流和故障诊断。",
    navigation: "帮助主题",
    topics: {
      "getting-started": ["下载与入门", [
        ["TrashVPN 是什么？需要注册或订阅吗？",
          "TrashVPN 是免费的开源第三方 Cloudflare WARP 客户端。首次准备时，应用会为所选协议自动注册所需的 WARP 身份。你无需创建 TrashVPN 账号或购买订阅。"],
        ["我的设备可以安装吗？",
          'Android 支持 8.0 及以上版本，使用 APK 安装。Windows 支持 64 位 Windows 10 和 11，提供安装版和便携版。Apple 版本支持 iOS / iPadOS 15 及以上系统和搭载 Apple 芯片的 Mac。各平台入口见<a href="download.html">下载中心</a>。'],
        ["为什么 iPhone、iPad 或 Mac 打开下载后会跳到 TestFlight？",
          'Apple 版通过 TestFlight 分发。先从 App Store 安装 <a href="https://apps.apple.com/app/testflight/id899247664">TestFlight</a>，再打开 <a href="https://testflight.apple.com/join/YBg8gqaQ">TrashVPN 邀请</a>，接受邀请并安装。后续更新也可在 TestFlight 中查看。'],
      ]],
      optimization: ["首次连接与节点优选", [
        ["第一次打开，怎样连接？",
          "保持设备联网，等待客户端完成 WARP 注册和节点优选。若首页显示「优选」或「继续优选」，先点击它。找到可用节点后，点击首页的连接按钮。若系统提示添加 VPN 配置，请确认授权。"],
        ["什么是节点优选？为什么要先做？",
          "客户端会在当前网络上测试一批 Cloudflare WARP 入口，找出能实际建立连接的节点。当前协议有可用的优选结果后才能连接。有可用缓存时，客户端可以复用之前的结果。"],
        ["什么时候需要重新优选？",
          "换了 Wi-Fi 或移动网络、旧节点连不上、连接明显变慢，或者切换协议后没有可用缓存时，可以回到首页重新优选。界面显示「继续优选」时可恢复上次暂停的扫描。"],
        ["优选时间长，或者找不到可用节点怎么办？",
          "先确认设备能正常联网，并等待这轮测试结束。仍无结果时，换一个网络，或在设置里切换连接协议后重试。支持调整优选强度的版本也可以提高强度再试，测试可能需要更久。"],
      ]],
      routing: ["全局、分流与地区规则", [
        ["全局和分流有什么区别？",
          "全局模式将进入客户端的应用流量送入 WARP。分流模式按规则决定直连还是经过 WARP。在使用 TrashVPN Rules 的版本中，规则先匹配指定走 WARP 的服务，再匹配局域网及所选地区的直连规则，其余流量走 WARP。"],
        ["中国、俄罗斯、伊朗应该选哪个？会更换出口吗？",
          "在 Android 或 Apple 版的「设置 → 路由」选择与你需要直连的网站和服务相符的地区，再回到首页启用「分流」。地区选择决定哪些目的地址适用直连规则，WARP 出口仍由网络和 Cloudflare 决定。"],
        ["切换地区后，为什么提示暂按全局处理？",
          `Android 和 Apple 版内置中国规则，俄罗斯和伊朗的规则需要下载。若客户端没有所选地区的可用规则，分流会暂按全局处理。在「设置 → 路由」手动下载或更新，成功后再确认分流状态。<a href="${SOURCE.rules}">查看规则仓库</a>。`],
        ["Windows 的「代理 / TUN」和「全局 / 分流」怎么选？",
          "系统代理适用于遵循 Windows 代理设置的应用。TUN 通过虚拟网卡接管流量，适用于需要覆盖更多应用的场景，启动时可能需要管理员权限。「全局 / 分流」决定接管后的流量怎么走。当前 Windows 源码的分流使用中国直连规则，地区选择可在 Android 和 Apple 版使用。"],
      ]],
      connection: ["协议、网络与出口 IP", [
        ["应该用哪种协议？",
          "先用当前协议优选。找不到节点或验证失败时，可以在客户端提供的 WireGuard（WG）、AmneziaWG（AWG）或 MASQUE 之间切换，再跑一次优选。各平台提供的 MASQUE 传输方式和嵌套连接选项以客户端界面为准。"],
        ["什么时候需要切换 IPv4 / IPv6？",
          "网络支持 IPv6 时，可在提供地址族选项的客户端尝试 IPv6。若优选或连接失败，或者部分服务无法访问，可以切回 IPv4 再试。Android 和 Apple 版的 WARP-in-WARP 使用 IPv4。"],
        ["为什么出口 IP 所在地会变？可以固定吗？",
          "退出重连、切换网络或节点后，Cloudflare 的出口 IP 及网站识别出的地区可能变化。TrashVPN 无法保证固定出口 IP 或指定出口国家。若某个 IP 查询网站匹配了直连规则，它也可能显示你原来的公网 IP。"],
      ]],
      troubleshooting: ["连接故障与诊断", [
        ["优选成功，为什么连接还是失败？",
          "优选反映的是测试当时的网络状况，实际连接还可能要通过系统授权和出口验证。先检查 VPN 授权，断开其他正在运行的 VPN 或代理，再重新优选。持续失败时，可换网络或协议后再试。"],
        ["显示已连接，为什么某个应用或网页仍打不开？",
          "先试几个不同的网站，判断问题是影响所有连接还是单个服务。检查首页的全局或分流状态。Windows 系统代理模式下，若应用不遵循系统代理，可尝试 TUN。若切换模式无效，查看连接诊断或日志。"],
        ["怎样反馈问题，应该附上哪些信息？",
          '复现后查看 Android 或 Apple 版的「连接诊断」，或 Windows 版的日志。反馈时附上设备型号、系统和客户端版本、当前网络类型、协议、路由模式以及失败提示。分享日志前请检查并遮盖密钥、令牌等敏感信息。'],
      ]],
      "source-and-export": ["节点导出与开源", [
        ["可以把优选结果导入其他客户端吗？",
          "在支持节点导出的版本中，可从有效缓存复制适用于目标客户端的配置。可选格式取决于协议和平台，请以导出界面为准。配置可能含有 WARP 凭据，请私下保存和传输。"],
        ["在哪里查看源码或提交问题？",
          `可在对应仓库查阅源码或提交 Issues。<a href="${SOURCE.apple}">iOS / macOS</a> · <a href="${SOURCE.android}">Android</a> · <a href="${SOURCE.windows}">Windows</a> · <a href="${SOURCE.rules}">分流规则</a>。`],
      ]],
    },
  },
  en: {
    search: "Search questions or keywords",
    empty: "No matches found. Try another keyword.",
    title: "TrashVPN Help Center",
    description: "Find out how to install TrashVPN, optimize before connecting, set up split routing, and troubleshoot connection problems.",
    navigation: "Help topics",
    topics: {
      "getting-started": ["Download and setup", [
        ["What is TrashVPN? Do I need an account or subscription?",
          "TrashVPN is a free, open-source, third-party Cloudflare WARP client. During setup, it registers the WARP identity needed for your selected protocol. You can use it without creating a TrashVPN account or buying a subscription."],
        ["Which devices are supported?",
          'Android 8.0 and later can install the APK. Windows offers an installer and a portable build for 64-bit Windows 10 and 11. The Apple version runs on iOS and iPadOS 15 and later, and on Macs with Apple silicon. See the <a href="download.html">Download Center</a> for each platform.'],
        ["Why does the iPhone, iPad, or Mac download open TestFlight?",
          'The Apple version is distributed through TestFlight. Install <a href="https://apps.apple.com/app/testflight/id899247664">TestFlight</a> from the App Store, then open the <a href="https://testflight.apple.com/join/YBg8gqaQ">TrashVPN invitation</a>, accept it, and install. Check TestFlight for updates.'],
      ]],
      optimization: ["First connection and optimization", [
        ["How do I connect for the first time?",
          "Keep your device online while the client registers with WARP and optimizes endpoints. If the home screen offers to start or resume optimization, choose that first. Once a usable endpoint is available, press Connect and approve any system prompt to add a VPN configuration."],
        ["What does optimization do, and why is it required?",
          "The client tests a set of Cloudflare WARP endpoints from your current network to find ones that can establish a connection. You need a usable result for the selected protocol before connecting. The client can reuse results from a valid cache."],
        ["When should I optimize again?",
          "Run optimization again after switching Wi-Fi or mobile networks, when an old endpoint fails or slows down, or when a new protocol has no cached results. If the home screen offers to resume, you can continue a paused scan."],
        ["What if optimization takes a long time or finds no endpoints?",
          "Check that your device can get online and let the current scan finish. If it finds nothing, try another network or select a different protocol in settings and optimize again. If your version offers a scan intensity setting, a higher setting can take longer."],
      ]],
      routing: ["Global, split, and regional routing", [
        ["What is the difference between global and split routing?",
          "Global routing sends application traffic handled by the client through WARP. Split routing decides what goes directly and what goes through WARP using a rule set. Clients using TrashVPN Rules check for services assigned to WARP first, then LAN and selected-region rules for direct traffic. Remaining traffic goes through WARP."],
        ["Should I select China, Russia, or Iran? Does it change my exit IP?",
          "On Android and Apple versions, choose the region whose local destinations you want to reach directly under Settings → Routing, then enable split routing on the home screen. The region controls direct routing rules. Your network and Cloudflare still determine the WARP exit."],
        ["Why does the app temporarily use global routing after I switch regions?",
          `Android and Apple builds bundle rules for China. Rules for Russia and Iran require a download. If there are no usable rules for the selected region, the app temporarily uses global routing. Download or update the rules in Settings → Routing, then check the routing status. <a href="${SOURCE.rules}">View the rules repository</a>.`],
        ["How do Proxy / TUN and Global / Split relate on Windows?",
          "System proxy mode covers apps that honor Windows proxy settings. TUN uses a virtual network adapter to cover more apps and may need administrator permission. Global and split routing control traffic after it reaches the client. The current Windows source uses direct-routing rules for China. Region selection is available on Android and Apple versions."],
      ]],
      connection: ["Protocols, networks, and exit IPs", [
        ["Which protocol should I use?",
          "Optimize with your selected protocol first. If no endpoints are available or validation fails, switch between the WireGuard (WG), AmneziaWG (AWG), or MASQUE options offered in your app and optimize again. Available MASQUE transports and nested connection options vary by platform."],
        ["When should I switch between IPv4 and IPv6?",
          "If your network supports IPv6, you can try it on clients with an address family setting. Switch back to IPv4 if optimization or connection fails, or if some services become unreachable. WARP-in-WARP uses IPv4 on Android and Apple versions."],
        ["Why does my exit IP location change? Can I keep it fixed?",
          "The Cloudflare exit IP and the location reported by websites can change when you reconnect, switch networks, or change endpoints. TrashVPN cannot guarantee a fixed IP or a particular exit country. An IP lookup site may show your original public IP if a direct routing rule applies to it."],
      ]],
      troubleshooting: ["Troubleshooting and diagnostics", [
        ["Why does connecting fail after a successful optimization?",
          "Optimization reflects the network when it was tested. Connecting may still require system authorization and exit verification. Check VPN permissions, disconnect any other active VPN or proxy, and optimize again. If it still fails, try another network or protocol."],
        ["Why does an app or website fail when TrashVPN shows Connected?",
          "Try a few different sites to see whether the issue affects one service or the whole connection. Check the global or split setting. On Windows, try TUN if the app ignores system proxy settings. If the issue persists, check connection diagnostics or the log."],
        ["What should I include in a bug report?",
          "After reproducing the problem, check Connection Diagnostics on Android or Apple devices, or the log on Windows. Include your device model, OS and client versions, network type, protocol, routing mode, and error message. Remove sensitive data such as keys and tokens before sharing logs."],
      ]],
      "source-and-export": ["Node export and source code", [
        ["Can I use optimized endpoints in another client?",
          "Versions with node export can copy a configuration from valid cached endpoints. Available formats depend on the platform and protocol. Choose a format supported by your target client. Exported configurations may contain WARP credentials, so keep them private."],
        ["Where can I find the source or report an issue?",
          `Browse the source or open an issue in the relevant repository. <a href="${SOURCE.apple}">iOS / macOS</a> · <a href="${SOURCE.android}">Android</a> · <a href="${SOURCE.windows}">Windows</a> · <a href="${SOURCE.rules}">Routing rules</a>.`],
      ]],
    },
  },
  fa: {
    search: "جستجوی پرسش یا کلیدواژه",
    empty: "نتیجه‌ای پیدا نشد. کلیدواژه دیگری را امتحان کنید.",
    title: "مرکز راهنمای TrashVPN",
    description: "روش نصب، بهینه‌سازی پیش از اتصال، مسیریابی تفکیکی و رفع مشکلات اتصال را یاد بگیرید.",
    navigation: "موضوع‌های راهنما",
    topics: {
      "getting-started": ["دانلود و راه‌اندازی", [
        ["TrashVPN چیست؟ آیا به حساب کاربری یا اشتراک نیاز دارم؟",
          "TrashVPN یک کلاینت رایگان، متن‌باز و شخص ثالث برای Cloudflare WARP است. برنامه هنگام راه‌اندازی، هویت WARP مورد نیاز پروتکل انتخابی را خودکار ثبت می‌کند. برای استفاده نیازی به ساخت حساب TrashVPN یا خرید اشتراک ندارید."],
        ["روی چه دستگاه‌هایی می‌توانم برنامه را نصب کنم؟",
          'در Android 8.0 و بالاتر از فایل APK استفاده کنید. برای Windows 10 و 11 نسخه ۶۴ بیتی، بسته نصب و نسخه قابل‌حمل ارائه می‌شود. نسخه اپل روی iOS و iPadOS 15 و بالاتر و مک‌های دارای تراشه اپل اجرا می‌شود. پیوند هر پلتفرم در <a href="download.html">مرکز دانلود</a> در دسترس است.'],
        ["چرا دانلود در iPhone، iPad یا Mac برنامه TestFlight را باز می‌کند؟",
          'نسخه اپل از طریق TestFlight ارائه می‌شود. ابتدا <a href="https://apps.apple.com/app/testflight/id899247664">TestFlight</a> را از App Store نصب کنید. سپس <a href="https://testflight.apple.com/join/YBg8gqaQ">دعوت‌نامه TrashVPN</a> را باز کنید، دعوت را بپذیرید و برنامه را نصب کنید. به‌روزرسانی‌ها را هم می‌توانید در TestFlight بررسی کنید.'],
      ]],
      optimization: ["اولین اتصال و بهینه‌سازی", [
        ["برای اولین بار چطور متصل شوم؟",
          "دستگاه را آنلاین نگه دارید تا ثبت WARP و بهینه‌سازی نودها انجام شود. اگر صفحه اصلی گزینه شروع یا ادامه بهینه‌سازی را نشان می‌دهد، ابتدا آن را انتخاب کنید. پس از پیدا شدن نود قابل استفاده، دکمه اتصال را بزنید و در صورت درخواست سیستم، ایجاد پیکربندی VPN را تأیید کنید."],
        ["بهینه‌سازی چیست و چرا لازم است؟",
          "برنامه چند نود Cloudflare WARP را روی شبکه فعلی آزمایش می‌کند تا نودهایی را پیدا کند که واقعاً وصل می‌شوند. برای اتصال، باید حداقل یک نتیجه قابل استفاده برای پروتکل انتخابی وجود داشته باشد. اگر نتایج ذخیره‌شده هنوز معتبر باشند، برنامه می‌تواند دوباره از آن‌ها استفاده کند."],
        ["چه زمانی دوباره بهینه‌سازی کنم؟",
          "اگر شبکه وای‌فای یا اینترنت همراه را عوض کرده‌اید، نود قبلی قطع یا کند شده، یا پروتکل جدید نتیجه ذخیره‌شده ندارد، دوباره بهینه‌سازی کنید. اگر گزینه ادامه را می‌بینید، می‌توانید اسکن متوقف‌شده را از سر بگیرید."],
        ["اگر بهینه‌سازی طول کشید یا نودی پیدا نشد چه کنم؟",
          "ابتدا از دسترسی دستگاه به اینترنت مطمئن شوید و صبر کنید تا اسکن فعلی تمام شود. اگر نتیجه‌ای پیدا نشد، شبکه یا پروتکل را تغییر دهید و دوباره امتحان کنید. در نسخه‌هایی که تنظیم شدت اسکن دارند، شدت بالاتر ممکن است زمان بیشتری ببرد."],
      ]],
      routing: ["مسیریابی سراسری، تفکیکی و منطقه‌ای", [
        ["فرق مسیریابی سراسری و تفکیکی چیست؟",
          "حالت سراسری ترافیک برنامه‌هایی را که به کلاینت می‌رسد از WARP عبور می‌دهد. حالت تفکیکی با قواعد تعیین می‌کند ترافیک مستقیم برود یا از WARP بگذرد. نسخه‌هایی که از TrashVPN Rules استفاده می‌کنند ابتدا سرویس‌های تعیین‌شده برای WARP، سپس قواعد شبکه محلی و منطقه انتخابی را بررسی می‌کنند. بقیه ترافیک از WARP می‌گذرد."],
        ["چین، روسیه یا ایران را انتخاب کنم؟ آیا IP خروجی عوض می‌شود؟",
          "در Android یا نسخه اپل، در تنظیمات بخش مسیریابی منطقه‌ای را انتخاب کنید که می‌خواهید مستقیماً به مقصدهای محلی آن دسترسی داشته باشید. سپس مسیریابی تفکیکی را در صفحه اصلی فعال کنید. این گزینه قواعد اتصال مستقیم را تعیین می‌کند. خروجی WARP همچنان به شبکه و Cloudflare بستگی دارد."],
        ["چرا پس از تغییر منطقه، برنامه موقتاً از حالت سراسری استفاده می‌کند؟",
          `قواعد چین همراه نسخه Android و اپل ارائه می‌شوند. قواعد ایران و روسیه را باید دانلود کرد. تا وقتی قواعد قابل استفاده منطقه انتخابی در دسترس نباشد، برنامه موقتاً از حالت سراسری استفاده می‌کند. در تنظیمات بخش مسیریابی، قواعد را دانلود یا به‌روزرسانی کنید و وضعیت را دوباره بررسی کنید. <a href="${SOURCE.rules}">مخزن قواعد مسیریابی</a>.`],
        ["در Windows گزینه‌های پروکسی، TUN، سراسری و تفکیکی چه کاربردی دارند؟",
          "پروکسی سیستم برای برنامه‌هایی است که از تنظیمات پروکسی Windows پیروی می‌کنند. TUN با آداپتور مجازی برنامه‌های بیشتری را پوشش می‌دهد و ممکن است به دسترسی مدیر نیاز داشته باشد. حالت سراسری یا تفکیکی مسیر ترافیک پس از رسیدن به کلاینت را تعیین می‌کند. کد فعلی Windows از قواعد اتصال مستقیم چین استفاده می‌کند. انتخاب منطقه در نسخه Android و اپل در دسترس است."],
      ]],
      connection: ["پروتکل، شبکه و IP خروجی", [
        ["از کدام پروتکل استفاده کنم؟",
          "ابتدا با پروتکل فعلی بهینه‌سازی کنید. اگر نودی پیدا نشد یا اعتبارسنجی اتصال ناموفق بود، یکی دیگر از گزینه‌های WireGuard (WG)، AmneziaWG (AWG) یا MASQUE را که در برنامه می‌بینید انتخاب کنید و دوباره بهینه‌سازی کنید. روش‌های انتقال MASQUE و گزینه‌های اتصال تودرتو بسته به پلتفرم فرق می‌کنند."],
        ["چه زمانی بین IPv4 و IPv6 جابه‌جا شوم؟",
          "اگر شبکه شما IPv6 دارد، می‌توانید آن را در نسخه‌هایی که تنظیم خانواده آدرس دارند امتحان کنید. اگر بهینه‌سازی یا اتصال شکست خورد، یا برخی سرویس‌ها در دسترس نبودند، به IPv4 برگردید. WARP-in-WARP در Android و نسخه اپل از IPv4 استفاده می‌کند."],
        ["چرا موقعیت IP خروجی عوض می‌شود؟ می‌توانم آن را ثابت نگه دارم؟",
          "IP خروجی Cloudflare و موقعیتی که سایت‌ها تشخیص می‌دهند ممکن است پس از اتصال دوباره یا تغییر شبکه یا نود عوض شود. TrashVPN نمی‌تواند IP ثابت یا کشور خروجی مشخصی را تضمین کند. اگر سایت بررسی IP مشمول قواعد اتصال مستقیم باشد، ممکن است IP عمومی اصلی شما را نشان دهد."],
      ]],
      troubleshooting: ["رفع مشکل و گزارش اتصال", [
        ["چرا بعد از بهینه‌سازی موفق، اتصال برقرار نمی‌شود؟",
          "بهینه‌سازی وضعیت شبکه را هنگام آزمایش نشان می‌دهد. اتصال ممکن است به مجوز سیستم و تأیید خروجی نیاز داشته باشد. مجوز VPN را بررسی کنید، هر VPN یا پروکسی دیگری را که فعال است قطع کنید و دوباره بهینه‌سازی کنید. اگر مشکل ادامه داشت، شبکه یا پروتکل دیگری را امتحان کنید."],
        ["چرا با وجود اتصال، یک برنامه یا سایت باز نمی‌شود؟",
          "چند سایت دیگر را امتحان کنید تا مشخص شود مشکل فقط به یک سرویس مربوط است یا کل اتصال را تحت تأثیر قرار می‌دهد. حالت سراسری یا تفکیکی را بررسی کنید. در Windows اگر برنامه از پروکسی سیستم پیروی نمی‌کند، TUN را امتحان کنید. اگر مشکل ادامه داشت، گزارش تشخیص اتصال یا لاگ را ببینید."],
        ["برای گزارش مشکل چه اطلاعاتی بفرستم؟",
          "پس از تکرار مشکل، گزارش تشخیص اتصال را در Android یا نسخه اپل و لاگ را در Windows بررسی کنید. مدل دستگاه، نسخه سیستم و کلاینت، نوع شبکه، پروتکل، حالت مسیریابی و پیام خطا را بفرستید. پیش از اشتراک‌گذاری لاگ، کلیدها و توکن‌ها یا سایر اطلاعات حساس را حذف کنید."],
      ]],
      "source-and-export": ["خروجی نودها و کد منبع", [
        ["می‌توانم از نودهای بهینه‌شده در کلاینت دیگری استفاده کنم؟",
          "در نسخه‌هایی که قابلیت خروجی گرفتن از نود دارند، می‌توانید پیکربندی نودهای معتبر ذخیره‌شده را کپی کنید. قالب‌های موجود به پلتفرم و پروتکل بستگی دارند. قالب سازگار با کلاینت مقصد را انتخاب کنید. پیکربندی خروجی ممکن است اطلاعات ورود WARP داشته باشد، پس آن را خصوصی نگه دارید."],
        ["کد منبع و محل ثبت مشکل کجاست؟",
          `کد منبع را ببینید یا مشکل را در مخزن مربوط ثبت کنید. <a href="${SOURCE.apple}">iOS / macOS</a> · <a href="${SOURCE.android}">Android</a> · <a href="${SOURCE.windows}">Windows</a> · <a href="${SOURCE.rules}">قواعد مسیریابی</a>.`],
      ]],
    },
  },
};

function renderHelp() {
  const data = HELP[detectLocale()] || HELP.en;
  const topics = Object.entries(data.topics);
  const nav = document.querySelector("[data-help-nav]");
  const content = document.querySelector("[data-help-content]");

  setDocumentMeta({ title: data.title, description: data.description });
  document.querySelector("[data-help-title]").textContent = data.title;
  const search = document.querySelector("[data-help-search]");
  const empty = document.querySelector("[data-help-empty]");
  search.placeholder = data.search;
  search.setAttribute("aria-label", data.search);
  nav.setAttribute("aria-label", data.navigation);

  // Titles, questions, and HTML answers come from the localized copy above.
  nav.innerHTML = topics.map(([id, [title]]) => `
    <a href="#${id}">
      <svg class="icon" aria-hidden="true"><use href="assests/icons.svg#${TOPIC_ICONS[id]}"></use></svg>
      ${title}
    </a>
  `).join("");
  content.innerHTML = topics.map(([id, [title, questions]]) => `
    <article class="help-article" id="${id}" aria-labelledby="${id}-title" hidden>
      <h2 id="${id}-title" tabindex="-1">${title}</h2>
      ${questions.map(([question, answer], index) => `
        <details class="help-question"${index === 0 ? " open" : ""}>
          <summary>${question}</summary>
          <p>${answer}</p>
        </details>
      `).join("")}
    </article>
  `).join("");

  const links = [...nav.querySelectorAll("a")];
  const articles = [...content.querySelectorAll("article")];

  function filterTopics() {
    const query = search.value.trim().toLowerCase();
    const selected = links.find((link) => link.hash === location.hash) || links[0];

    articles.forEach((article, index) => {
      const link = links[index];
      const active = !query && link === selected;
      if (active) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");

      const matchesTitle = link.textContent.toLowerCase().includes(query);
      let matched = false;
      for (const question of article.querySelectorAll("details")) {
        question.hidden = !matchesTitle && !question.textContent.toLowerCase().includes(query);
        if (!question.hidden) matched = true;
      }
      article.hidden = query ? !matched : !active;
    });
    empty.textContent = articles.every((article) => article.hidden) ? data.empty : "";
  }

  function selectTopic() {
    search.value = "";
    filterTopics();
    const active = nav.querySelector("[aria-current]");
    if (nav.scrollWidth > nav.clientWidth) {
      nav.scrollLeft += active.getBoundingClientRect().left - nav.getBoundingClientRect().left
        - (nav.clientWidth - active.offsetWidth) / 2;
    }
    return content.querySelector("article:not([hidden])");
  }

  search.addEventListener("input", filterTopics);
  nav.addEventListener("click", (event) => {
    const link = event.target.closest("a");
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, "", link.hash);
    const topic = selectTopic();
    topic.querySelector("h2").focus({ preventScroll: true });
    if (topic.getBoundingClientRect().top < 70) topic.scrollIntoView();
  });
  window.addEventListener("hashchange", selectTopic);
  selectTopic();
}

document.addEventListener("DOMContentLoaded", renderHelp);
