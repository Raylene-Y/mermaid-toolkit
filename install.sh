#!/bin/bash
# Mermaid Toolkit - 一键安装脚本
# 把 beautiful-mermaid + 中文补丁 + Word 兼容压平工具装好

set -e

echo "=== Mermaid Toolkit 安装 ==="

# 1. Check Node.js
if ! command -v node &> /dev/null; then
    echo "❌ 需要 Node.js，请先安装: https://nodejs.org"
    exit 1
fi
echo "✅ Node.js $(node -v)"

# 2. Check npm
if ! command -v npm &> /dev/null; then
    echo "❌ 需要 npm"
    exit 1
fi
echo "✅ npm $(npm -v)"

# 3. Install dependencies
echo ""
echo "📦 安装依赖..."
npm install @resvg/resvg-js sharp @dagrejs/dagre 2>&1 | tail -3

# 4. Install beautiful-mermaid (upstream)
echo ""
echo "📦 安装 beautiful-mermaid..."
npm install beautiful-mermaid 2>&1 | tail -3

# 5. Apply patches: replace beautiful-mermaid dist with our patched version
PATCHED="$(dirname "$0")/beautiful-mermaid-patched.js"
TARGET="$(npm root)/beautiful-mermaid/dist/index.js"

if [ -f "$PATCHED" ]; then
    cp "$PATCHED" "$TARGET"
    echo "✅ 中文补丁已应用 → $TARGET"
else
    echo "⚠️  未找到 beautiful-mermaid-patched.js，跳过补丁"
fi

# 6. Verify
echo ""
echo "=== 安装完成 ==="
echo ""
echo "用法:"
echo "  node render-custom.mjs -i input.mmd -o output.svg -t github-white"
echo "  node flatten-svg.js output.svg"
echo "  → output-flat.svg 可直接拖入 Word"
