# 本地交互验证

测试使用 Node 22 内置 WebSocket 和 Chrome DevTools Protocol，不安装依赖。仅连接专为测试启动的隔离 Chrome；不要连接个人浏览器会话。脚本启动并关闭 127.0.0.1:4174 静态服务器。

1. 构建离线包：`npm run build`。
2. 在独立终端启动隔离浏览器：

```sh
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --no-first-run --no-default-browser-check --user-data-dir=/tmp/zzz-fes-qa-chrome --remote-debugging-port=9224 about:blank
```

3. 在项目根目录运行：

```sh
node tests/browser-smoke.mjs
node tests/browser-edges.mjs
```

4. 测试结束后关闭上述专用浏览器进程。

`browser-smoke.mjs` 验证真实 DOM 交互、收藏/制品/备注持久化、筛选、备份合并和安全校验、手机宽度以及无外发请求，生成 `test-results/desktop.png` 与 `test-results/mobile.png`。

`browser-edges.mjs` 验证单文件 `file://` 加载与持久化、公开来源链接、临时空数据目录，以及本地存储被拒时的兜底。正常目录部分要求至少一条带公开来源的摊位线索。测试数据只写入隔离浏览器与临时目录，不修改正式摊位数据。
