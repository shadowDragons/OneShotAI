# 开源与安全检查

检查日期为 2026-12-12。范围覆盖三个私有源仓库的默认分支快照、合并后的 Git 文件和当前依赖锁。建议暂缓公开整个仓库，官网和 App 构建当前适合在本地验证。

## 公开源码前

| 问题 | 证据与处理 |
| --- | --- |
| 两个不同的模型 API Key 已入库 | 移动端原 `app/constants/FunctionTypes.ts` 第 445、451 行重复使用同一把 Key，官网原 `.env.local` 第 7 行使用另一把。合并版已移除，移动端默认没有上游 AI 地址。到模型服务商撤销两把旧 Key，并查看使用和计费记录。已发布的旧安装包如含旧 Key，撤销后也需要更新。 |
| 旧环境连接信息与内部产物 | 官网原 `.env.local` 还含 Supabase 项目信息、`anon` JWT 和 Stripe 价格 ID。JWT 的角色为 `anon`，需要核查原 Supabase 项目的 RLS、Storage 策略和实际对外权限。合并版只保留空白环境示例，省略旧开发安装二维码、翻译日志和 EAS 项目绑定。RevenueCat 的 Apple SDK Key 是客户端公开标识，已改为由各部署者配置。 |
| 授权范围未确认 | 官网的 [LICENSE](apps/landing/LICENSE) 与 README 写明 MIT，[package.json](apps/landing/package.json) 标记 Commercial。需要核定模板具体版本和许可范围。移动端与原型未附许可证，需要由权利人选择并注明。字体、头像、插画及截图的重新分发许可也要逐项确认。 |

## 公开部署前

- 官网的 Next.js 锁定在 `15.0.3`，命中远程代码执行及 Middleware 鉴权绕过公告。管理页已改用服务端 `getUser()` 校验身份，仍需升级 Next.js 及相关依赖并复测鉴权。([RSC 安全公告](https://github.com/advisories/GHSA-9qr9-h5gf-34mp)，[Middleware 安全公告](https://github.com/advisories/GHSA-f82v-jwr5-mffw))
- 官网按实际使用的 pnpm 锁运行 `pnpm audit --prod`，报告 9 条严重和 91 条高危告警。移动端按重建后的 npm 锁运行 `npm audit --package-lock-only --omit=dev`，报告 4 个严重和 25 个高危依赖项。两个工具的计数口径不同，也包含传递依赖，是否可从生产入口触发仍需逐项核实。静态原型已移除未使用的 Expo/npm 依赖。
- 移动端会将图片和对话发给 AI 网关。[聊天页](apps/mobile/app/chat.tsx) 和 [图像结果页](apps/mobile/app/imageResult.tsx) 可从路由取得 URI，再由 [AIContext](apps/mobile/app/context/AIContext.tsx) 读取文件。发布前应限定输入来自应用内已确认的拍照或选图流程，限制大小及类型，并在网关执行账号认证、会员权限校验和限流。客户端订阅状态目前主要控制界面。
- [历史数据库](apps/mobile/app/utils/db.ts) 以 SQLite 保存会话，部分页面仍记录对话或图片 URI。发布前应收敛敏感日志，确认本地删除与备份行为，并将实际 AI 服务供应商、图片传输时机和保留时间更新到 [隐私政策](apps/landing/app/(policy)/privacy-policy/page.tsx)。

检查未连真实 AI、Supabase、Stripe 或 RevenueCat 环境，旧凭据状态与线上权限需要在各服务方核实。

## 合并版验证

- 官网在无服务凭据的环境中完成 Next.js 生产构建，构建配置跳过类型检查。
- 移动端通过 TypeScript 检查、现有 Jest 测试和 Expo iOS JavaScript 打包。真机拍照、购买和 AI 服务端联调尚未验证。
- 静态原型的 12 个 HTML 文件通过本地链接检查。
- 合并版经 Gitleaks 扫描无命中，并逐值确认两把原始模型 Key 等旧配置值未进入跟踪文件。
