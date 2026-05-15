# 人员信息爬虫工具 (People Info Spider)

一个基于 Electron、React 和 Vite 构建的桌面端人员信息查询与导出工具。该工具支持批量读取 Excel 文件中的身份证号或姓名，自动从相关政务平台抓取注册信息，并将结果导出为 Excel 表格。

## ✨ 功能特性

- **Excel 批量导入**：支持 `.xlsx` 和 `.xls` 格式，一键读取表格数据。
- **智能列映射**：自动识别表头，允许用户选择用于查询的关键字段（如身份证号）。
- **自动化批量查询**：串行发起网络请求，自动处理加密数据解密，有效避免 IP 被封禁。
- **实时进度监控**：提供可视化的进度条，实时显示成功、失败及总处理数量。
- **灵活控制**：支持随时暂停/停止批量请求任务。
- **结果一键导出**：将查询到的注册类别、执业印章号、所在单位等信息导出为标准 Excel 文件。
- **跨平台支持**：同时支持 Windows 和 macOS 系统。

## 📸 应用预览

![应用界面预览](./public/preview.png)

## 🛠️ 技术栈

- **核心框架**: [Electron](https://www.electronjs.org/) + [React](https://react.dev/)
- **构建工具**: [Vite](https://vitejs.dev/)
- **UI 组件库**: [Ant Design](https://ant.design/)
- **数据处理**: [xlsx](https://sheetjs.com/) (SheetJS)
- **加密解密**: [crypto-js](https://github.com/brix/crypto-js)
- **网络请求**: [axios](https://axios-http.com/)

## 📦 安装与运行

### 1. 环境准备

确保你的电脑上已经安装了 [Node.js](https://nodejs.org/) (建议版本 18+ ) 和 npm。

### 2. 克隆项目

```bash
git clone <你的仓库地址>
cd people-info-sprider
```

### 3. 安装依赖

```bash
npm install
```

### 4. 开发模式运行

- #### 本地浏览器运行：

```bash
npm run dev
```

运行成功后，浏览器打开 http://localhost:5173/ 查看项目。

- #### 启动本地开发服务器和 Electron 窗口：

```bash
npm run electron:dev
```

### 5. 生产环境打包

- #### 打包 macOS 应用 (.dmg)

```bash
npm run electron:build:mac
```

注：打包完成后，安装包位于 release/ 目录下。

- #### 打包 Windows 应用 (.exe)

```bash
npm run electron:build:win
```

注：在 macOS 上打包 Windows 应用可能需要安装 Wine 和 Mono，建议在 Windows 环境下执行此命令。

## 📝 使用说明

- **上传文件**：点击“上传 Excel 文件”按钮，选择包含人员信息的表格。
- **选择参数**：在配置区域，从下拉框中选择用于查询的列（例如“身份证号”列）。
- **开始查询**：点击“开始批量请求”，系统将逐行处理数据。
- **查看进度**：通过进度条观察处理状态，如有需要可点击“停止”按钮中断任务。
- **导出结果**：处理完成后，点击“导出 Excel”按钮保存查询结果。

## ⚠️ 注意事项

- **网络代理**：由于目标网站存在反爬机制，应用内置了本地代理服务以模拟浏览器请求头。如果遇到 530 错误，请检查网络连接或更新代码中的 Cookie 信息。
- **请求频率**：程序默认设置了 500ms 的请求间隔，请勿随意修改过快，以免触发服务器拦截。
- **数据隐私**：本工具仅供个人学习或合法合规的数据采集使用，请勿用于非法用途。

## 📄 许可证

本项目遵循 MIT 许可证。