# 合成大西瓜 🍉

一款梦幻暗色霓虹风的水果合成游戏，使用 HTML5 Canvas + Matter.js 物理引擎开发。

## 游戏玩法

- 移动指针（或手指）瞄准，松开投放水果
- 相同水果碰撞合成更高级的水果
- 水果超过顶部警戒线则游戏结束
- 合成大西瓜（最高级水果）获得最高分！

## 特色

**视觉**
- 暗色梦幻霓虹背景：浮动光晕、闪烁星光、动态渐变
- 手工绘制的发光水果纹理：渐变果皮、切面果肉、呆萌表情、高光反射
- 玻璃质感游戏面板 + 渐变边框

**特效**
- 合成时果汁四溅 + 星星粒子 + 冲击波 + 闪光 + 屏幕震动
- 大西瓜合体时慢镜头（hitstop）+ 全场彩带
- 下落幽灵预览 + 虚线引导 + 落点标记（物理射线预判）
- 碰撞挤压变形、落地扬尘、地面投影
- 连击徽章、漂浮得分、危险警戒线脉冲警告

**功能**
- WebAudio 合成音效（投放/弹跳/合成/大西瓜/新纪录，音阶随等级升高）
- 震动反馈（移动端）
- 暂停菜单（P 键 / 按钮，切后台自动暂停）
- 合成进化链：底部展示 11 级水果路线，高亮当前投放
- 最高分、合成次数、最高连击、大西瓜数、局数统计（localStorage 持久化）
- 新纪录全场彩带庆祝
- 键盘：← → 移动、空格 投放、P 暂停、R 重开

## 本地运行

直接用浏览器打开 `index.html` 即可开始游戏。

## 部署到 GitHub Pages

### 方法一：直接拖拽上传

1. 在 GitHub 上创建一个新仓库（例如 `watermelon-game`）
2. 将整个 `watermelon-game` 文件夹拖入仓库
3. 进入仓库 Settings → Pages
4. Source 选择 `Deploy from a branch`
5. Branch 选择 `main`（或你的默认分支），目录选择 `/ (root)`
6. 点击 Save，等待部署完成
7. 访问 `https://你的用户名.github.io/仓库名/` 即可游玩

### 方法二：使用 Git 命令

```bash
git init
git add .
git commit -m "Initial commit: 合成大西瓜游戏"
git branch -M main
git remote add origin https://github.com/你的用户名/watermelon-game.git
git push -u origin main
```

然后在 GitHub 仓库设置中启用 Pages。

## 技术栈

- HTML5 Canvas
- [Matter.js](https://brm.io/matter-js/) - 2D 物理引擎
- 纯原生 JavaScript（无框架依赖）

## 许可证

MIT License
