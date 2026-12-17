import { defineConfig, type Plugin } from 'vite';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

// 独立原型：故意不接入主仓库的零构建前端（web/ 是原生 ES module + importmap）。
// 这里允许打包器存在，代价是原型目录自带 node_modules；主库一行不受影响。
//
// 端口与服务端地址可以用环境变量改：浏览器验收要开一份隔离实例
// （自己的事件库、自己的端口），不能去占开发时正在跑的那一份。
const apiTarget = process.env.PIXEL_WORLD_API ?? 'http://127.0.0.1:8000';
const clientPort = Number(process.env.PIXEL_WORLD_CLIENT_PORT ?? 5211);

/**
 * 本工作树的绝对路径（vite.config.ts 所在目录的上一级）。
 *
 * 只读身份端点用它回答「这个服务是哪棵树起的」。`check-*` 拿它和自己的
 * 工作树比对：两棵树并行时，strictPort 只保证起不来会报错，保证不了
 * 测的对象是正确的那一棵。响应只有路径 / 端口 / 启动时间三样，不带别的。
 */
const worktree = dirname(dirname(fileURLToPath(import.meta.url)));

function treeIdentityPlugin(): Plugin {
  const handler = (startedAt: string) => {
    return (req: IncomingMessage, res: ServerResponse, next: () => void): void => {
      const pathname = (req.url ?? '').split('?')[0] ?? '';
      if (pathname !== '/__tree-id' && pathname !== '/__tree-id/') {
        next();
        return;
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        res.statusCode = 405;
        res.setHeader('allow', 'GET, HEAD');
        res.end();
        return;
      }
      const body = JSON.stringify({
        worktree,
        port: req.socket.localPort ?? 0,
        startedAt,
      });
      res.statusCode = 200;
      res.setHeader('content-type', 'application/json; charset=utf-8');
      res.setHeader('cache-control', 'no-store');
      if (req.method === 'HEAD') {
        res.end();
        return;
      }
      res.end(body);
    };
  };

  return {
    name: 'pwe-tree-identity',
    // 只挂 dev/preview：`build` 不触发这两个钩子，`apply` 再把「不进产物」
    // 写成显式约束，避免有人以后把配置改回 build 阶段。
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(handler(new Date().toISOString()));
    },
    configurePreviewServer(server) {
      server.middlewares.use(handler(new Date().toISOString()));
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [treeIdentityPlugin()],
  // 依赖预构建只扫真正的入口页：Vite 默认会递归扫根目录下所有 *.html，
  // 本地验收产物（tmp/verify* 等未跟踪目录）里有几十份 HTML 快照，会把
  // optimizer 卡在 scanning dependencies...，连 /@vite/client 都迟迟不回。
  optimizeDeps: {
    entries: ['index.html'],
  },
  server: {
    port: clientPort,
    strictPort: true,
    // 验收产物目录只写不读，别让文件监听在它们上面空转（热更新只关心源码）。
    watch: {
      ignored: ['**/tmp/**', '**/dist/**'],
    },
    // 前端吃 `/api/events`（只增日志）与 `/api/world/intent`（意图）。
    // 走代理而不是直连 127.0.0.1:8000：浏览器看到的是同一个 origin，
    // 页面上不必为本地开发开 CORS，部署时换个反代也一样。
    proxy: {
      '/api': { target: apiTarget, changeOrigin: false },
    },
  },
  build: {
    target: 'es2022',
    outDir: 'dist',
    emptyOutDir: true,
    // Phaser 4 引擎本体 minify 后 1.37MB（4.2.1）→ 1.55MB（4.3.0），无法再拆；
    // 默认 500kB 阈值会对这份已知 vendor 持续报警。阈值设 1700kB：只盯超过
    // 引擎体量的意外膨胀。
    chunkSizeWarningLimit: 1700,
    // Phaser 4 引擎本体约 2MB、几乎不可再 tree-shake；与业务代码分开成独立
    // vendor chunk：业务改版不会让浏览器重新下载整份引擎，入口 chunk 也回到小体积。
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'phaser-vendor', test: /node_modules[\\/]phaser[\\/]/ },
          ],
        },
      },
    },
  },
});
