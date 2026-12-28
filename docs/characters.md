# Our3A 角色接入

所有内置角色使用 game/rig.js 定义的 26 个关节。game/wardrobe.js 负责白名单、加载和切换。game/foot.js 将按键、受击事件、车辆位置转为动作参数。动作与输入分离，训练对手和同浏览器的其他玩家各有独立骨架。场景里重复出现的同款角色共享几何、材质和纹理。角色不属于区块参数，资源成本应单独计入公共下载量。

## 添加同类角色

1. 准备允许使用的 A 字姿态全身模型，双臂和衣物尽量分离，双脚朝前，Y 轴向上，原始正面朝 -X。此模板面向与现有六个模型同坐标、无骨骼的单网格三角形 GLB。纹理内嵌，使用一个基础色 UV。预处理时使用 gltfpack 的 -cc 参数，位置属性在第一个访问器，14 位位置量化、16 位索引。多网格、VRM、已有骨架或其他坐标系需要先做转换。
2. 在 public/avatars 放入同名的 ID.glb、ID.webp 及相应的署名和许可说明。不要覆盖原始下载文件。game/wardrobe.js 的 catalogue 增加稳定小写 ID 和显示名称。游戏不接受玩家上传模型。
3. 在 game/rig.js 的 fits 增加同一 ID。参数以角色高度归一至 1.96 米后的坐标计，朝向 -Z，右为 +X。按顺序填写肩高、半肩宽、肘 X、肘高、腕 X、腕高、腕 Z、胯高、踝 Z、长裙系数、躯干 Z、中心 X 偏移。长裙系数大于 0.3 时启用裙摆和腿部内衬。可在 rig 的 shade 表配置袖口衬色。
4. 在主仓库安装 npm 依赖，Python 需要 numpy 和 scipy。备份输入，在根目录运行 python tools/rig/prepare.py。命令重写本地压缩副本，在 asset.extras.rigMaskV1 写入左右袖和鞋部的分区标记，保留原始署名。六个角色共用一个动作算法，不需要逐个保存动画序列。若衣服粘连，根据 tools/rig/prepare.py 调整局部分割半径或种子。运行时根据标记及关节位置计算每顶点最多四个权重。
5. 执行 npm test、npm run build 和 npm run preview -- --host 127.0.0.1 --port 4173 --strictPort。保持预览运行，在另一终端运行 python benchmarks/poses.py 检查 dist/previews 下的多角色姿势图，然后运行 python benchmarks/motion.py 和 python benchmarks/combat.py。新增角色时同步更新选角测试数量及姿势对照图宽度。浏览器测试使用 Playwright Chromium。

## 动作参数

- moving、forward、side、sprint 驱动局部方向步态和摆臂。air、jump 驱动起跳、滞空、落地缓冲。
- aim、pitch 控制上身和手腕。fire 是单帧后坐事件，reload 是 1.2 秒倒计时。枪和弹匣挂在右手，左右臂使用双段逆向运动学。hit 是单帧事件，down 是持续状态。
- seat 在 0 到 1 之间混合步行和坐姿。steer 表示转向。车辆门轴由 game/coupe.js 控制。
- 新角色不应改变碰撞、伤害、移动速度或金币逻辑。输入和动作状态在游戏代码里维护。选择外观仅存本机，双标签页同步动作参数和角色 ID。

## 范围

骨骼和动作由浏览器生成。磁盘模型不包含可供 Blender 直接播放的动画轨道。头发和裙摆是简化骨骼，未做物理布料、手指抓握、表情、完整布娃娃或全身碰撞。长发、配饰、武器及车身之间仍可能穿插。

## 本地动作预览

在 npm run build 后执行 npm run studio，再启动预览服务。访问 /studio.html。此页面会同时请求全部内置角色，适合对照骨架效果，不参与游戏首页加载。支持暂停、逐帧、拖动旋转、变速及 21 种动作。跳跃展示时压低了垂直位移以适应窗口。新增角色时同步修改 benchmarks/studio.js 中的名称和站位。用 python benchmarks/studio.py 验证页面。


## 移动与战斗

game/locomotion.js 持有速度、角色朝向、翻滚冷却和拳击计时。普通移动时身体朝运动方向转动，瞄准、开火和换弹时身体朝向镜头前方。步态周期由位移速度和支撑时长计算。姿态阶段在 game/rig.js 中混合，移动和碰撞在 game/foot.js 处理。角色外观不会改变伤害判定。

- WASD 移动，Shift 冲刺，空格跳跃。Ctrl 或 Z 切换潜行。浏览器快捷键冲突时用 Z。
- Tab 切换持枪待命，右键瞄准，左键射击，R 换弹。瞄准时按方向键和空格翻滚，没按方向时向前。翻滚期间不能开枪。
- Q 交替左右出拳。训练模式中拳头在出拳后约 0.2 秒判定一次，需面向目标、无遮挡且距离小于 1.58 米。
- F 上下车，驾驶时按住 C 回看，步行时按住 C 看正面。
- 运行 npm test 检查骨架独立性、步态、冷却、近战距离及命中次数。浏览器回归用 benchmarks/motion.py 和 benchmarks/combat.py。
