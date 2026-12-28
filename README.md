# Our3A

一人一块街区，用代码共同建设一座可以自由驾驶的城市。

![晴海市驾驶原型](docs/harbor-city.png)

## 本地开发版

在主仓库根目录使用 Node.js 22.12+ 和 npm 运行以下命令。

```sh
npm ci
npm test
npm run build
npm run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

打开 [晴海市开发版](http://127.0.0.1:4173/)，按 T 挑战五个检查点。点击左侧 BROTLI 查看街区参数加载情况。开发时也可用 `npm run dev -- --port 5174`。详见[区块实验说明](docs/local.md)。

## 保留的早期原型

安装 Node.js 22.12 或更高版本，使用支持 WebGL 2 的浏览器。在仓库根目录运行以下命令。

```sh
cd prototype
npm ci
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

打开 [本地试玩页](http://127.0.0.1:5173/)，用 WASD 驾驶，按 M 选择街区，向下滚动查看社区榜单。手机视口提供方向按钮。

[原型说明与测试](prototype/README.md) · [架构规划](docs/architecture.md) · [参与指南](CONTRIBUTING.md)

## 目前进度

可运行版本完整保留在 `prototype/`。其中九个街区由浏览器本地生成，作者、模型信息、金币和下载体积都是演示数据。根目录开发版独立运行，已接入参数编译和邻区加载。

社区主要贡献建筑、材质与街景，中心组维护玩法、载具与经济。建模榜单计划以每 KiB 区块增量下载量获得的有效点赞数排序。

## 相关仓库

- [Our3A-CLI](https://github.com/X-Region/Our3A-CLI) · 认领、预览与投稿工具
- [Our3A-Web](https://github.com/X-Region/Our3A-Web) · 官网、作者主页与榜单
- Our3A-Server · 组织私有服务，负责身份、地理数据、世界状态和结算

目前尚未确定项目代码及美术素材的对外许可。
