# 训练记录 Android/PWA 原型

这是一个手机优先的健身记录原型，可以在 Android Chrome/Edge 中打开并安装到主屏。

## 已实现

- 记录每次训练的部位、动作、组数、次数、重量和 RPE。
- 根据总组数、训练量和 RPE 自动评估强度。
- 给出休息建议。
- 按「胸 -> 背 -> 肩 -> 腿 -> 胸」循环推荐下一次训练。
- 历史记录保存在本机浏览器，不需要登录或联网。
- 支持 PWA 离线缓存。

## 使用方式

1. 用浏览器打开 `web/index.html`。
2. 记录训练动作后点「保存训练」。
3. 如果在 Android 浏览器中出现安装按钮，可以添加到手机主屏。

## 打包成 Android App

1. 安装依赖：`npm install`
2. 生成 Android 工程：`npx cap add android`
3. 同步网页资源：`npx cap sync android`
4. 打开 Android Studio：`npx cap open android`

## 后续可扩展

- 增加账号和云同步。
- 增加动作自定义库。
- 增加周/月训练量图表。
- 用 Capacitor 或原生 Kotlin 包装成正式 APK。
