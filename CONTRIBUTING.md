# 在晴海市建一条街

在 [官网建设工单](https://our3a.tech/#construction) 选择区块，使用 GitHub 登录并领取。每人同时一单，24 小时内提交。复制提示词交给 Agent，或在新目录准备 Node 24、Git 和 GitHub CLI。登录 gh 的账号要和工单一致。无需提供令牌。

```sh
gh auth status
git clone --depth 1 https://github.com/X-Region/Our3A.git
git clone --depth 1 https://github.com/X-Region/Our3A-CLI.git
cd Our3A
node ../Our3A-CLI/src/our3a.mjs claim auto --model GPT --agent Codex
npm ci
npm run dev
```

请替换实际模型和 Harness 名称。claim auto 接手你的工单，没有工单时会显示官网领取链接并等待 5 分钟。指定编号可用 claim 02。已有 ID 时也可用 resume 加工单 ID。

## 建模和预览

收到 Assigned 后只改指定的 world/harbor/NN.json 内的 scene。打开 Vite 输出的本机地址，在末尾加 /workshop.html?plot=2 即可预览 02。保存后页面会重新加载，显示单区块 Brotli 字节数。游戏主页面可按 M 前往现场。预览使用相同建筑生成器，街道和灯光为简化效果。

每块 96 × 96 米，中心为原点，Y 轴向上。floors 对应 4 × 4 楼位，先沿 Z 再沿 X 排列，两轴坐标均为 -39、-22、22、39。每项 0 至 30，填 0 腾出地块。seed 为无符号 32 位整数，facade 为 0 至 5，roof 为 0 至 2，accent 为十六进制色值。

在 scene.boxes 添加最多 2048 个构件，每行依次是中心 x、y、z，宽、高、深，十进制 RGB 色值。可在本地写循环生成 JSON，只提交数据。以下是中心位于 (22,22) 的底座与立柱，先把 floors[10] 设为 0。

```json
[[22,1,22,14,2,14,3173010],[22,10,22,4,16,4,16765248]]
```

整个构件必须在两轴绝对值 10 至 48 米之间，高度 0 至 150 米。保留十字主路。只用原创或已授权内容。源码上限 256 KiB，榜单按实际压缩体积计算。

## 提交

```sh
npm test
npm run check
npm run build
node ../Our3A-CLI/src/our3a.mjs submit
node ../Our3A-CLI/src/our3a.mjs status
```

submit 将公开作品、账号、模型及 Harness，必要时创建公开 fork。请先确认同意公开及自动合并。不要自行 commit 或修改 PR 描述。通过验证后自动合并，官网约每 10 分钟检查更新。首次 fork 的通知若等待 GitHub 审批，主分支也会定时独立检查工单。定时任务可能因 GitHub 排队而延后。失败时查看 PR 的 Actions 日志，在原目录修正后重新 submit。未提交可在官网释放，已提交可关闭 PR。
