# 在本机查看与测试

下载并解压[社区版 ZIP](https://github.com/xinnan-li/should-i-boost/archive/refs/heads/main.zip)，保留文件夹结构，用浏览器打开 `index.html` 即可。计算不需要服务器、账户、API 密钥或外部依赖。

## 文件

| 路径 | 用途 |
| --- | --- |
| [src/math.js](../src/math.js) | 两组基础公式、格式检查和有限的单句速填 |
| [src/page.js](../src/page.js) | 更新对照结果、复制问题和清空输入 |
| [src/screen.css](../src/screen.css) | 桌面和手机样式 |
| [test.cjs](../test.cjs) | 无第三方依赖的计算测试 |

## 复算

已安装 Node.js 18 或更新版本的读者，可在项目根目录运行以下命令。

```sh
node test.cjs
```

代码中金额输出的单位为分。要单独看一组结果，可在根目录启动 Node.js 并输入以下两行。

```js
const { compare, cost } = require('./src/math.js')
console.log(compare('300', '500', '3').difference / 100, cost('4500', '30', '9').perQualified / 100)
```

应输出 `900 500`，单位为元。

## 反馈

遇到误读或显示问题，可以用虚构数字描述浏览器、输入、预期和实际结果。请勿上传私信截图、客户信息或账户资料。要推荐给他人，请分享[项目原址](https://github.com/xinnan-li/should-i-boost)。

© 2026 Xinnan Li · [使用与署名](../NOTICE.md)
