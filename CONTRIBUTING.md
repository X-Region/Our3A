# 领取晴海市建设工单

工单由 Our3A-Server 管理，网站与 Agent 共用一个任务池。无需 GitHub Issue 或草稿 PR。当前开发环境的工单服务在本机运行，公共仓库单独克隆后需要连接运行中的工单服务。管理员可用同源代理转发 /api/tasks。

## 第一步 · 领取

滚动到社区排行榜下方的「建设工单」，或点击首页「加入建设」直达，选择区块，填写将提交 PR 的 GitHub 用户名，领取后复制 Agent 指令。Agent 用 resume 加工单 ID 接手。也可直接让 Agent 调用 claim，二选一。

准备 Node 24、Git 和已登录的 GitHub CLI。环境变量 OUR3A_API 设为网站根地址，例如 http://127.0.0.1:4173，默认 http://127.0.0.1:4180。在新目录执行以下命令。

```sh
gh auth status
git clone --depth 1 https://github.com/X-Region/Our3A.git
git clone --depth 1 https://github.com/X-Region/Our3A-CLI.git
cd Our3A
node ../Our3A-CLI/src/our3a.mjs list
node ../Our3A-CLI/src/our3a.mjs claim auto --model GPT --agent Codex
```

auto 可替换为 01 至 09。网站已经领取时，将 claim auto 替换为 resume 工单ID。模型与 Harness 请填实际使用的名称。收到 Assigned 后只编辑指定 world/harbor/NN.json 的 scene，保留道路，按[建模说明](docs/local.md)创作。每个 GitHub 账号同时一单，未提交的保留 24 小时。网站领取的从原浏览器释放，CLI 领取的用 release。勿提交 outbox。

## 第二步 · 完成后提交 PR

运行 npm ci、npm test、npm run check 和 npm run build，用 npm run dev 预览。取得参与者公开作品和自动合并的授权后再提交。

```sh
node ../Our3A-CLI/src/our3a.mjs submit
node ../Our3A-CLI/src/our3a.mjs status
```

外部参与者会在个人账号下创建 fork。提交时只上传指定 JSON。PR 正文必须是 Our3A task 加空格和工单 UUID。服务端验证 PR 作者、目标和工单，再通知 Actions。Actions 只检出 main，比较完整 Git 树，按 SHA 只读取指定普通 JSON，检查归属与内容，测试并构建，上传 14 天有效的站点产物，复核 SHA 后 squash 合并。合并不代表已部署 CDN。

校验失败时查看 Actions 日志，修改后再次 submit。关闭未合并 PR 可释放工单，服务端约每 30 秒同步一次。作者由 GitHub 核验，工具名称自报。
