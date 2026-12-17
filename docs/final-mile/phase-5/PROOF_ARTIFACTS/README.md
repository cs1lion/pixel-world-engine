# PROOF ARTIFACTS — 模型检查产物

- **运行命令**（在 `D:\project\pixel-world-engine`）：
  ```powershell
  node docs\final-mile\phase-5\PROOF_ARTIFACTS\check_save_version_model.mjs docs\final-mile\phase-5\PROOF_ARTIFACTS\model_check_output.json
  ```
- **环境**：Node `v22.23.2`；零依赖、只读、只写指定输出文件。
- **产物**：`check_save_version_model.mjs`、`model_check_output.json`、`model_check_output.txt`。

## 实际运行结果摘要（2026-12-17，`generatedAt` 见 JSON）

| 项 | 结果 |
| --- | --- |
| 模型 | `save-schema-version-lifecycle(v1..v8)` |
| 状态数 / 边数 | 8 / 7（`1->2 ... 7->8`） |
| `everyVersionReachesV8` | `true` |
| `acyclic` | `true` |
| `uniqueSuccessor` | `true` |
| `v8Absorbing` | `true` |
| `singlePathPerVersion` | `true` |

## 证明边界（没证明什么）

- 这是**抽象状态机的有界穷举**，由 `save.ts` 的版本号与测试断言结构抽象而来，不是对 TypeScript 迁移函数的形式化证明；
- 迁移无损性、未知字段拒绝、伪造 meta 拒绝、指纹常量正确性由 `save-fingerprint.test.ts`（473 行）等单元测试证明；
- 回放拆帧分叉（P3）是**反例**而非模型内可证性质，见 `COUNTEREXAMPLES/CE-01`；
- 渲染峰值、事实留存、调试全局暴露等反例来自运行证据/静态审计，不是模型检查产物。
