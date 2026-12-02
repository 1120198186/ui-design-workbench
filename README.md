# 本地 UI 设计工作台

日常设计在本机 Penpot 画布中完成。仓库同时保留用于验证分阶段 AI 编辑的 React + FastAPI 原型。

| 目录 | 内容 |
| --- | --- |
| [penpot-local](penpot-local/README.md) | Penpot 本机部署、Colima 启停脚本和基于 2.18.7 的个人密码格式补丁 |
| [ui-design-workbench](ui-design-workbench/README.md) | 分步编辑、预览、版本记录和 AI 候选原型 |
| [路线图](ui-design-workbench/ROADMAP.md) | 设计决定、验证记录和后续计划 |

## 在其他机器上使用

工作台原型可按目录内 README 安装依赖并运行。Penpot 当前 Compose 配置使用原机上已制作的两个 local/*:2.18.7-personal 镜像。要原样迁移，需从原机另行导出和载入这两个镜像；若仅需原版 Penpot，可在部署副本的 compose.local.yaml 中移除前后端的 image 和 pull_policy 覆盖，并在 .env 中指定 PENPOT_VERSION=2.18.7。运行 manage start 时，首次创建的 .env 同时提供实例密钥和数据库密码；应在它生成之后追加版本设置，或自行预先配置全部必需变量。

设计文件、账号、素材库实例、运行时数据、密钥和镜像均不包含在源码归档中。路线图中的 localhost 链接指向原机实例。
