# AI 一拍通 · OneShotAI

AI 一拍通是一个拍照答疑应用。这个仓库包含 Expo 客户端、Next.js 官网和早期 HTML 原型。

| 目录 | 内容 | 本地入口 |
| --- | --- | --- |
| [apps/mobile](apps/mobile) | Expo 移动端，相机、相册、对话和本地历史 | `npm ci`，然后 `npm start` |
| [apps/landing](apps/landing) | Next.js 官网、使用说明和隐私政策 | `pnpm install --frozen-lockfile`，然后 `pnpm dev --hostname 127.0.0.1` |
| [apps/prototype](apps/prototype) | 早期静态 HTML 原型 | 打开 [index.html](apps/prototype/index.html) |

在对应目录执行命令。移动端和官网的构建验证使用 Node.js 22，官网的 `package.json` 指定 pnpm 9.5.0。原型的样式和示例图片需要访问外部 CDN。

## 本地配置

- **移动端**，复制 [配置示例](apps/mobile/.env.example) 为 `.env.local`。AI 功能需要自己部署或控制的 HTTPS 网关。将 `EXPO_PUBLIC_AI_PROXY_URL` 设为接收 OpenAI 兼容请求的完整地址，例如 `https://gateway.example.com/v1/chat/completions`。模型密钥只配置在网关。客户端目前给网关发送 JSON 请求，尚未接入用户认证。仅在受控网络中联调，正式提供服务前接入用户认证、配额和限流。订阅为可选项，可填入自己项目的 RevenueCat 公开 SDK Key。
- **官网**，复制 [配置示例](apps/landing/.env.example) 为 `.env.local`。首页和隐私政策可本地查看，启用登录时配置自己的 Supabase 项目。服务角色密钥只用于服务端。依赖安全问题解决前仅在本机开发验证。

## 来源

本仓库从三个源仓库的默认分支快照合并，初始提交包含合并与脱敏结果。

- 移动端，`oneShotAI-2`，`0f4cc22`
- 官网，`oneshotai-landpage`，`143ccb2`
- 原型，`oneShotAI-html`，`8913522`

公开源码前须确认各部分的许可证与素材授权。发布前待办见 [开源与安全检查](SECURITY-REVIEW.md)。
