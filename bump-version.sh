#!/bin/sh
# 每次发布前运行：给所有 js/css 引用加上新的版本号，浏览器就不会用旧缓存
V=$(date +%s)
sed -i -E "s#(from |import |import\()\"\./([A-Za-z0-9_-]+)\.js(\?v=[A-Za-z0-9_-]+)?\"#\1\"./\2.js?v=$V\"#g" *.js
sed -i -E "s#src=\"app\.js(\?v=[A-Za-z0-9_-]+)?\"#src=\"app.js?v=$V\"#; s#href=\"([A-Za-z0-9_-]+)\.css(\?v=[A-Za-z0-9_-]+)?\"#href=\"\1.css?v=$V\"#g" index.html
sed -i -E "s#(lang(-en)?\.js)\?v=[0-9]+#\1?v=$V#g" index.html
echo "version $V"
