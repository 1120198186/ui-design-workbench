# 界面工作台

独立本地项目。React、Vite 和 Radix Themes 提供编辑与预览界面，FastAPI 将项目及其版本写入 data/projects.sqlite3。随附的阅读清单是独立示例。

## 启动

在本目录运行 `npm start`，打开 http://127.0.0.1:7436 。首次从源码安装时运行以下命令。

```sh
npm ci
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
npm run build
npm start
```

改前端时可以另开终端运行 `npm run dev`。开发服务器会将 /api 请求转到 7436 端口。构建后的前端由 FastAPI 提供。

## 编辑与版本

从左侧加号创建项目，依次确认内容结构、页面编排与交互状态。每次保存针对当前阶段。修改已有决定后，后续参数会保留并回到待确认状态。属性修改即时显示在画布中，同一浏览器标签刷新可恢复编辑草稿。独立预览显示最近一次保存的版本。

版本恢复会创建一个新版本。服务器检查修订号，避免两个窗口的修改相互覆盖。

## AI 辅助

在阶段右上角输入修改要求并复制提示词。把模型输出的 JSON 粘回候选框，点击“载入画布”，确认效果后保存。服务端会验证本阶段字段。

如果已配置本机 Ollama，可在启动前将 WORKBENCH_MODEL 设为本机已安装的模型名称。按钮“本地模型生成”调用 127.0.0.1:11434 的 /api/chat。应用不下载模型，默认依靠手动导入候选。

## 扩展

顶部导航会发现 src/tabs/*.tsx 中提供的扩展。将来可新增 src/tabs/database.tsx，默认导出包含唯一 id、name 和 View 的对象。View 接收当前 project。重新构建后该 Tab 会自动进入导航，可调用自己的 FastAPI 路由；editor 与 history 为内置标识。组件显示集中在 src/Preview.tsx，编辑区与独立预览共用它。

## 验证

安装有 Chrome 时，运行 `npm run build` 与 `npm test`。浏览器测试使用 7437 端口及临时数据库。
