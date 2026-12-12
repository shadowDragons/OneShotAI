# AI 一拍通 · OneShotAI

AI 一拍通是一个拍照答疑应用。这个仓库包含 Expo 客户端、Next.js 官网和早期 HTML 原型。

| 目录 | 内容 | 本地入口 |
| --- | --- | --- |
| [apps/mobile](apps/mobile) | Expo 移动端，相机、相册、对话和本地历史 | `npm ci`，然后 `npm start` |
| [apps/landing](apps/landing) | Next.js 官网、使用说明和隐私政策 | `pnpm install --frozen-lockfile`，然后 `pnpm dev --hostname 127.0.0.1` |
| [apps/prototype](apps/prototype) | 早期静态 HTML 原型 | 打开 [index.html](apps/prototype/index.html) |

在对应目录执行命令。移动端和官网使用 Node.js 22，官网的 `package.json` 指定 pnpm 9.5.0。移动端使用 Expo SDK 54，要求 Node.js 22.13 或更高版本。`npm ci` 会为 Metro 与 query-string 应用兼容补丁。拍照、选图和订阅需要相应的原生开发构建及设备权限。原型的样式和示例图片需要访问外部 CDN。

## 本地配置

- **移动端**，复制 [配置示例](apps/mobile/.env.example) 为 `.env.local`。将 `EXPO_PUBLIC_AI_PROXY_URL` 设为自建网关的完整 HTTPS 地址，在 iOS 或 Android 应用的「设置 → AI 网关」输入管理员发放的访问令牌。生成图默认从网关的 HTTPS 主机加载，使用独立图片域名时，可配置 `EXPO_PUBLIC_AI_IMAGE_HOSTS`。RevenueCat SDK Key 为可选配置。
- **官网**，复制 [配置示例](apps/landing/.env.example) 为 `.env.local`。首页和隐私政策可本地查看。管理页在未配置 Supabase 或未登录时会回到首页。

## AI 网关

仓库提供 `POST /api/ai/chat/completions`。按下列步骤配置自建环境。

1. 在自己的 Supabase 项目执行 [网关数据库迁移](apps/landing/sql/ai_gateway.sql)，在官网服务端配置 `NEXT_PUBLIC_SUPABASE_URL` 和 `SUPABASE_SERVICE_ROLE_KEY`。只有服务角色能调用配额函数。
2. 在官网服务端配置 `AI_UPSTREAM_URL`、`AI_UPSTREAM_KEY` 和 `AI_UPSTREAM_TEXT_MODEL`。上游地址为固定的 HTTPS Chat Completions 端点。启用图像生成时，另填供应商兼容的 `AI_UPSTREAM_IMAGE_MODEL`。服务端密钥仅配置在官网服务端。
3. 为每位使用者生成独立令牌，并把对应的 SHA-256 十六进制哈希写入 `ai_gateway_credentials.token_hash`，同时设置 `expires_at`。图像生成权限由 `allow_images` 控制，默认关闭。默认配额为每分钟 6 次、每天 60 次，按 UTC 计数。撤销时为对应记录设置 `revoked_at`。数据库只存哈希，令牌原文通过安全渠道交给使用者。
4. 将移动端的网关地址设为部署域名加上 `/api/ai/chat/completions`。接入层需接受最多 7 MiB JSON 请求，同时为匿名流量设置连接和请求超时。使用者在设备上输入的令牌存入 Keychain 或 Android Keystore，绑定到所配置的网关地址。

可用以下命令离线生成令牌和哈希：

```sh
oneshot_token="$(openssl rand -base64 32 | tr '+/' '-_' | tr -d '=\n')"
printf '%s\n' "$oneshot_token"
printf '%s' "$oneshot_token" | shasum -a 256
unset oneshot_token
```

请求使用到期前的令牌并预扣配额。服务端按配置选择模型，校验图片与 JSON 大小，并限制输出 token。客户端购买状态保留在 RevenueCat。图像生成权限由网关管理员授予，购买和服务器授权的同步需由运营方配置。

## 来源

本仓库从三个源仓库的默认分支快照合并，初始提交包含合并与脱敏结果。

- 移动端，`oneShotAI-2`，`0f4cc22`
- 官网，`oneshotai-landpage`，`143ccb2`
- 原型，`oneShotAI-html`，`8913522`

公开源码前须确认各部分的许可证与素材授权。发布前待办见 [开源与安全检查](SECURITY-REVIEW.md)。
