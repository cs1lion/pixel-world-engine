# 反例 CE-04 — `window.Oracle` 在生产同样可达（调试面暴露）

- **编号**：CE-04（对应 OPEN-05 / `docs/OPEN_ISSUES.md` E1）
- **状态**：`OPEN / CONFIRMED_BY_STATIC_AUDIT_AND_OPEN_ISSUES`
- **违反不变量**：INV-021（调试/脚本控制面只在显式调试模式暴露）
- **证据**：`docs/OPEN_ISSUES.md` E1：`window.Oracle` 无条件挂载，生产同样可达（`[事实]`）；`world-client/scripts/check-*.mjs`、浏览器 EDD 脚本依赖该全局。
- **触发序列**：任意访客在浏览器控制台执行 `window.Oracle` 即可访问内部调试/状态桥对象，无需 `?debug=1`。
- **影响**：调试/修改面暴露给生产用户（可被脚本滥用或误操作）；与“?debug=1 才开维护面”的预期不一致。
- **修复方向（未执行）**：改为仅在 `?debug=1` 或显式构建开关下挂载；同步给浏览器 EDD 脚本统一加 `?debug=1`；补一个“无 debug 参数时 `window.Oracle === undefined`”的浏览器断言。
- **关闭条件**：生产构建（非 debug 参数）下不可达，且所有 browser lane 复跑通过。
