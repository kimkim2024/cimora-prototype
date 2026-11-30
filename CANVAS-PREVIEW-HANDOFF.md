# 无限画布预览交接

交接日期为 2026 年 11 月 30 日。**Codex 桌面端内嵌预览崩溃尚未解决。** 用户在当前版本仍反馈，打开无限画布后首次点击就崩溃，无法继续操作。

## 复现入口

1. 在仓库根目录运行 `node local-server.cjs 4173`。
2. 在 Windows 上用 Codex 右侧内嵌浏览器打开 `http://127.0.0.1:4173/index.html#/app/infinite-canvas`。
3. 画布加载后点击一次，记录点击目标、时间、画布项目和标签状态。将同一操作在独立 Chrome 中对照执行。

## 现有证据

- 历史两次崩溃的 Codex 日志在北京时间 11 月 30 日 00:40 和 00:42 记录了浏览器侧栏渲染进程退出，原因是 `reason=oom`。
- 本轮用户反馈仍可复现内嵌预览崩溃。尚未找到对应的新渲染进程退出记录。同期 Codex 主窗口有 `ResizeObserver loop completed with undelivered notifications` 警告，因果关系待确认。
- 独立 Chrome 曾复现两条原型内的卡死路径。文字节点缩放松手会额外触发节点选中。点击放大会反复向 React Flow 提交内容相同的节点数组。交接版本已隔离缩放手势并保持未变化的节点列表引用。另已防止钱包更新重建画布 iframe。
- 交接前在独立 Chrome 验证了四种窗口宽度下的连续缩放、视频节点选择和添加节点。这些结果仅覆盖独立 Chrome，Codex 内嵌问题保持开放。

- 交接版本与上一交接分支的 `npm run lint` 结果一致，均报告 17 个错误和 225 个警告。

## 相关代码

- `cimora.js` 渲染无限画布路由和 iframe。
- `canvas-ui-preview/index.html` 加载画布预览。
- `canvas-ui-preview/assets/index-Bm2hXke-.js` 包含画布交互和 React Flow 节点更新逻辑。
- `studio-dev-console.js` 提供本地输入诊断。可用 `/index.html?canvas-trace=1#/app/infinite-canvas` 对照父页面和画布 iframe 的点击计数。

建议优先对照同一次点击是否进入 iframe、是否执行了点击处理，以及渲染进程是否退出。若进程仍存活但页面失去响应，可采集主线程性能记录。若进程退出，可同步查看退出原因和渲染进程内存。
