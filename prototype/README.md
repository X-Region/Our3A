# 晴海市 · 可玩原型

本目录独立运行。使用 Node.js 22.12+ 和 npm，执行以下命令。

```sh
npm ci
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

打开 http://127.0.0.1:5173/ 。WASD 或方向键驾驶，空格刹车，R 重置，M 选区，F 点赞，G 打赏。排行榜在驾驶画面下方。金币、点赞和打赏只保存在浏览器本地。

## 验证

- `npm run build` 生成静态文件至 dist/。
- `python -I tools/check_world.py` 校验早期 JSON 建筑样例。
- `python bandwidth_demo.py` 比较两种建筑描述的压缩体积，使用 Python 3.12 标准库。
- 浏览器测试需要先启动开发服务器，然后在另一终端进入此目录，执行以下命令。截图保存在 screenshots/，不随源码提交。

```sh
python -m pip install playwright pillow
python -m playwright install chromium
python tools/smoke.py
```

## 原型边界

当前游戏采用 96 米演示网格。早期 [128 米地块实验](CONTRIBUTING.md) 和 [带宽方案](广州共建城市-带宽方案.md) 是独立实验，样例 JSON 不会加载进当前游戏。排名中的 KiB 是模拟值。当前未接入 GitHub 账号、投稿后端、多人联机或真实结算。

crew.webp 为本原型生成的原创角色图集，作者昵称为虚构样例。
