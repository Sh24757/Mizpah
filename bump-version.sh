#!/bin/sh
# 每次发布前运行：给所有 js/css 引用加上新的版本号，浏览器就不会用旧缓存
V=$(date +%s)
sed -i -E "s#(from |import\()\"\./([A-Za-z0-9_-]+)\.js(\?v=[0-9]+)?\"#\1\"./\2.js?v=$V\"#g" *.js
sed -i -E "s#src=\"app\.js(\?v=[0-9]+)?\"#src=\"app.js?v=$V\"#; s#href=\"style\.css(\?v=[0-9]+)?\"#href=\"style.css?v=$V\"#" index.html
echo "version $V"
