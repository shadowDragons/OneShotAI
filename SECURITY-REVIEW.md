# 开源与安全检查

检查范围包括三个原私有仓库的默认分支快照、合并版源码、依赖锁及本地构建。合并仓暂适合私有维护。完成密钥撤销与授权核实后，可再决定公开源码。部署前还要完成服务端接入及验证。

## 已处理

- 合并版已移除两把旧模型 API Key、官网 `.env.local`、旧开发安装二维码、翻译日志和 EAS 项目绑定。RevenueCat 公开 SDK Key 由各部署者配置。模型 API Key 只存放在部署者的 AI 网关。
- 官网更新至 Next.js `15.5.29`，两条原有安全告警在当前依赖扫描中已消失。管理页通过服务端 Supabase `getUser()` 校验，未配置 Supabase 或访客未登录时会跳回当前语言的首页。[远程代码执行公告](https://github.com/advisories/GHSA-9qr9-h5gf-34mp) · [鉴权绕过公告](https://github.com/advisories/GHSA-f82v-jwr5-mffw)
- 移动端更新至 Expo SDK 54。相机和相册照片进入应用缓存，重新编码后再由用户确认发送。路由只携带照片编号，历史会话从数据库获取图片路径。AI 上传前校验路径、大小和文件格式，普通 Markdown 禁止自动加载图片和打开链接。生成图片仅加载配置的 HTTPS 主机。
- 清理对话内容、订阅对象、图片 URI 和生成脚本 Token 等调试日志，并按实际数据流修改 [隐私政策](apps/landing/app/(policy)/privacy-policy/page.tsx)。附上 Space Mono 与 Geist 的 SIL OFL 文本。[Space Mono](https://github.com/google/fonts/blob/main/ofl/spacemono/OFL.txt) · [Geist](https://github.com/vercel/geist-font/blob/main/OFL.txt)

## 公开源码前

1. 在模型服务商后台撤销两把旧 Key，并查看调用及计费记录。移动端使用的 Key 位于原 `app/constants/FunctionTypes.ts` 第 445、451 行。官网使用的 Key 位于原 `.env.local` 第 7 行。若历史安装包含旧 Key，撤销后需更换安装包。
2. 核查原 Supabase 项目的 RLS、Storage 权限及实际数据访问。原官网配置里出现的是 `anon` JWT，权限依赖 Supabase 的实际策略。
3. 核实许可证。官网原模板 `fengyunzaidushi/ship-saas-one-click` 在 `cf87e36` 同时存在 MIT [LICENSE](apps/landing/LICENSE) 和 Commercial [包元数据](apps/landing/package.json)。移动端及 HTML 原型需由权利人指定许可证。官网公开目录和模板资源目录里的 70 个图片文件中，65 个与上游模板逐字节一致。另 5 个为 `public/imgs/logo.png`、`public/imgs/section-1.png` 至 `section-3.png` 和 `public/og.png`。发布前需确认上游素材的再分发权，并核对这 5 个文件及移动端图标的来源。[上游模板](https://github.com/fengyunzaidushi/ship-saas-one-click/tree/cf87e36)

## 公开部署前

- 官网 `pnpm audit --prod` 为 0 条严重、0 条高危、21 条中危告警。移动端 `npm audit --package-lock-only --omit=dev` 为 0 个严重、0 个高危、22 个中危依赖项。两个工具的计数口径不同，告警包含传递依赖。
- 已实现 [AI 网关](apps/landing/app/api/ai/chat/completions/route.ts) 与 [数据库迁移](apps/landing/sql/ai_gateway.sql)。网关验证独立的到期令牌，以数据库行锁扣减分钟和日配额，按服务端配置控制图像权限与模型，并限制请求体、图片和输出。移动端令牌存入系统安全存储。部署者仍需应用迁移、发放令牌、配置模型服务、核实数据留存与删除条款。网关管理员单独授予图像权限，当前未自动同步 RevenueCat 购买。
- 上传后的对话保存在本地 SQLite。缓存图片可能由系统清理。删除本地会话无法撤回发往服务端的数据。真实账号、AI 网关、相机、相册和购买操作仍需联调和真机验证。

## 本地验证

- 官网完成 Next.js 生产构建，Next.js 仍沿用原构建配置跳过类型检查。本地 HTTP 检查验证中英文首页、隐私政策、未登录管理页跳转。
- 移动端用 `npm ci` 验证安装补丁，查询参数的解析和序列化检查、TypeScript、5 项 Jest 测试、Expo iOS 与 Android JavaScript 打包均通过。
- Gitleaks 检查合并版的 Git 提交。新增网关和移动端令牌功能仅做静态检查，未启动服务或联调。
