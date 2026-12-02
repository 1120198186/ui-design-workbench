# Penpot 本地设计工作台

工作台使用 Penpot 官方编辑器。画板、文本、布局、组件和原型保存在 Penpot 文件中。设计师可以直接操作画布；AI 通过官方 MCP 连接到已打开的设计文件。

## 本机启动

在本目录执行 `./manage start`，打开 http://localhost:9001 。`./manage status` 查看容器，`./manage stop` 停止服务。首次启动需要下载镜像并完成数据库初始化。独立的 Colima 配置名为 penpot-design，项目数据保存在该实例的 Docker 卷中。本目录的 .env 保存实例密钥，需与数据一起备份。

## 连接 AI

本机前端启用了官方离线资源配置，以便外部字体和模板服务器无法解析时仍可启动。Google Fonts 在线提供器和仪表盘在线模板区会关闭。

1. 在本地 Penpot 中登录自己的账号，在账户设置的 Integrations 中启用 MCP Server，生成个人连接地址。
2. 在支持 MCP 的 AI 客户端中添加这个地址（Streamable HTTP）。地址含有个人密钥，应通过客户端配置输入。
3. 打开要一起编辑的文件，从文件菜单的 MCP Server 项连接当前画布。先让 AI 读取当前页和选中的对象，再让它创建或修改设计。
4. 直接在画布移动、改字或调整布局后，可以让 AI 读取当前选择继续处理。在文件菜单断开 MCP 后仍可手工使用画布。

上游部署说明见 [Penpot Docker 文档](https://help.penpot.app/technical-guide/getting-started/docker/)。连接菜单及客户端设置见 [官方 MCP 指南](https://help.penpot.app/mcp/)。

## 后续迭代

保留官方部署文件，日常本机配置写在 compose.local.yaml。后续扩展围绕原版 Penpot 与官方插件接口开展。每轮项目变更、验证结果与后续计划统一记录在 [工作台路线图](../ui-design-workbench/ROADMAP.md)。
