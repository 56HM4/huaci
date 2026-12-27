# 画词 · Huaci

**画词是一本免费的中英双语 AI 绘画提示词图解词典。** 用自己的话搜索，看图比较，再复制选好的提示词。画词不直接生成图片。

**[在线体验](https://huaci-tools.pages.dev/)** · **[下载离线版](https://github.com/56HM4/huaci/releases/download/v2.0.2-share.1/Huaci-2.0.2-Share.zip)** · [B 站视频](https://www.bilibili.com/video/BV1qX23zbE4c/) · [使用指南](使用指南.md) · [个人定制](定制教程.md)

![同一枝山茶的三种表达：水彩 watercolor、油画 oil painting、植物蓝晒印相 botanical cyanotype photogram。圆窗放大了左侧叶片的同一处叶脉。](docs/camellia.jpg)

**看左边那片叶子。** 水彩透出纸色，油画留下笔触，蓝晒把叶脉留成了一条白线。在画词里搜 `水彩和油画`，点「比较」→「拖线对比」，把分界线来回拖过叶片。[查看拖线示例](docs/compare.jpg)

**电脑离线用：** 完整解压 `Huaci-2.0.2-Share.zip`（约 325 MB），双击 **打开画词.html**。保留同目录的 `public` 文件夹。用新版 Chrome 或 Edge 即可，无需安装画词或填写密钥。[查看版本说明](https://github.com/56HM4/huaci/releases/tag/v2.0.2-share.1)

**想做自己的版本？** 可以给词卡配图、添加自己的光线词条，也可以修改程序并自行部署。[程序代码采用 MIT 许可](LICENSE)，[内置词库和图片另有许可](CONTENT-LICENSE.md)。

## 试着组合光线和构图

1. **找光线。** 搜 `人物边缘发亮`。看看花瓣边缘那圈细亮的光，如果正是你想要的，点「＋」加入 **轮廓光**。
2. **看构图。** 搜 `三分构图`，点「图解」。花瓶靠右边的分界线，左边就留出了空间。再加入 **三分法**。
3. **复制。** 保持「纯词」格式，把语言切到 English，点「复制提示词」。手机上先点「已选」→「语言与格式」。

从空白草稿开始，中文是「三分法，轮廓光」，英文是：

```text
rule of thirds, rim lighting
```

![手机操作示例：用日常说法搜到轮廓光，打开三分法的构图辅助线，在已选区域切换为英文并预览两个词。](docs/from-words-to-light.jpg)

这里选的是构图和光线，所以结果里没有人物、花或花瓶。把这两个词和你想画的主体一起交给绘图工具即可。

## 离线分享版里有什么？

这次重画了 10 幅示例，精简了中英文提示词。搜 `景别`，从大特写看到中景，留意狐狸的耳尖、肩头和前腿分别在哪一幅出现。

**2.0.2 分享版**收录 8 类、857 个主图库条目，其中 751 个有示意图，106 个用中英词卡呈现。145 个场景词的 437 幅图和 58 幅姿态图全部保留。另有 180 条可搜索的人物基础表达，不重复计入主图库。下载包不含生成模型、第三方原作或制作工程。

- **随便逛逛：** 从「发现」开始，按「换一批」看新图。用速览挑图，切到精读看说明，也能比较或沉浸看图。10 组读图练习都附图。
- **遇到词卡：** 部分图片的再分发范围还没确认，离线版不附这些图片，也不联网补图。搜 `木刻` 试试，词卡照样能选词、复制。也可以[换成自己的示例图](定制教程.md)。
- **保留草稿：** 在线版和离线版不自动同步。换设备、移动文件夹、更新或清理浏览器前，先[导出当前草稿](使用指南.md#怎么把草稿带到另一台设备)。

<details>
<summary><strong>English · Quick start</strong></summary>

Huaci is a free visual dictionary for AI art prompts. The interface is in Chinese. Search in English or Chinese, compare examples and copy your selection in either language. Huaci does not generate images.

[Try it online](https://huaci-tools.pages.dev/) or [download the offline ZIP](https://github.com/56HM4/huaci/releases/download/v2.0.2-share.1/Huaci-2.0.2-Share.zip), extract the entire folder and open **打开画词.html** in Chrome or Edge. Keep the `public` folder in place.

Try `rim lighting`, select **＋**, then choose **English** under **语言** and click **复制提示词** to copy. On narrow screens, open **已选** → **语言与格式** first. The [MIT license](LICENSE) covers the project's code, not its [dictionary and illustrations](CONTENT-LICENSE.md).

</details>

<details>
<summary><strong>开发者：本机预览、修改源码和自行部署</strong></summary>

[下载 main 分支源码](https://github.com/56HM4/huaci/archive/refs/heads/main.zip)。源码在 [public/](public/)，用原生 HTML、CSS 和 JavaScript 编写。建议用 Node.js 24 或更新版本。在项目根目录执行以下命令，不需要先安装 npm 依赖：

```sh
node check.mjs
node serve.mjs
```

打开 <http://127.0.0.1:4418/> 预览，按 Ctrl+C 停止。改完源码后按[定制教程](定制教程.md)重建离线版。只给词卡配图、添加个人光线词条，不用重建。

自行部署时，将 `public/` 设为静态网站的发布目录，入口是 `index.html`。如果对外免费分享内置内容，请一并提供[许可与来源说明](NOTICE.md)及其链接的文件，注明内容来源和改动。发布前检查自己的词条和图片，避免把私人资料一起上传。

</details>

## 为什么做画词

我希望查词的顺序能倒过来：先认出「就是这个效果」，再知道它叫什么。我把画词做成可以下载和修改的版本，也是希望你觉得「这张图不如我那张贴切」时，能真的把它换掉。

## 创作与开发

- **[56HM4](https://github.com/56HM4)** 发起并维护画词，负责产品设计、内容策划、审图和最终取舍。
- **[OpenAI Codex](https://github.com/codex)** 协助设计交互、编写代码和测试，也参与了离线版的制作。
- **ChatGPT** 参与产品讨论、内容研究和方案评审。

如果某个说法没搜到，欢迎在 [Issues](https://github.com/56HM4/huaci/issues) 留下你搜的词和想看到的效果。遇到使用问题，请写明设备、浏览器、在线版或离线版和复现步骤。请不要附上私人草稿或无权分享的图片。

## 可以怎样使用和分享？

- **程序代码**采用 [MIT](LICENSE)，署名为 Huaci contributors。修改和分发代码请保留版权及许可声明。
- **选出的词和提示词**可以用于个人和商业创作，不必为每次输出署名。涉及第三方作品和绘图工具时，请另核相应条件。
- **词库、词卡、图解和示意图**适用[画词内容许可 1.0](CONTENT-LICENSE.md)，不按 MIT 分发。免费分享时，请保留许可、来源与署名，标注「内容来源：画词 Huaci」，说明改动并沿用相同条件。未经另行授权，不得将整套内置内容或实质部分打包出售、设为付费访问或捆绑到付费产品中。

配图含 AI 生成或辅助制作的示意图及程序排版的字样。图版和截图中的示例沿用内容许可。

[使用范围对照](NOTICE.md) · [图片来源与署名](图片来源.md)
