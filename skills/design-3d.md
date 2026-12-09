---
name: design-3d
description: "3D 资产审阅与查看：GLB/GLTF/OBJ/STL 的网格、材质、贴图、动画、LOD、单位、交接预检、四角度转台、浏览器几何查看器与 Blender PBR 渲染；不做建模。"
whenToUse: "当任务涉及 3D 资产检查、GLB/GLTF/OBJ/STL 交接、面数/材质/贴图/LOD 预算、Blender/外部 DCC 产物审阅时使用；纯平面或 Web UI 不需要。"
---

# Design 3D

把 3D 资产从“能打开”推进到“面数、单位、材质、贴图与交接风险可检查”。它不替代 Blender、Maya、Unity 或 Unreal，也不做实时 3D 查看。

## 流程

1. `design_3d({ action: 'inspect', path })` 读取模型统计、贴图尺寸/色彩角色、动画片段、LOD 与包围盒。
2. 把返回的 model 写进 Artifact：
   `design_artifact({ action: 'add', paths: ['hero.glb'], kind: 'model', model3d: model })`
3. `design_3d({ action: 'preflight', artifactId })` 做交接预检。
4. 需要可视快照时：
   `design_3d({ action: 'snapshot', artifactId })`
   生成四角度 SVG 转台；工作台「3D 查看」提供可拖拽旋转/缩放的 Canvas 几何查看器。
5. 需要 PBR 渲染时：
   `design_3d({ action: 'blender' })` 先检查 Blender；
   `design_3d({ action: 'render', artifactId, engine: 'cycles', samples: 32 })`
   成功后自动登记 Run 与 PNG Artifact；没有 Blender 就停在几何转台/查看器，不要伪造渲染。
6. error 修复；warning 逐项确认；manual 检查法线/UV/单位/轴向/LOD/授权。

## 检查项

- 格式与文件存在
- 三角面预算（2M warning / 5M error）
- 材质与贴图数量
- 贴图尺寸（512–8192px）与色彩角色（srgb/linear）
- 材质通道：normal 贴图是否带 TANGENT、alphaMode BLEND 提示
- 动画 / 骨骼与片段名称/时长
- LOD
- 单位、轴向与包围盒
- 格式支持度（FBX/USDZ/BLEND 仅登记元数据）

## 边界

- 不解析蒙皮/动画曲线，不做几何修复、减面、UV 或烘焙。
- 不渲染 PBR、贴图、灯光或阴影；转台/查看器只投影几何。
- 不保证 glTF 扩展在目标引擎全部可用。
- Blender 未安装时不能自动生成 PBR 转台；用外部渲染 Run 产出图后登记。渲染是可选能力，几何查看器不依赖 Blender。
