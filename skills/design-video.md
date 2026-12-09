---
name: design-video
description: "视频/动效审阅：MP4/MOV 元数据、ffprobe 字幕/音轨检测、交付预设、ffmpeg 关键帧/首尾帧、黑帧检测与版本对比；不转码、不剪辑、不烧字幕。"
whenToUse: "当任务涉及宣传片、短视频、社媒视频、录屏、字幕/音轨、帧率/画幅/码率交付时使用；纯静态 UI 或 3D 模型不需要。"
---

# Design Video

把视频从“能播放”推进到“分辨率、画幅、帧率、音轨、字幕、码率可交付”。它不是剪映/PR，也不做转码或合成。

## 流程

1. `design_video({ action: 'formats' })` 选交付预设；或给自定义宽高/fps。
2. `design_video({ action: 'plan', formatId, captions, audio })` 得到尺寸/帧率/时长/风险。
3. `design_video({ action: 'inspect', path })` 读取 MP4/MOV 元数据。
4. `design_video({ action: 'frames', path, count })` 抽取等距关键帧（含首尾帧）并检测黑帧。
5. `design_video({ action: 'compare', path, comparePath })` 对比两版分辨率/帧率/时长/音轨/码率。
6. `design_video({ action: 'subtitles', path, trackIndex })` 导出内嵌字幕轨为 SRT，并返回字幕正文。
7. `design_video({ action: 'subtitle-qa', path, trackIndex, parentId? })` 检查行宽/CPS/时长/重叠，默认登记 QA 报告 Artifact 并自动刷新谱系画布；传 `parentId` 可从指定报告开分支。
8. `design_video({ action: 'batch-preflight', path, formatIds, parentId? })` 同一视频按 16:9 / 9:16 / 1:1 批量预检；默认登记报告 Artifact、自动刷新谱系画布，传 `register: false` 可只计算。
9. `design_video({ action: 'compare-frames', path, comparePath, count })` 按同一时间点抽帧并排、计算 SSIM/差异分数、比较首尾帧与黑帧区间，并登记对比报告 Artifact。
10. `design_video({ action: 'report-history', path })` 查看同一视频的 QA / 批量预检报告谱系与 parentId 链。
11. `design_video({ action: 'report-compare', before, after })` 对比两份同类报告的结论、指标与 findings。
12. `design_video({ action: 'lineage-board', path, artifactId? })` 打开/刷新 Design Hub 谱系画布；报告登记和 Artifact 状态变更会自动复用已有画布、增量补节点，并给新节点标 NEW、状态/指标变化标 CHANGED。
13. `design_video({ action: 'merge-preview', path })` 预览同一视频的历史画布合并：主画布、待合并节点/边、待归档列表；确认后再调 `merge-lineage`。
14. `design_board({ action: 'listArchives' | 'restoreArchive' | 'purgeArchives', ... })` 查看、恢复或按时间/节点数清理归档画布。
13. 把元数据写入 Artifact：
   `design_artifact({ action: 'add', paths: ['promo.mp4'], kind: 'video', video: inspected.video })`
14. `design_video({ action: 'preflight', artifactId, formatId })` 做交付预检。
15. error 修复；warning 逐项确认；manual 检查首尾帧、字幕安全区、响度与版权。

## 预检规则

- 分辨率低于目标 warning
- 帧率与目标不一致 warning
- 时长超过预设 warning
- 画幅比例不一致 error
- 需要音频但无音轨 warning
- 需要字幕但未标记 warning
- 码率过低 info
- 文件不可读/时长为 0 error

## 边界

- 不解析 WebM/AV1 的深层元数据；只登记文件信息。
- ffmpeg 帧提取是审阅用 PNG，不是转码/剪辑/封面设计。
- 内嵌字幕抽取为 SRT；不翻译、不改写、不烧录。
- 批量预检只按画幅/分辨率/帧率判定，不做自动裁切或重排。
- 帧差异使用 SSIM，只代表画面相似度，不理解语义正确性。
- 不烧字幕、不混音、不做平台上传；黑帧检测只标记区间。
- 平台时长/码率规则会变化；不要把它当成平台审核承诺。
