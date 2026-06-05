# Mermaid Toolkit

一行命令把 `.mmd` 文件渲染成 Word 兼容的 SVG。中文完美、箭头方向正确、白底黑线。

## Agent 安装（推荐，无需编程基础）

把这段话发给 Claude Code / Cursor / ChatGPT：

```
帮我安装 Mermaid Toolkit：

1. git clone <repo-url> && cd mermaid-toolkit && bash install.sh
2. 安装完成后，帮我把这个 .mmd 文件渲染成 Word 可用的 SVG：

（此处粘贴你的 Mermaid 代码，保存为 .mmd 文件）

要求：
- 用 github-white 主题
- 渲染后用 flatten-svg.js 压平
- 输出 diagram-flat.svg 给我
```

Agent 会自动装好依赖、渲染、压平，你拿到 `diagram-flat.svg` 直接拖进 Word。

## 命令行安装

```bash
# 1. 安装
bash install.sh

# 2. 渲染
node render-custom.mjs -i diagram.mmd -o diagram.svg -t github-white

# 3. 压平（Word 兼容）
node flatten-svg.js diagram.svg

# 4. diagram-flat.svg 直接拖入 Word/PPT
```

## 依赖

- Node.js ≥ 18
- npm ≥ 9

`install.sh` 会自动安装 `beautiful-mermaid` + `@resvg/resvg-js` + `sharp`，并应用中文补丁。

## 主题

内置 `github-white` 主题：

| 属性 | 值 |
|------|-----|
| 背景 | `#FFFFFF` |
| 线条/箭头/边框 | `#000000` |
| 正文 | `#1f2328` |
| 次要文字 | `#555555` |
| 节点填充 | `#FFFFFF` |
| 字体 | 宋体 + Times New Roman |

## Mermaid 语法提示

- 参与者名太长？用 `<br/>` 换行：`participant A as 智能体服务<br/>(SA 9201)`
- 菱形标签超 5 个字？也用 `<br/>`：`B{资源负载<br/>评估}`
- subgraph 用 `flowchart TB` 语法，不要用 `graph TB`
- subgraph 加显式 label：`subgraph id["显示名称"]`

## 修改记录

基于 beautiful-mermaid 的 18 项改进，详见 `beautiful-mermaid-patched.js`：

- CJK 文字宽度正确计算
- 菱形节点尺寸优化 + 多行文字支持
- 序列图隐式激活框
- 箭头起止于激活框边界
- 菱形箭头固定从底部出、顶部入
- 边标签去背景框、移出线条
- alt/loop 框宽度基于内容计算
- 全局边界包含边标签
- Word 兼容：CSS 变量全部压平为具体色值
- Word 兼容：箭头方向 marker 拆分为左/右两个

## License

MIT
