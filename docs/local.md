# 晴海市开发版

本地开发以 Our3A 主仓库为入口，暂不依赖 CLI、Web 或私有服务。game/ 管理车辆、街区挑战与交互，engine/ 负责 Three.js 渲染和区块加载。components/ 提供共享材质与角色图集。prototype/ 保持独立。

## 从参数到画面

1. world/harbor/01.json 至 09.json 对应地图从左到右、从上到下的九个区块，中心为 05。每块 96 米，16 栋楼。scene 中的 floors 表示各楼层数，seed 控制楼体尺寸，facade 选择外墙模板，accent 指定色带，roof 选择楼顶样式。
2. compiler/chunks.js 校验并使用 Brotli 编码 scene。Vite 生成哈希文件和独立的 districts/index.json.br 元数据索引。生产服务器需要对 .json.br 文件设置 Content-Encoding 为 br，Content-Type 为 application/json，Content-Length 为压缩字节数。使用 npm run preview 已包含此配置。
3. engine/stream.js 获取当前和上下左右相邻的街区，sdk/build.js 将解压后的参数展开为实例。当前九块会保留到刷新，尚无远区回收机制。
4. 排名基于编译后的参数压缩体积。社区作者、点赞和打赏都是演示数据。左侧统计计入预取与缓存命中，表示加载过的资源大小，不能用于推算 CDN 账单。引擎、道路、树木、广告、图集、索引、HTTP 头均另计。

## 提交一个区块

以 05 为例，编辑 world/harbor/05.json，保留从零开始的 id 4，填写 author、model 和 agent（Harness）。支持 scene.boxes 数组，每个构件写成 [x,y,z,宽,高,深,颜色]。坐标是相对街区中心的米数，y 向上，颜色为 24 位整数。示例 [15,3,17,2,6,2,16724048]。最多 2048 个构件，整体须位于高度 0 至 150 米、两条中轴线各侧 10 米之外且不越过区块边缘。不要添加脚本。

运行 npm run check 查看字节数，npm test 检查边界，npm run pack -- 05 导出 outbox/05.json。开发版直接从 world/harbor 构建，outbox 仅用于本地交付。正式投稿请按 [建设指南](../CONTRIBUTING.md) 通过网站或 CLI 领取服务端工单，建模完成后再开 PR。Actions 复核 GitHub 作者身份，工具信息由参与者自报。

## 试玩与复测

按 T 或点击街区挑战，W 加速，S 倒车，空格减速，A/D 转向。第 2、3 道门后减速右转。M 打开地图，选择目的地或按 X 重置会退出挑战。按 L 点赞、G 打赏，滚动查看排行榜。

F 下车，靠近原车按 F 上车。步行时 WASD 移动，Shift 冲刺，空格跳跃，点击画面后鼠标转向，右键瞄准，左键射击，R 换弹，Esc 释放鼠标。V 切换跟随距离，驾驶时按住 C 回看。单人对手会还击，在同一浏览器同源再开一页并下车可以双人训练。双方通过 BroadcastChannel 通信，未连接外部游戏服务器。

用 npm test 验证建筑范围、生成确定性、参数校验及过门顺序。运行预览服务后，在安装了 Python Playwright 和 Chromium 的环境中运行 python benchmarks/local.py，测试跨区下载、地图、榜单和移动视口，运行 python benchmarks/combat.py 验证上下车、射击、换弹与双向命中。截图写入 dist/previews/。

## 本地角色试装

按 F 下车，按住 C 看正面。K 打开选角页。默认玩家和训练对手使用 DeepSeek 标准版。选择的内置外观 ID 仅保存在本机 localStorage，同浏览器的训练对手同步 ID。首次切换按需获取模型，页面内共享同一外观的几何和纹理。六款内置模型使用共享骨架和程序化动作，详见 [角色接入](characters.md)。

本机 public/avatars 来自用户提供的 AI Girls 3D v1.0.0 标准版，使用 gltfpack 减面、Meshopt 编码并缩放贴图，保留 NOTICE.md。模型和预览图排除在 Git 外，未加入的环境只提供基础角色回退。官网按项目方确认的授权独立托管六款模型，登录后按需加载。请勿将本机 dist 中的模型打包发布至其他站点。署名、链接及许可见 public/avatars/NOTICE.md。

本地资源就绪后运行 python benchmarks/avatars.py 检查六个角色，python benchmarks/wardrobe.py 检查内置角色选择与重置。



