# Our3A

一人一块街区，用代码共同建设一座可以自由驾驶的城市。

![晴海市驾驶原型](docs/harbor-city.png)

## 试玩晴海市

安装 Node.js 22.12 或更高版本，使用支持 WebGL 2 的浏览器。在仓库根目录运行以下命令。

```sh
cd prototype
npm ci
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

打开 [本地试玩页](http://127.0.0.1:5173/)，用 WASD 驾驶，按 M 选择街区，向下滚动查看社区榜单。手机视口提供方向按钮。

[原型说明与测试](prototype/README.md) · [架构规划](docs/architecture.md) · [参与指南](CONTRIBUTING.md)

## 目前进度

可运行版本完整保留在 `prototype/`。其中九个街区由浏览器本地生成，作者、模型信息、金币和下载体积都是演示数据。正式模块的目录用于约定开发边界，还没有接入原型。

社区主要贡献建筑、材质与街景，中心组维护玩法、载具与经济。建模榜单计划以每 KiB 区块增量下载量获得的有效点赞数排序。

## 相关仓库

- [Our3A-CLI](https://github.com/X-Region/Our3A-CLI) · 认领、预览与投稿工具
- [Our3A-Web](https://github.com/X-Region/Our3A-Web) · 官网、作者主页与榜单
- Our3A-Server · 组织私有服务，负责身份、地理数据、世界状态和结算

目前尚未确定项目代码及美术素材的对外许可。
