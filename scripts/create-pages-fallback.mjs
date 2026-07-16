import { copyFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const outputDirectory = resolve('dist')

// GitHub Pages 没有服务器端重写规则。复制入口文件后，直接打开子页面
// （例如 /chiaro/favorites）时也能交给 React Router 正常显示。
await copyFile(
  resolve(outputDirectory, 'index.html'),
  resolve(outputDirectory, '404.html'),
)
